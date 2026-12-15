import type { BLANK_SYMBOL, HeadMove } from '../../core/types';

/** Tope preventivo de pasos en reproducción interactiva (Play). */
export const DEFAULT_INTERACTIVE_STEP_LIMIT = 500;

/** Tope duro de pasos en evaluación automática de casos de prueba. */
export const DEFAULT_TEST_STEP_LIMIT = 1000;

/** Acción de escritura de una regla: símbolo fijo o conservar el símbolo leído. */
export type TMWriteAction =
  | { mode: 'fixed'; symbol: string }
  | { mode: 'keep' };

/** Regla encastrada dentro de un bloque de estado (simple, agrupada o "todos los demás"). */
export interface TMRuleBlock {
  id: string;
  readSymbols: string[];
  readOthers?: boolean;
  write: TMWriteAction;
  move: HeadMove;
  nextStateId: string;
}

/** Bloque de estado estilo Scratch que agrupa sus reglas salientes. */
export interface TMStateBlock {
  id: string;
  name: string;
  isInitial: boolean;
  isFinal: boolean;
  rules: TMRuleBlock[];
}

/** Programa completo armado con bloques por quien estudia. */
export interface TMBlockProgram {
  states: TMStateBlock[];
  inputAlphabet: string[];
  auxiliarySymbols: string[];
}

/** Transición determinista compilada lista para ejecutar y graficar. */
export interface TMCompiledTransition {
  transitionKey: string;
  fromStateId: string;
  readSymbol: string;
  writeSymbol: string;
  move: HeadMove;
  toStateId: string;
  /** Etiqueta en notación obligatoria "leído; escrito, movimiento" (ej. "B;F,D"). */
  label: string;
  sourceRuleBlockId: string;
}

/** Máquina de Turing compilada: MT = (Q, Σ, Γ, δ, q0, F, ƀ). */
export interface CompiledTM {
  Q: Array<{ id: string; name: string }>;
  sigma: string[];
  gamma: string[];
  blank: typeof BLANK_SYMBOL;
  q0: string;
  F: string[];
  delta: Record<string, TMCompiledTransition>;
}

/** Cinta infinita sobre ℤ representada de forma esparcida con blanco 'ƀ'. */
export interface TMTape {
  cells: Record<number, string>;
  minVisitedIndex: number;
  maxVisitedIndex: number;
}

/** Estado del ciclo de vida de la simulación. */
export type TMSimulationStatus =
  | 'ready'
  | 'running'
  | 'paused_step_limit'
  | 'halted_accepted'
  | 'halted_rejected';

/** Par (estado, símbolo) que provocó la detención por falta de transición. */
export interface TMMissingTransitionInfo {
  stateId: string;
  stateName: string;
  readSymbol: string;
}

/** Instantánea inmutable de un paso de ejecución para permitir rebobinado exacto. */
export interface TMSnapshot {
  step: number;
  stateId: string;
  headIndex: number;
  tape: TMTape;
  lastAppliedTransition: TMCompiledTransition | null;
  missingPair: TMMissingTransitionInfo | null;
}

/** Sesión completa de simulación con historial de snapshots. */
export interface TMSimulationSession {
  compiled: CompiledTM;
  snapshots: TMSnapshot[];
  cursor: number;
  stepLimit: number;
  status: TMSimulationStatus;
}

/** Fila legible de la función de transición δ para la vista formal. */
export interface TMFormalDeltaRow {
  fromState: string;
  readSymbol: string;
  toState: string;
  writeSymbol: string;
  move: HeadMove;
  label: string;
  equation: string;
}

/** Definición formal completa MT = (Q, Σ, Γ, δ, q0, F, ƀ). */
export interface TMFormalDefinition {
  tupleHeader: 'MT = (Q, Σ, Γ, δ, q0, F, ƀ)';
  Q: string[];
  sigma: string[];
  gamma: string[];
  q0: string;
  F: string[];
  blank: typeof BLANK_SYMBOL;
  delta: TMFormalDeltaRow[];
  formattedText: string;
}

/** Caso de prueba individual dentro de un ejercicio. */
export interface TMTestCase {
  id: string;
  label: string;
  input: string;
  expectedAccepted: boolean;
  expectedTapeOutput?: string;
  initialHeadOffset?: number;
  expectedFinalHeadIndex?: number;
  ifFails?: string;
}

/** Definición de un ejercicio guiado para Máquina de Turing. */
export interface TMExercise {
  id: string;
  title: string;
  statement: string;
  hint?: string;
  sigma: string[];
  allowAuxiliarySymbols: boolean;
  testCases: TMTestCase[];
}

/** Motivo tipado del resultado de un caso de prueba. */
export type TMTestFailureReason =
  | 'passed'
  | 'step_limit_exceeded'
  | 'rejected'
  | 'unexpected_accept'
  | 'wrong_tape_output'
  | 'wrong_head_position';

/** Resultado detallado de correr un caso de prueba contra una MT compilada. */
export interface TMTestCaseResult {
  testCase: TMTestCase;
  passed: boolean;
  reason: TMTestFailureReason;
  message: string;
  stepsTaken: number;
  finalStatus: TMSimulationStatus;
  finalStateName: string;
  actualAccepted: boolean;
  actualTapeOutput: string;
  formattedInput: string;
  formattedExpectedOutput?: string;
  formattedActualOutput: string;
  finalHeadIndex: number;
}

/** Resumen de evaluación de todos los casos de prueba de un ejercicio. */
export interface TMExerciseSuiteResult {
  exerciseId: string;
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  results: TMTestCaseResult[];
}
