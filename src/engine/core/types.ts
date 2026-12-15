/**
 * Contratos compartidos por todos los motores de autómatas de Automata Lab.
 * Este módulo es 100 % TypeScript puro sin dependencias de interfaz gráfica.
 */

/** Símbolo de blanco obligatorio para la cinta (U+0180). */
export const BLANK_SYMBOL = 'ƀ' as const;

/** Tipos de autómatas contemplados en la hoja de ruta del proyecto. */
export type AutomatonKind = 'tm' | 'dfa' | 'pda' | 'lba';

/** Movimientos válidos del cabezal en una Máquina de Turing. */
export type HeadMove = 'I' | 'D' | 'P';

/** Severidad de las observaciones producidas al compilar un programa en bloques. */
export type ValidationSeverity = 'error' | 'warning';

/** Observación o error de compilación de un autómata armado con bloques. */
export interface ValidationIssue {
  code: string;
  severity: ValidationSeverity;
  message: string;
  stateId?: string;
  ruleId?: string;
}

/** Nodo genérico para el grafo de estados que dibuja la interfaz. */
export interface GraphNode {
  id: string;
  label: string;
  isInitial: boolean;
  isFinal: boolean;
}

/** Transición individual agrupada dentro de una arista del grafo. */
export interface GraphEdgeTransition {
  key: string;
  label: string;
  sourceRuleBlockId: string;
}

/** Arista dirigida del grafo (puede agrupar varias transiciones paralelas). */
export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  isSelfLoop: boolean;
  transitions: GraphEdgeTransition[];
}

/** Modelo de grafo desacoplado de la librería de layout o renderizado. */
export interface GraphModel {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/** Opciones comunes para iniciar una sesión de simulación. */
export interface SimulationStartOptions {
  initialHeadOffset?: number;
  stepLimit?: number;
}

/** Resultado estándar de compilación de un programa en bloques. */
export interface CompileResult<TCompiled> {
  compiled: TCompiled | null;
  issues: ValidationIssue[];
}

/**
 * Contrato extensible que debe implementar cada módulo de autómata (MT, AFD, AP, ALA).
 * Permite agregar nuevos autómatas sin modificar los ya existentes.
 */
export interface AutomatonEngineModule<
  TProgram,
  TCompiled,
  TSession,
  TFormal,
  TExercise,
  TSuiteResult,
> {
  readonly kind: AutomatonKind;
  readonly displayName: string;
  readonly accentColorToken: string;
  compile(program: TProgram): CompileResult<TCompiled>;
  createSession(
    compiled: TCompiled,
    input: string,
    options?: SimulationStartOptions,
  ): TSession;
  stepForward(session: TSession): TSession;
  stepBackward(session: TSession): TSession;
  buildGraph(compiled: TCompiled): GraphModel;
  buildFormalDefinition(compiled: TCompiled): TFormal;
  runExerciseSuite(
    compiled: TCompiled,
    exercise: TExercise,
    maxSteps?: number,
  ): TSuiteResult;
}
