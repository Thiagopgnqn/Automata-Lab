import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { compileTMProgram } from '../../engine/automata/tm/compiler';
import {
  addTMRule,
  addTMState,
  removeTMRule,
  removeTMRulesBetween,
  removeTMState,
  renameTMState,
  setTMFinalState,
  setTMInitialState,
  updateTMRule,
} from '../../engine/automata/tm/programOps';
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
const MAX_HISTORY_ENTRIES = 50;

export interface NodePosition {
  x: number;
  y: number;
}

export type NodePositionsMap = Record<string, NodePosition>;

interface StoredProgramPayload {
  version: number;
  program: TMBlockProgram;
  nodePositions?: NodePositionsMap;
}

export interface UndoNotice {
  message: string;
}

export interface EditorSnapshot {
  program: TMBlockProgram;
  nodePositions: NodePositionsMap;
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

function sanitizeNodePositions(raw: unknown): NodePositionsMap {
  if (!raw || typeof raw !== 'object') {
    return {};
  }
  const clean: NodePositionsMap = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (
      val &&
      typeof val === 'object' &&
      typeof (val as NodePosition).x === 'number' &&
      Number.isFinite((val as NodePosition).x) &&
      typeof (val as NodePosition).y === 'number' &&
      Number.isFinite((val as NodePosition).y)
    ) {
      clean[key] = { x: (val as NodePosition).x, y: (val as NodePosition).y };
    }
  }
  return clean;
}

export function loadStoredEditorState(
  exerciseId: string,
  sigma: string[],
  createInitialProgram?: () => TMBlockProgram,
): EditorSnapshot {
  const buildFallbackProgram = () =>
    createInitialProgram
      ? createInitialProgram()
      : createDefaultEmptyProgram(sigma);

  if (typeof window === 'undefined') {
    return { program: buildFallbackProgram(), nodePositions: {} };
  }
  try {
    const raw = window.localStorage.getItem(getProgramStorageKey(exerciseId));
    if (!raw) {
      return { program: buildFallbackProgram(), nodePositions: {} };
    }
    const parsed = JSON.parse(raw) as Partial<StoredProgramPayload>;
    if (
      !parsed ||
      parsed.version !== PROGRAM_STORAGE_VERSION ||
      !isValidStoredProgram(parsed.program)
    ) {
      return { program: buildFallbackProgram(), nodePositions: {} };
    }
    return {
      program: {
        inputAlphabet:
          exerciseId === 'free-lab' && parsed.program.inputAlphabet.length > 0
            ? [...parsed.program.inputAlphabet]
            : [...sigma],
        auxiliarySymbols: Array.isArray(parsed.program.auxiliarySymbols)
          ? [...parsed.program.auxiliarySymbols]
          : [],
        states: parsed.program.states,
      },
      nodePositions: sanitizeNodePositions(parsed.nodePositions),
    };
  } catch {
    return { program: buildFallbackProgram(), nodePositions: {} };
  }
}

export function saveStoredEditorState(
  exerciseId: string,
  program: TMBlockProgram,
  nodePositions: NodePositionsMap,
): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const payload: StoredProgramPayload = {
      version: PROGRAM_STORAGE_VERSION,
      program,
      ...(Object.keys(nodePositions).length > 0 ? { nodePositions } : {}),
    };
    window.localStorage.setItem(
      getProgramStorageKey(exerciseId),
      JSON.stringify(payload),
    );
  } catch {
    // Si localStorage falla o está lleno, seguimos funcionando en memoria.
  }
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

interface HistoryState {
  past: EditorSnapshot[];
  present: EditorSnapshot;
  future: EditorSnapshot[];
}

export interface UseExerciseProgramResult {
  program: TMBlockProgram;
  nodePositions: NodePositionsMap;
  compiled: CompiledTM | null;
  issues: ValidationIssue[];
  undoNotice: UndoNotice | null;
  canUndo: boolean;
  canRedo: boolean;
  addState: () => string;
  addStateAtPosition: (pos?: NodePosition) => string;
  updateStateName: (stateId: string, name: string) => void;
  toggleInitialState: (stateId: string) => void;
  toggleFinalState: (stateId: string) => void;
  deleteState: (stateId: string) => void;
  addRule: (stateId: string) => void;
  addCustomRule: (
    fromStateId: string,
    rule: Omit<TMRuleBlock, 'id'> & { id?: string },
  ) => void;
  updateRule: (
    stateId: string,
    ruleId: string,
    updater: (rule: TMRuleBlock) => TMRuleBlock,
  ) => void;
  deleteRule: (stateId: string, ruleId: string) => void;
  deleteEdgeRules: (fromStateId: string, toStateId: string) => void;
  setNodePosition: (stateId: string, pos: NodePosition) => void;
  clearNodePositions: () => void;
  addAuxiliarySymbol: (raw: string) => string | null;
  removeAuxiliarySymbol: (symbol: string) => void;
  addInputSymbol: (raw: string) => string | null;
  removeInputSymbol: (symbol: string) => void;
  importProgramSnapshot: (snapshot: EditorSnapshot, noticeMessage: string) => void;
  resetProgramToEmpty: () => void;
  undo: () => void;
  redo: () => void;
  dismissUndo: () => void;
}

