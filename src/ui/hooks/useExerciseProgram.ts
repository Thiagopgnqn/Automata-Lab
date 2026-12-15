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

function validateSingleCharSymbol(raw: string): string | null {
  const trimmed = raw.trim();
  const chars = Array.from(trimmed);
  if (chars.length !== 1) {
    return 'Ingresá exactamente un símbolo de un carácter.';
  }
  const ch = chars[0];
  if (ch === ';' || ch === ',' || /\s/.test(ch)) {
    return 'Ese símbolo no se puede usar (evitá espacios, ";" y ",").';
  }
  if (ch === BLANK_SYMBOL) {
    return `El blanco ${BLANK_SYMBOL} ya forma parte de Γ.`;
  }
  return null;
}

function findRulesUsingSymbol(
  states: TMStateBlock[],
  symbol: string,
): Array<{ stateName: string; ruleIndex: number }> {
  const usages: Array<{ stateName: string; ruleIndex: number }> = [];
  for (const state of states) {
    const stateLabel = state.name.trim() || state.id;
    state.rules.forEach((rule, index) => {
      const reads = !rule.readOthers && rule.readSymbols.includes(symbol);
      const writes = rule.write.mode === 'fixed' && rule.write.symbol === symbol;
      if (reads || writes) {
        usages.push({ stateName: stateLabel, ruleIndex: index + 1 });
      }
    });
  }
  return usages;
}

function stripSymbolFromStates(
  states: TMStateBlock[],
  symbol: string,
): TMStateBlock[] {
  return states.map((state) => ({
    ...state,
    rules: state.rules.map((rule) => ({
      ...rule,
      readSymbols: rule.readSymbols.filter((s) => s !== symbol),
      write:
        rule.write.mode === 'fixed' && rule.write.symbol === symbol
          ? { mode: 'keep' }
          : rule.write,
    })),
  }));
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
  addAuxiliarySymbol: (raw: string) => string | null;
  removeAuxiliarySymbol: (symbol: string) => void;
  addInputSymbol: (raw: string) => string | null;
  removeInputSymbol: (symbol: string) => void;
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

  useEffect(() => {
    saveStoredProgram(exerciseId, program);
    const timer = window.setTimeout(() => {
      setDebouncedProgram(program);
    }, COMPILE_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [exerciseId, program]);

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

  const addRule = useCallback((stateId: string) => {
    setProgram((prev) => {
      const targetState = prev.states.find((st) => st.id === stateId);
      if (!targetState) {
        return prev;
      }
      const usedSymbols = new Set<string>();
      targetState.rules.forEach((r) => {
        r.readSymbols.forEach((sym) => usedSymbols.add(sym));
      });
      const availablePool = [
        ...prev.inputAlphabet,
        ...prev.auxiliarySymbols,
        BLANK_SYMBOL,
      ];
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
  }, []);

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

  const addAuxiliarySymbol = useCallback(
    (raw: string): string | null => {
      const formatError = validateSingleCharSymbol(raw);
      if (formatError) {
        return formatError;
      }
      const symbol = raw.trim();
      if (program.inputAlphabet.includes(symbol)) {
        return `El símbolo ${symbol} ya está en Σ.`;
      }
      if (program.auxiliarySymbols.includes(symbol)) {
        return `El auxiliar ${symbol} ya está agregado.`;
      }
      setProgram((prev) => ({
        ...prev,
        auxiliarySymbols: [...prev.auxiliarySymbols, symbol],
      }));
      return null;
    },
    [program.auxiliarySymbols, program.inputAlphabet],
  );

  const removeAuxiliarySymbol = useCallback((symbol: string) => {
    setProgram((prev) => {
      if (!prev.auxiliarySymbols.includes(symbol)) {
        return prev;
      }
      const usages = findRulesUsingSymbol(prev.states, symbol);
      const usageSummary =
        usages.length > 0
          ? ` Se quitó de: ${usages
              .map((u) => `${u.stateName} (regla ${u.ruleIndex})`)
              .join(', ')}.`
          : '';
      setUndoNotice({
        message: `Quitaste el auxiliar ${symbol}.${usageSummary}`,
        previousProgram: prev,
      });
      return {
        ...prev,
        auxiliarySymbols: prev.auxiliarySymbols.filter((s) => s !== symbol),
        states: stripSymbolFromStates(prev.states, symbol),
      };
    });
  }, []);

  const addInputSymbol = useCallback(
    (raw: string): string | null => {
      const formatError = validateSingleCharSymbol(raw);
      if (formatError) {
        return formatError;
      }
      const symbol = raw.trim();
      if (program.inputAlphabet.includes(symbol)) {
        return `El símbolo ${symbol} ya está en Σ.`;
      }
      if (program.auxiliarySymbols.includes(symbol)) {
        return `El símbolo ${symbol} ya está como auxiliar.`;
      }
      setProgram((prev) => ({
        ...prev,
        inputAlphabet: [...prev.inputAlphabet, symbol],
      }));
      return null;
    },
    [program.auxiliarySymbols, program.inputAlphabet],
  );

  const removeInputSymbol = useCallback((symbol: string) => {
    setProgram((prev) => {
      if (!prev.inputAlphabet.includes(symbol)) {
        return prev;
      }
      const usages = findRulesUsingSymbol(prev.states, symbol);
      const usageSummary =
        usages.length > 0
          ? ` Se quitó de: ${usages
              .map((u) => `${u.stateName} (regla ${u.ruleIndex})`)
              .join(', ')}.`
          : '';
      setUndoNotice({
        message: `Quitaste ${symbol} de Σ.${usageSummary}`,
        previousProgram: prev,
      });
      return {
        ...prev,
        inputAlphabet: prev.inputAlphabet.filter((s) => s !== symbol),
        states: stripSymbolFromStates(prev.states, symbol),
      };
    });
  }, []);

  const resetProgramToEmpty = useCallback(() => {
    setProgram((prev) => {
      setUndoNotice({
        message: 'Reiniciaste los bloques a cero.',
        previousProgram: prev,
      });
      return createDefaultEmptyProgram(
        exerciseId === 'free-lab' ? prev.inputAlphabet : sigma,
      );
    });
  }, [exerciseId, sigma]);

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
    addAuxiliarySymbol,
    removeAuxiliarySymbol,
    addInputSymbol,
    removeInputSymbol,
    resetProgramToEmpty,
    undo,
    dismissUndo,
  };
}
