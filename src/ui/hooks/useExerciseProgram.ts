import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { compileTMProgram } from '../../engine/automata/tm/compiler';
import type {
  CompiledTM,
  TMBlockProgram,
  TMRuleBlock,
  TMStateBlock,
} from '../../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../../engine/core/types';
import type { ValidationIssue } from '../../engine/core/types';

export const PROGRAM_STORAGE_VERSION = 1;
const STORAGE_KEY_PREFIX = 'automata-lab:v1:program:';
const COMPILE_DEBOUNCE_MS = 150;
const UNDO_TIMEOUT_MS = 7000;

interface StoredProgramPayload {
  version: number;
  program: TMBlockProgram;
}

export interface UndoNotice {
  message: string;
  previousProgram: TMBlockProgram;
}

/** Clave versionada en localStorage para el programa de cada ejercicio. */
export function getProgramStorageKey(exerciseId: string): string {
  return `${STORAGE_KEY_PREFIX}${exerciseId}`;
}

/** Programa inicial limpio: un solo estado q0 inicial y sin reglas. */
export function createDefaultEmptyProgram(sigma: string[]): TMBlockProgram {
  return {
    inputAlphabet: [...sigma],
    auxiliarySymbols: [],
    states: [
      {
        id: 'q0',
        name: 'q0',
        isInitial: true,
        isFinal: false,
        rules: [],
      },
    ],
  };
}

function isValidStoredProgram(value: unknown): value is TMBlockProgram {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<TMBlockProgram>;
  if (!Array.isArray(candidate.states) || !Array.isArray(candidate.inputAlphabet)) {
    return false;
  }
  return candidate.states.every(
    (st) =>
      st &&
      typeof st === 'object' &&
      typeof st.id === 'string' &&
      typeof st.name === 'string' &&
      typeof st.isInitial === 'boolean' &&
      typeof st.isFinal === 'boolean' &&
      Array.isArray(st.rules),
  );
}

function loadStoredProgram(exerciseId: string, sigma: string[]): TMBlockProgram {
  if (typeof window === 'undefined') {
    return createDefaultEmptyProgram(sigma);
  }
  try {
    const raw = window.localStorage.getItem(getProgramStorageKey(exerciseId));
    if (!raw) {
      return createDefaultEmptyProgram(sigma);
    }
    const parsed = JSON.parse(raw) as Partial<StoredProgramPayload>;
    if (
      !parsed ||
      parsed.version !== PROGRAM_STORAGE_VERSION ||
      !isValidStoredProgram(parsed.program)
    ) {
      return createDefaultEmptyProgram(sigma);
    }
    return {
      inputAlphabet:
        exerciseId === 'free-lab' && parsed.program.inputAlphabet.length > 0
          ? [...parsed.program.inputAlphabet]
          : [...sigma],
      auxiliarySymbols: Array.isArray(parsed.program.auxiliarySymbols)
        ? [...parsed.program.auxiliarySymbols]
        : [],
      states: parsed.program.states,
    };
  } catch {
    return createDefaultEmptyProgram(sigma);
  }
}

function saveStoredProgram(exerciseId: string, program: TMBlockProgram): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const payload: StoredProgramPayload = {
      version: PROGRAM_STORAGE_VERSION,
      program,
    };
    window.localStorage.setItem(
      getProgramStorageKey(exerciseId),
      JSON.stringify(payload),
    );
  } catch {
    // Si localStorage falla o está lleno, seguimos funcionando en memoria.
  }
}

function makeUniqueId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function nextStateName(states: TMStateBlock[]): string {
  const existing = new Set(states.map((s) => s.name.trim()));
  let index = states.length;
  while (existing.has(`q${index}`)) {
    index += 1;
  }
  return `q${index}`;
}

export interface UseExerciseProgramResult {
  program: TMBlockProgram;
  compiled: CompiledTM | null;
  issues: ValidationIssue[];
  undoNotice: UndoNotice | null;
  addState: () => void;
  updateStateName: (stateId: string, name: string) => void;
  toggleInitialState: (stateId: string) => void;
  toggleFinalState: (stateId: string) => void;
  deleteState: (stateId: string) => void;
  addRule: (stateId: string) => void;
  updateRule: (
    stateId: string,
    ruleId: string,
    updater: (rule: TMRuleBlock) => TMRuleBlock,
  ) => void;
  deleteRule: (stateId: string, ruleId: string) => void;
  resetProgramToEmpty: () => void;
  undo: () => void;
  dismissUndo: () => void;
}

/**
 * Administra el programa en bloques del ejercicio activo, con autoguardado
 * versionado en localStorage, compilación con debounce corto y soporte Deshacer.
 */
