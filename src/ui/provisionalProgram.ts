import { BLANK_SYMBOL } from '../engine/core/types';
import type { TMBlockProgram } from '../engine/automata/tm/types';
import { TM_FREE_LAB_PRESET, tmReplaceBaDeExercise, tmWarmupExercise } from '../exercises';

// TODO(Hito 3): reemplazar esta MT provisoria por los bloques editados por quien estudia.

function createExercise1ProvisionalProgram(): TMBlockProgram {
  return {
    inputAlphabet: [...tmReplaceBaDeExercise.sigma],
    auxiliarySymbols: [],
    states: [
      {
        id: 'q0',
        name: 'q0',
        isInitial: true,
        isFinal: false,
        rules: [
          {
            id: 'r_q0_otros',
            readSymbols: ['A', 'C', 'E', 'F', 'G', 'H', 'I'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'r_q0_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_q0_d',
            readSymbols: ['D'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_D',
          },
          {
            id: 'r_q0_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'P',
            nextStateId: 'q_fin',
          },
        ],
      },
      {
        id: 'q_vio_B',
        name: 'q_vio_B',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_qb_a',
            readSymbols: ['A'],
            write: { mode: 'fixed', symbol: 'G' },
            move: 'I',
            nextStateId: 'q_poner_F',
          },
          {
            id: 'r_qb_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_qb_d',
            readSymbols: ['D'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_D',
          },
          {
            id: 'r_qb_otros',
            readSymbols: ['C', 'E', 'F', 'G', 'H', 'I'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'r_qb_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'P',
            nextStateId: 'q_fin',
          },
        ],
      },
      {
        id: 'q_poner_F',
        name: 'q_poner_F',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_qf_b',
            readSymbols: ['B'],
            write: { mode: 'fixed', symbol: 'F' },
            move: 'D',
            nextStateId: 'q0',
          },
        ],
      },
      {
        id: 'q_vio_D',
        name: 'q_vio_D',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_qd_e',
            readSymbols: ['E'],
            write: { mode: 'fixed', symbol: 'I' },
            move: 'I',
            nextStateId: 'q_poner_H',
          },
          {
            id: 'r_qd_d',
            readSymbols: ['D'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_D',
          },
          {
            id: 'r_qd_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_qd_otros',
            readSymbols: ['A', 'C', 'F', 'G', 'H', 'I'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'r_qd_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'P',
            nextStateId: 'q_fin',
          },
        ],
      },
      {
        id: 'q_poner_H',
        name: 'q_poner_H',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_qh_d',
            readSymbols: ['D'],
            write: { mode: 'fixed', symbol: 'H' },
            move: 'D',
            nextStateId: 'q0',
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
  };
}

function createWarmupProvisionalProgram(): TMBlockProgram {
  return {
    inputAlphabet: [...tmWarmupExercise.sigma],
    auxiliarySymbols: [],
    states: [
      {
        id: 'q0',
        name: 'q0',
        isInitial: true,
        isFinal: false,
        rules: [
          {
            id: 'rw_a',
            readSymbols: ['A'],
            write: { mode: 'fixed', symbol: 'B' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'rw_b',
            readSymbols: ['B'],
            write: { mode: 'fixed', symbol: 'A' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'rw_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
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
  };
}

/** Devuelve la MT provisoria precargada para que la cinta pueda simularse en el Hito 2. */
export function getProvisionalProgramForExercise(exerciseId: string): TMBlockProgram {
  if (exerciseId === tmReplaceBaDeExercise.id) {
    return createExercise1ProvisionalProgram();
  }
  if (exerciseId === tmWarmupExercise.id) {
    return createWarmupProvisionalProgram();
  }
  return TM_FREE_LAB_PRESET.createInitialProgram();
}
