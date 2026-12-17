import { describe, expect, it } from 'vitest';
import { compileTMProgram } from '../../engine/automata/tm/compiler';
import { runTMExerciseSuite } from '../../engine/automata/tm/simulator';
import { DEFAULT_TEST_STEP_LIMIT } from '../../engine/automata/tm/types';
import type { TMBlockProgram } from '../../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../../engine/core/types';
import { tmFinalCopiarOrdenarExercise } from '../../exercises/tm-final-copiar-ordenar';
import { tmFinalCopiarOrdenarGuide } from '../tm-final-copiar-ordenar';

/**
 * Máquina de Turing de referencia armada siguiendo exactamente las piezas de la guía
 * "Cabi te pregunta" del Ejercicio 2 (Camino A + Camino B con auxiliares A, X e Y).
 * Vive solo en los tests; nunca se expone ni se importa en la UI.
 */
function buildExercise2GuideReferenceProgram(): TMBlockProgram {
  return {
    inputAlphabet: [...tmFinalCopiarOrdenarExercise.sigma],
    auxiliarySymbols: ['A', 'X', 'Y'],
    states: [
      // P3 + P4: avanza hasta * y se mueve una celda a la izquierda
      {
        id: 'q_buscar_fin',
        name: 'q_buscar_fin',
        isInitial: true,
        isFinal: false,
        rules: [
          {
            id: 'r_p3_avanza',
            readSymbols: ['1', '2'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_buscar_fin',
          },
          {
            id: 'r_p4_asterisco',
            readSymbols: ['*'],
            write: { mode: 'keep' },
            move: 'I',
            nextStateId: 'q_decidir',
          },
        ],
      },
      // P5: decide Camino A (último 2) vs Camino B (último 1)
      {
        id: 'q_decidir',
        name: 'q_decidir',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_p5_camino_a',
            readSymbols: ['2'],
            write: { mode: 'keep' },
            move: 'P',
            nextStateId: 'q_camino_A',
          },
          {
            id: 'r_p5_camino_b',
            readSymbols: ['1'],
            write: { mode: 'keep' },
            move: 'P',
            nextStateId: 'q_volver_inicio_1',
          },
        ],
      },
      // A1 + A2: reemplaza cada 1 por A hacia la izquierda y para al leer ƀ
      {
        id: 'q_camino_A',
        name: 'q_camino_A',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_a1_cambia_1',
            readSymbols: ['1'],
            write: { mode: 'fixed', symbol: 'A' },
            move: 'I',
            nextStateId: 'q_camino_A',
          },
          {
            id: 'r_a1_deja_2',
            readSymbols: ['2'],
            write: { mode: 'keep' },
            move: 'I',
            nextStateId: 'q_camino_A',
          },
          {
            id: 'r_a2_fin',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'P',
            nextStateId: 'q_fin',
          },
        ],
      },
      // B3: vuelve al principio hasta ƀ y avanza una celda
      {
        id: 'q_volver_inicio_1',
        name: 'q_volver_inicio_1',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_b3_izq',
            readSymbols: ['1', '2', 'X'],
            write: { mode: 'keep' },
            move: 'I',
            nextStateId: 'q_volver_inicio_1',
          },
          {
            id: 'r_b3_borde',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_buscar_1',
          },
        ],
      },
      // B4 + B7: marca cada 1 con X; al leer * pasa a la segunda pasada
      {
        id: 'q_buscar_1',
        name: 'q_buscar_1',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_b4_salta',
            readSymbols: ['X', '2'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_buscar_1',
          },
          {
            id: 'r_b4_marca_1',
            readSymbols: ['1'],
            write: { mode: 'fixed', symbol: 'X' },
            move: 'D',
            nextStateId: 'q_llevar_1',
          },
          {
            id: 'r_b7_fin_pasada1',
            readSymbols: ['*'],
            write: { mode: 'keep' },
            move: 'I',
            nextStateId: 'q_volver_inicio_2',
          },
        ],
      },
      // B5: lleva un 1 hasta el primer ƀ a la derecha
      {
        id: 'q_llevar_1',
        name: 'q_llevar_1',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_b5_der',
            readSymbols: ['1', '2', '*'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_llevar_1',
          },
          {
            id: 'r_b5_escribe_1',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'fixed', symbol: '1' },
            move: 'I',
            nextStateId: 'q_volver_X',
          },
        ],
      },
      // B6: regresa hasta la X marcada y avanza una celda
      {
        id: 'q_volver_X',
        name: 'q_volver_X',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_b6_izq',
            readSymbols: ['1', '2', '*'],
            write: { mode: 'keep' },
            move: 'I',
            nextStateId: 'q_volver_X',
          },
          {
            id: 'r_b6_marca',
            readSymbols: ['X'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_buscar_1',
          },
        ],
      },
      // B8 (pasada 2): vuelve al principio saltando X y 2
      {
        id: 'q_volver_inicio_2',
        name: 'q_volver_inicio_2',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_b8_inicio_izq',
            readSymbols: ['X', '2'],
            write: { mode: 'keep' },
            move: 'I',
            nextStateId: 'q_volver_inicio_2',
          },
          {
            id: 'r_b8_inicio_borde',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_buscar_2',
          },
        ],
      },
      // B8 + B9: saltea X/Y, marca cada 2 con Y; al leer * restaura marcas
      {
        id: 'q_buscar_2',
        name: 'q_buscar_2',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_b8_salta_xy',
            readSymbols: ['X', 'Y'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_buscar_2',
          },
          {
            id: 'r_b8_marca_2',
            readSymbols: ['2'],
            write: { mode: 'fixed', symbol: 'Y' },
            move: 'D',
            nextStateId: 'q_llevar_2',
          },
          {
            id: 'r_b9_fin_pasada2',
            readSymbols: ['*'],
            write: { mode: 'keep' },
            move: 'I',
            nextStateId: 'q_restaurar',
          },
        ],
      },
      // B8: lleva un 2 hasta el primer ƀ a la derecha
      {
        id: 'q_llevar_2',
        name: 'q_llevar_2',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_b8_llevar_der',
            readSymbols: ['X', '2', '*', '1'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_llevar_2',
          },
          {
            id: 'r_b8_escribe_2',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'fixed', symbol: '2' },
            move: 'I',
            nextStateId: 'q_volver_Y',
          },
        ],
      },
      // B8: vuelve hasta la Y marcada y avanza una celda
      {
        id: 'q_volver_Y',
        name: 'q_volver_Y',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_b8_volver_izq',
            readSymbols: ['1', '2', '*', 'X'],
            write: { mode: 'keep' },
            move: 'I',
            nextStateId: 'q_volver_Y',
          },
          {
            id: 'r_b8_marca_y',
            readSymbols: ['Y'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_buscar_2',
          },
        ],
      },
      // B9: restaura X → 1 e Y → 2 hasta leer ƀ y parar en estado final
      {
        id: 'q_restaurar',
        name: 'q_restaurar',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_b9_x',
            readSymbols: ['X'],
            write: { mode: 'fixed', symbol: '1' },
            move: 'I',
            nextStateId: 'q_restaurar',
          },
          {
            id: 'r_b9_y',
            readSymbols: ['Y'],
            write: { mode: 'fixed', symbol: '2' },
            move: 'I',
            nextStateId: 'q_restaurar',
          },
          {
            id: 'r_b9_fin',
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

describe('MT de referencia armada según piezas de "Cabi te pregunta" (Ejercicio 2)', () => {
  it('desbloquea 12 piezas y aprueba los 11 casos del Ejercicio 2 sin tocar src/engine', () => {
    const pieces = tmFinalCopiarOrdenarGuide.steps.filter(
      (step) => step.piece !== null,
    );
    expect(pieces).toHaveLength(12);

    const program = buildExercise2GuideReferenceProgram();
    const { compiled, issues } = compileTMProgram(program);
    expect(compiled).not.toBeNull();
    expect(issues).toEqual([]);

    const suite = runTMExerciseSuite(
      compiled!,
      tmFinalCopiarOrdenarExercise,
      DEFAULT_TEST_STEP_LIMIT,
    );
    expect(suite.totalCount).toBe(11);
    expect(suite.passedCount).toBe(11);
    expect(suite.allPassed).toBe(true);
  });
});
