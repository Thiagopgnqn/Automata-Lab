import { automatonRegistry } from '../../core/registry';
import type { AutomatonEngineModule } from '../../core/types';
import { compileTMProgram } from './compiler';
import { buildTMFormalDefinition } from './formal';
import { buildTMGraphModel } from './graph';
import {
  createTMSession,
  runTMExerciseSuite,
  stepTMBackward,
  stepTMForward,
} from './simulator';
import type {
  CompiledTM,
  TMBlockProgram,
  TMExercise,
  TMExerciseSuiteResult,
  TMFormalDefinition,
  TMSimulationSession,
} from './types';

export * from './types';
export * from './tape';
export * from './compiler';
export * from './simulator';
export * from './formal';
export * from './graph';
export * from './programOps';

/** Módulo oficial de Máquina de Turing determinista registrado en el motor central. */
export const tmEngineModule: AutomatonEngineModule<
  TMBlockProgram,
  CompiledTM,
  TMSimulationSession,
  TMFormalDefinition,
  TMExercise,
  TMExerciseSuiteResult
> = {
  kind: 'tm',
  displayName: 'Máquina de Turing Determinista',
  accentColorToken: '--accent-tm',
  compile: compileTMProgram,
  createSession: createTMSession,
  stepForward: stepTMForward,
  stepBackward: stepTMBackward,
  buildGraph: buildTMGraphModel,
  buildFormalDefinition: buildTMFormalDefinition,
  runExerciseSuite: runTMExerciseSuite,
};

automatonRegistry.register(tmEngineModule);
