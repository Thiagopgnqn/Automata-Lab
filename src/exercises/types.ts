import type { TMBlockProgram, TMExercise } from '../engine/automata/tm/types';

/** Categoría pedagógica de un desafío dentro de Automata Lab. */
export type ExerciseDifficulty = 'demo' | 'calentamiento' | 'desafio';

/** Entrada del catálogo de ejercicios de Máquina de Turing. */
export interface TMCatalogExercise extends TMExercise {
  difficulty: ExerciseDifficulty;
  defaultTapeInput: string;
  /** Si se define, precarga una máquina armada la primera vez (ideal para demos). */
  initialProgram?: () => TMBlockProgram;
}

/** Configuración inicial del modo Laboratorio Libre. */
export interface TMFreeLabPreset {
  id: 'free-lab';
  title: string;
  description: string;
  defaultTapeInput: string;
  createInitialProgram: () => TMBlockProgram;
}
