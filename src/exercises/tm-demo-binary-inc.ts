import type { TMBlockProgram } from '../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../engine/core/types';
import type { TMCatalogExercise } from './types';

/**
 * Máquina de Turing ya armada para probar Automata Lab de entrada:
 * suma 1 a un número binario escrito en la cinta.
 */
export function createDemoBinaryIncProgram(): TMBlockProgram {
  return {
    inputAlphabet: ['0', '1'],
    auxiliarySymbols: [],
    states: [
      {
        id: 'q_buscar',
        name: 'q_buscar',
        isInitial: true,
        isFinal: false,
        rules: [
          {
            id: 'r_demo_avanzar',
            readSymbols: ['0', '1'],
            readOthers: false,
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_buscar',
          },
          {
            id: 'r_demo_fin_num',
            readSymbols: [BLANK_SYMBOL],
            readOthers: false,
            write: { mode: 'keep' },
            move: 'I',
            nextStateId: 'q_sumar',
          },
        ],
      },
      {
        id: 'q_sumar',
        name: 'q_sumar',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_demo_acarreo',
            readSymbols: ['1'],
            readOthers: false,
            write: { mode: 'fixed', symbol: '0' },
            move: 'I',
            nextStateId: 'q_sumar',
          },
          {
            id: 'r_demo_cierra_cero',
            readSymbols: ['0'],
            readOthers: false,
            write: { mode: 'fixed', symbol: '1' },
            move: 'P',
            nextStateId: 'q_fin',
          },
          {
            id: 'r_demo_cierra_blanco',
            readSymbols: [BLANK_SYMBOL],
            readOthers: false,
            write: { mode: 'fixed', symbol: '1' },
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

export const tmDemoBinaryIncExercise: TMCatalogExercise = {
  id: 'tm-demo-binary-inc',
  difficulty: 'demo',
  title: 'Ejemplo listo: Sumar 1 en binario',
  statement:
    'Máquina ya armada para probar cómo funciona Automata Lab. Toma un número binario en la cinta y le suma 1. Dale Play, mirá los bloques o abrí el grafo, y si querés modificala.',
  hint: 'Esta máquina ya viene resuelta: primero avanza hasta el final del número (q_buscar) y después vuelve hacia la izquierda resolviendo el acarreo (q_sumar).',
  sigma: ['0', '1'],
  allowAuxiliarySymbols: true,
  defaultTapeInput: '1011',
  initialProgram: createDemoBinaryIncProgram,
  testCases: [
    {
      id: 'demo-1011',
      label: 'Acarreo parcial: ƀ1011ƀ → ƀ1100ƀ',
      input: '1011',
      expectedAccepted: true,
      expectedTapeOutput: '1100',
      ifFails:
        'Al cambiar 1 por 0 seguís moviéndote a la izquierda hasta encontrar el primer 0 o ƀ para transformarlo en 1.',
    },
    {
      id: 'demo-111',
      label: 'Acarreo total (crece a la izquierda): ƀ111ƀ → ƀ1000ƀ',
      input: '111',
      expectedAccepted: true,
      expectedTapeOutput: '1000',
      ifFails:
        'Cuando todos son 1, el último acarreo cae sobre el blanco ƀ izquierdo y lo convierte en 1.',
    },
    {
      id: 'demo-0',
      label: 'Cero: ƀ0ƀ → ƀ1ƀ',
      input: '0',
      expectedAccepted: true,
      expectedTapeOutput: '1',
      ifFails: 'Un solo 0 se vuelve 1 y frena directo en q_fin.',
    },
    {
      id: 'demo-100',
      label: 'Sin acarreo: ƀ100ƀ → ƀ101ƀ',
      input: '100',
      expectedAccepted: true,
      expectedTapeOutput: '101',
      ifFails:
        'Si el último dígito ya es 0, alcanza con cambiarlo por 1 y parar.',
    },
    {
      id: 'demo-1010',
      label: 'Termina en cero: ƀ1010ƀ → ƀ1011ƀ',
      input: '1010',
      expectedAccepted: true,
      expectedTapeOutput: '1011',
      ifFails:
        'No hace falta propagar acarreo si la última celda no vacía ya vale 0.',
    },
  ],
};
