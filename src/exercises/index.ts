import { BLANK_SYMBOL } from '../engine/core/types';
import type { TMBlockProgram } from '../engine/automata/tm/types';
import { tmDemoBinaryIncExercise } from './tm-demo-binary-inc';
import { tmFinalCopiarOrdenarExercise } from './tm-final-copiar-ordenar';
import { tmReplaceBaDeExercise } from './tm-replace-ba-de';
import { tmWarmupExercise } from './tm-warmup';
import type { TMCatalogExercise, TMFreeLabPreset } from './types';

export * from './types';
export { tmDemoBinaryIncExercise } from './tm-demo-binary-inc';
export { tmWarmupExercise } from './tm-warmup';
export { tmReplaceBaDeExercise } from './tm-replace-ba-de';
export { tmFinalCopiarOrdenarExercise } from './tm-final-copiar-ordenar';

/** Lista ordenada de ejercicios disponibles para Máquina de Turing. */
export const TM_EXERCISES: TMCatalogExercise[] = [
  tmDemoBinaryIncExercise,
  tmReplaceBaDeExercise,
  tmFinalCopiarOrdenarExercise,
  tmWarmupExercise,
];

/** Busca un ejercicio por ID y devuelve el Ejercicio 1 por defecto si no existe. */
export function getTMExerciseById(id: string): TMCatalogExercise {
  return (
    TM_EXERCISES.find((exercise) => exercise.id === id) ?? tmReplaceBaDeExercise
  );
}

/** Plantilla inicial vacía pero compilable para el modo Laboratorio Libre. */
export const TM_FREE_LAB_PRESET: TMFreeLabPreset = {
  id: 'free-lab',
  title: 'Laboratorio Libre',
  description:
    'Armá tu propia Máquina de Turing con el alfabeto y la cinta que quieras probar.',
  defaultTapeInput: 'ABA',
  createInitialProgram: (): TMBlockProgram => ({
    inputAlphabet: ['A', 'B'],
    auxiliarySymbols: [],
    states: [
      {
        id: 'q0',
        name: 'q0',
        isInitial: true,
        isFinal: false,
        rules: [
          {
            id: 'r_q0_ab',
            readSymbols: ['A', 'B'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'r_q0_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'fixed', symbol: BLANK_SYMBOL },
            move: 'P',
            nextStateId: 'q_fin',
          },
        ],
      },
      {
        id: 'q_fin',
        name: 'q_fin',
        isInitial: false,
        isFinal: true,
        rules: [],
      },
    ],
  }),
};