export function useExerciseProgram(
  exerciseId: string,
  sigma: string[],
): UseExerciseProgramResult {
  const [program, setProgram] = useState<TMBlockProgram>(() =>
    loadStoredProgram(exerciseId, sigma),
  );
  const [debouncedProgram, setDebouncedProgram] = useState<TMBlockProgram>(
    () => program,
  );
  const [undoNotice, setUndoNotice] = useState<UndoNotice | null>(null);

  const prevExerciseIdRef = useRef<string>(exerciseId);
  useEffect(() => {
    if (prevExerciseIdRef.current !== exerciseId) {
      prevExerciseIdRef.current = exerciseId;
      const loaded = loadStoredProgram(exerciseId, sigma);
      setProgram(loaded);
      setDebouncedProgram(loaded);
      setUndoNotice(null);
    }
  }, [exerciseId, sigma]);

  // Autoguardado inmediato en localStorage y compilación con debounce corto.
  useEffect(() => {
    saveStoredProgram(exerciseId, program);
    const timer = window.setTimeout(() => {
      setDebouncedProgram(program);
    }, COMPILE_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [exerciseId, program]);

  // Auto-oculta el aviso de Deshacer después de unos segundos.
  useEffect(() => {
    if (!undoNotice) {
      return;
    }
    const timer = window.setTimeout(() => {
      setUndoNotice(null);
    }, UNDO_TIMEOUT_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [undoNotice]);

  const { compiled, issues } = useMemo(
    () => compileTMProgram(debouncedProgram),
    [debouncedProgram],
  );

  const addState = useCallback(() => {
    setProgram((prev) => {
      const id = makeUniqueId('q');
      const name = nextStateName(prev.states);
      const newState: TMStateBlock = {
        id,
        name,
        isInitial: prev.states.length === 0,
        isFinal: false,
        rules: [],
      };
      return {
        ...prev,
        states: [...prev.states, newState],
      };
    });
  }, []);

  const updateStateName = useCallback((stateId: string, name: string) => {
    setProgram((prev) => ({
      ...prev,
      states: prev.states.map((st) =>
        st.id === stateId ? { ...st, name } : st,
      ),
    }));
  }, []);

  const toggleInitialState = useCallback((stateId: string) => {
    setProgram((prev) => {
      const target = prev.states.find((st) => st.id === stateId);
      if (!target) {
        return prev;
      }
      // Si ya era inicial, lo desmarca (para permitir probar el aviso de falta de inicial);
      // si no lo era, pasa a ser el único inicial.
      const nextIsInitial = !target.isInitial;
      return {
        ...prev,
        states: prev.states.map((st) => ({
          ...st,
          isInitial: st.id === stateId ? nextIsInitial : false,
        })),
      };
    });
  }, []);

  const toggleFinalState = useCallback((stateId: string) => {
    setProgram((prev) => ({
      ...prev,
      states: prev.states.map((st) =>
        st.id === stateId ? { ...st, isFinal: !st.isFinal } : st,
      ),
    }));
  }, []);

  const deleteState = useCallback((stateId: string) => {
    setProgram((prev) => {
      const target = prev.states.find((st) => st.id === stateId);
      if (!target) {
        return prev;
      }
      setUndoNotice({
        message: `Borraste el estado ${target.name || target.id}.`,
        previousProgram: prev,
      });
      return {
        ...prev,
        states: prev.states.filter((st) => st.id !== stateId),
      };
    });
  }, []);

  const addRule = useCallback(
    (stateId: string) => {
      setProgram((prev) => {
        const targetState = prev.states.find((st) => st.id === stateId);
        if (!targetState) {
          return prev;
        }
        const usedSymbols = new Set<string>();
        targetState.rules.forEach((r) => {
          r.readSymbols.forEach((sym) => usedSymbols.add(sym));
        });
        const availablePool = [...prev.inputAlphabet, BLANK_SYMBOL];
        const firstFree =
          availablePool.find((sym) => !usedSymbols.has(sym)) ??
          availablePool[0] ??
          BLANK_SYMBOL;

        const newRule: TMRuleBlock = {
          id: makeUniqueId('regla'),
          readSymbols: [firstFree],
          readOthers: false,
          write: { mode: 'keep' },
          move: 'D',
          nextStateId: stateId,
        };

        return {
          ...prev,
          states: prev.states.map((st) =>
            st.id === stateId ? { ...st, rules: [...st.rules, newRule] } : st,
          ),
        };
      });
    },
    [],
  );

  const updateRule = useCallback(
    (
      stateId: string,
      ruleId: string,
      updater: (rule: TMRuleBlock) => TMRuleBlock,
    ) => {
      setProgram((prev) => ({
        ...prev,
        states: prev.states.map((st) =>
          st.id === stateId
            ? {
                ...st,
                rules: st.rules.map((r) => (r.id === ruleId ? updater(r) : r)),
              }
            : st,
        ),
      }));
    },
    [],
  );

  const deleteRule = useCallback((stateId: string, ruleId: string) => {
    setProgram((prev) => {
      const state = prev.states.find((st) => st.id === stateId);
      if (!state) {
        return prev;
      }
      setUndoNotice({
        message: `Quitaste una regla de ${state.name || state.id}.`,
        previousProgram: prev,
      });
      return {
        ...prev,
        states: prev.states.map((st) =>
          st.id === stateId
            ? { ...st, rules: st.rules.filter((r) => r.id !== ruleId) }
            : st,
        ),
      };
    });
  }, []);

  const resetProgramToEmpty = useCallback(() => {
    setProgram((prev) => {
      setUndoNotice({
        message: 'Reiniciaste los bloques a cero.',
        previousProgram: prev,
      });
      return createDefaultEmptyProgram(sigma);
    });
  }, [sigma]);

  const undo = useCallback(() => {
    if (!undoNotice) {
      return;
    }
    const restored = undoNotice.previousProgram;
    setProgram(restored);
    setDebouncedProgram(restored);
    setUndoNotice(null);
  }, [undoNotice]);

  const dismissUndo = useCallback(() => {
    setUndoNotice(null);
  }, []);

  return {
    program,
    compiled,
    issues,
    undoNotice,
    addState,
    updateStateName,
    toggleInitialState,
    toggleFinalState,
    deleteState,
    addRule,
    updateRule,
    deleteRule,
    resetProgramToEmpty,
    undo,
    dismissUndo,
  };
}