/**
 * Administra el programa en bloques del ejercicio activo como única fuente de verdad
 * para el editor de bloques y el grafo editable, con autoguardado en localStorage,
 * compilación con debounce corto e historial compartido Deshacer/Rehacer.
 */
export function useExerciseProgram(
  exerciseId: string,
  sigma: string[],
  createInitialProgram?: () => TMBlockProgram,
): UseExerciseProgramResult {
  const [history, setHistory] = useState<HistoryState>(() => ({
    past: [],
    present: loadStoredEditorState(exerciseId, sigma, createInitialProgram),
    future: [],
  }));
  const [debouncedProgram, setDebouncedProgram] = useState<TMBlockProgram>(
    () => history.present.program,
  );
  const [undoNotice, setUndoNotice] = useState<UndoNotice | null>(null);

  const historyRef = useRef<HistoryState>(history);
  historyRef.current = history;

  const prevExerciseIdRef = useRef<string>(exerciseId);
  useEffect(() => {
    if (prevExerciseIdRef.current !== exerciseId) {
      prevExerciseIdRef.current = exerciseId;
      const loaded = loadStoredEditorState(
        exerciseId,
        sigma,
        createInitialProgram,
      );
      const fresh: HistoryState = { past: [], present: loaded, future: [] };
      historyRef.current = fresh;
      setHistory(fresh);
      setDebouncedProgram(loaded.program);
      setUndoNotice(null);
    }
  }, [exerciseId, sigma, createInitialProgram]);

  useEffect(() => {
    saveStoredEditorState(
      exerciseId,
      history.present.program,
      history.present.nodePositions,
    );
    const timer = window.setTimeout(() => {
      setDebouncedProgram(history.present.program);
    }, COMPILE_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [exerciseId, history.present]);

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

  const commitChange = useCallback(
    (
      updater: (curr: EditorSnapshot) => EditorSnapshot,
      noticeMessage?: string,
    ) => {
      setHistory((prev) => {
        const nextPresent = updater(prev.present);
        if (nextPresent === prev.present) {
          return prev;
        }
        const nextPast = [...prev.past, prev.present].slice(-MAX_HISTORY_ENTRIES);
        return {
          past: nextPast,
          present: nextPresent,
          future: [],
        };
      });
      if (noticeMessage) {
        setUndoNotice({ message: noticeMessage });
      }
    },
    [],
  );

  const addStateAtPosition = useCallback(
    (pos?: NodePosition): string => {
      const { createdState } = addTMState(historyRef.current.present.program);
      commitChange((curr) => {
        const { program: nextProgram } = addTMState(curr.program, {
          id: createdState.id,
          name: createdState.name,
          isInitial: createdState.isInitial,
          isFinal: createdState.isFinal,
        });
        const nextPositions = pos
          ? { ...curr.nodePositions, [createdState.id]: pos }
          : curr.nodePositions;
        return { program: nextProgram, nodePositions: nextPositions };
      });
      return createdState.id;
    },
    [commitChange],
  );

  const addState = useCallback(
    () => addStateAtPosition(undefined),
    [addStateAtPosition],
  );

  const updateStateName = useCallback(
    (stateId: string, name: string) => {
      commitChange((curr) => ({
        ...curr,
        program: renameTMState(curr.program, stateId, name),
      }));
    },
    [commitChange],
  );

  const toggleInitialState = useCallback(
    (stateId: string) => {
      commitChange((curr) => {
        const target = curr.program.states.find((st) => st.id === stateId);
        if (!target) {
          return curr;
        }
        return {
          ...curr,
          program: setTMInitialState(curr.program, stateId, !target.isInitial),
        };
      });
    },
    [commitChange],
  );

  const toggleFinalState = useCallback(
    (stateId: string) => {
      commitChange((curr) => {
        const target = curr.program.states.find((st) => st.id === stateId);
        if (!target) {
          return curr;
        }
        return {
          ...curr,
          program: setTMFinalState(curr.program, stateId, !target.isFinal),
        };
      });
    },
    [commitChange],
  );

  const deleteState = useCallback(
    (stateId: string) => {
      const target = historyRef.current.present.program.states.find(
        (st) => st.id === stateId,
      );
      if (!target) {
        return;
      }
      commitChange((curr) => {
        const nextPositions = { ...curr.nodePositions };
        delete nextPositions[stateId];
        return {
          program: removeTMState(curr.program, stateId),
          nodePositions: nextPositions,
        };
      }, `Borraste el estado ${target.name || target.id}.`);
    },
    [commitChange],
  );

  const addRule = useCallback(
    (stateId: string) => {
      commitChange((curr) => {
        const targetState = curr.program.states.find((st) => st.id === stateId);
        if (!targetState) {
          return curr;
        }
        const usedSymbols = new Set<string>();
        targetState.rules.forEach((r) => {
          r.readSymbols.forEach((sym) => usedSymbols.add(sym));
        });
        const availablePool = [
          ...curr.program.inputAlphabet,
          ...curr.program.auxiliarySymbols,
          BLANK_SYMBOL,
        ];
        const firstFree =
          availablePool.find((sym) => !usedSymbols.has(sym)) ??
          availablePool[0] ??
          BLANK_SYMBOL;

        const { program: nextProgram } = addTMRule(curr.program, stateId, {
          readSymbols: [firstFree],
          readOthers: false,
          write: { mode: 'keep' },
          move: 'D',
          nextStateId: stateId,
        });
        return { ...curr, program: nextProgram };
      });
    },
    [commitChange],
  );

  const addCustomRule = useCallback(
    (
      fromStateId: string,
      rule: Omit<TMRuleBlock, 'id'> & { id?: string },
    ) => {
      commitChange((curr) => {
        const { program: nextProgram } = addTMRule(
          curr.program,
          fromStateId,
          rule,
        );
        return { ...curr, program: nextProgram };
      });
    },
    [commitChange],
  );

  const updateRule = useCallback(
    (
      stateId: string,
      ruleId: string,
      updater: (rule: TMRuleBlock) => TMRuleBlock,
    ) => {
      commitChange((curr) => ({
        ...curr,
        program: updateTMRule(curr.program, stateId, ruleId, updater),
      }));
    },
    [commitChange],
  );

  const deleteRule = useCallback(
    (stateId: string, ruleId: string) => {
      const state = historyRef.current.present.program.states.find(
        (st) => st.id === stateId,
      );
      if (!state) {
        return;
      }
      commitChange(
        (curr) => ({
          ...curr,
          program: removeTMRule(curr.program, stateId, ruleId),
        }),
        `Quitaste una regla de ${state.name || state.id}.`,
      );
    },
    [commitChange],
  );

  const deleteEdgeRules = useCallback(
    (fromStateId: string, toStateId: string) => {
      const fromState = historyRef.current.present.program.states.find(
        (st) => st.id === fromStateId,
      );
      const toState = historyRef.current.present.program.states.find(
        (st) => st.id === toStateId,
      );
      if (!fromState) {
        return;
      }
      const fromName = fromState.name || fromState.id;
      const toName = toState ? toState.name || toState.id : toStateId;
      commitChange(
        (curr) => ({
          ...curr,
          program: removeTMRulesBetween(curr.program, fromStateId, toStateId),
        }),
        `Quitaste las transiciones de ${fromName} hacia ${toName}.`,
      );
    },
    [commitChange],
  );

  const setNodePosition = useCallback((stateId: string, pos: NodePosition) => {
    setHistory((prev) => ({
      ...prev,
      present: {
        ...prev.present,
        nodePositions: {
          ...prev.present.nodePositions,
          [stateId]: pos,
        },
      },
    }));
  }, []);

  const clearNodePositions = useCallback(() => {
    commitChange((curr) => ({
      ...curr,
      nodePositions: {},
    }));
  }, [commitChange]);

  const addAuxiliarySymbol = useCallback(
    (raw: string): string | null => {
      const formatError = validateSingleCharSymbol(raw);
      if (formatError) {
        return formatError;
      }
      const symbol = raw.trim();
      const currProgram = historyRef.current.present.program;
      if (currProgram.inputAlphabet.includes(symbol)) {
        return `El símbolo ${symbol} ya está en Σ.`;
      }
      if (currProgram.auxiliarySymbols.includes(symbol)) {
        return `El auxiliar ${symbol} ya está agregado.`;
      }
      commitChange((curr) => ({
        ...curr,
        program: {
          ...curr.program,
          auxiliarySymbols: [...curr.program.auxiliarySymbols, symbol],
        },
      }));
      return null;
    },
    [commitChange],
  );

  const removeAuxiliarySymbol = useCallback(
    (symbol: string) => {
      const currProgram = historyRef.current.present.program;
      if (!currProgram.auxiliarySymbols.includes(symbol)) {
        return;
      }
      const usages = findRulesUsingSymbol(currProgram.states, symbol);
      const usageSummary =
        usages.length > 0
          ? ` Se quitó de: ${usages
              .map((u) => `${u.stateName} (regla ${u.ruleIndex})`)
              .join(', ')}.`
          : '';
      commitChange(
        (curr) => ({
          ...curr,
          program: {
            ...curr.program,
            auxiliarySymbols: curr.program.auxiliarySymbols.filter(
              (s) => s !== symbol,
            ),
            states: stripSymbolFromStates(curr.program.states, symbol),
          },
        }),
        `Quitaste el auxiliar ${symbol}.${usageSummary}`,
      );
    },
    [commitChange],
  );

  const addInputSymbol = useCallback(
    (raw: string): string | null => {
      const formatError = validateSingleCharSymbol(raw);
      if (formatError) {
        return formatError;
      }
      const symbol = raw.trim();
      const currProgram = historyRef.current.present.program;
      if (currProgram.inputAlphabet.includes(symbol)) {
        return `El símbolo ${symbol} ya está en Σ.`;
      }
      if (currProgram.auxiliarySymbols.includes(symbol)) {
        return `El símbolo ${symbol} ya está como auxiliar.`;
      }
      commitChange((curr) => ({
        ...curr,
        program: {
          ...curr.program,
          inputAlphabet: [...curr.program.inputAlphabet, symbol],
        },
      }));
      return null;
    },
    [commitChange],
  );

  const removeInputSymbol = useCallback(
    (symbol: string) => {
      const currProgram = historyRef.current.present.program;
      if (!currProgram.inputAlphabet.includes(symbol)) {
        return;
      }
      const usages = findRulesUsingSymbol(currProgram.states, symbol);
      const usageSummary =
        usages.length > 0
          ? ` Se quitó de: ${usages
              .map((u) => `${u.stateName} (regla ${u.ruleIndex})`)
              .join(', ')}.`
          : '';
      commitChange(
        (curr) => ({
          ...curr,
          program: {
            ...curr.program,
            inputAlphabet: curr.program.inputAlphabet.filter((s) => s !== symbol),
            states: stripSymbolFromStates(curr.program.states, symbol),
          },
        }),
        `Quitaste ${symbol} de Σ.${usageSummary}`,
      );
    },
    [commitChange],
  );

  const importProgramSnapshot = useCallback(
    (snapshot: EditorSnapshot, noticeMessage: string) => {
      commitChange(() => snapshot, noticeMessage);
      setDebouncedProgram(snapshot.program);
    },
    [commitChange],
  );

  const resetProgramToEmpty = useCallback(() => {
    commitChange(
      (curr) => ({
        program: createInitialProgram
          ? createInitialProgram()
          : createDefaultEmptyProgram(
              exerciseId === 'free-lab' ? curr.program.inputAlphabet : sigma,
            ),
        nodePositions: {},
      }),
      createInitialProgram
        ? 'Restauraste la máquina de ejemplo.'
        : 'Reiniciaste los bloques a cero.',
    );
  }, [commitChange, createInitialProgram, exerciseId, sigma]);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) {
        return prev;
      }
      const previous = prev.past[prev.past.length - 1];
      const nextPast = prev.past.slice(0, -1);
      setDebouncedProgram(previous.program);
      return {
        past: nextPast,
        present: previous,
        future: [prev.present, ...prev.future].slice(0, MAX_HISTORY_ENTRIES),
      };
    });
    setUndoNotice(null);
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) {
        return prev;
      }
      const next = prev.future[0];
      const nextFuture = prev.future.slice(1);
      setDebouncedProgram(next.program);
      return {
        past: [...prev.past, prev.present].slice(-MAX_HISTORY_ENTRIES),
        present: next,
        future: nextFuture,
      };
    });
    setUndoNotice(null);
  }, []);

  const dismissUndo = useCallback(() => {
    setUndoNotice(null);
  }, []);

  return {
    program: history.present.program,
    nodePositions: history.present.nodePositions,
    compiled,
    issues,
    undoNotice,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    addState,
    addStateAtPosition,
    updateStateName,
    toggleInitialState,
    toggleFinalState,
    deleteState,
    addRule,
    addCustomRule,
    updateRule,
    deleteRule,
    deleteEdgeRules,
    setNodePosition,
    clearNodePositions,
    addAuxiliarySymbol,
    removeAuxiliarySymbol,
    addInputSymbol,
    removeInputSymbol,
    importProgramSnapshot,
    resetProgramToEmpty,
    undo,
    redo,
    dismissUndo,
  };
}
