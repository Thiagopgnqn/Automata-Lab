import { describe, expect, it } from 'vitest';
import { BLANK_SYMBOL } from '../../../core/types';
import { automatonRegistry } from '../../../core/registry';
import { tmReplaceBaDeExercise } from '../../../../exercises/tm-replace-ba-de';
import { compileTMProgram } from '../compiler';
import { buildTMFormalDefinition } from '../formal';
import { buildTMGraphModel } from '../graph';
import { tmEngineModule } from '../index';
import { runTMExerciseSuite } from '../simulator';
import type { TMBlockProgram } from '../types';

/**
 * Máquina de Turing determinista de referencia para el Ejercicio 1,
 * escrita íntegramente como programa en bloques con reglas agrupadas.
 */
function createExercise1ReferenceProgram(): TMBlockProgram {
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
            move: 'R',
            nextStateId: 'q0',
          },
          {
            id: 'r_q0_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'R',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_q0_d',
            readSymbols: ['D'],
            write: { mode: 'keep' },
            move: 'R',
            nextStateId: 'q_vio_D',
          },
          {
            id: 'r_q0_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'S',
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
            move: 'L',
            nextStateId: 'q_poner_F',
          },
          {
            id: 'r_qb_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'R',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_qb_d',
            readSymbols: ['D'],
            write: { mode: 'keep' },
            move: 'R',
            nextStateId: 'q_vio_D',
          },
          {
            id: 'r_qb_otros',
            readSymbols: ['C', 'E', 'F', 'G', 'H', 'I'],
            write: { mode: 'keep' },
            move: 'R',
            nextStateId: 'q0',
          },
          {
            id: 'r_qb_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'S',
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
            move: 'R',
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
            move: 'L',
            nextStateId: 'q_poner_H',
          },
          {
            id: 'r_qd_d',
            readSymbols: ['D'],
            write: { mode: 'keep' },
            move: 'R',
            nextStateId: 'q_vio_D',
          },
          {
            id: 'r_qd_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'R',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_qd_otros',
            readSymbols: ['A', 'C', 'F', 'G', 'H', 'I'],
            write: { mode: 'keep' },
            move: 'R',
            nextStateId: 'q0',
          },
          {
            id: 'r_qd_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'S',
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
            move: 'R',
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

describe('MT de referencia del Ejercicio 1 (BA → FG y DE → HI)', () => {
  it('queda registrada en el registro extensible del motor', () => {
    expect(automatonRegistry.get('tm')).toBe(tmEngineModule);
  });

  it('compila y aprueba el 100 % de los casos de prueba del Ejercicio 1', () => {
    const program = createExercise1ReferenceProgram();
    const { compiled, issues } = compileTMProgram(program);

    expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    expect(compiled).not.toBeNull();

    const suiteResult = runTMExerciseSuite(compiled!, tmReplaceBaDeExercise);

    expect(suiteResult.totalCount).toBe(tmReplaceBaDeExercise.testCases.length);
    expect(suiteResult.totalCount).toBeGreaterThanOrEqual(11);
    expect(suiteResult.passedCount).toBe(suiteResult.totalCount);
    expect(suiteResult.allPassed).toBe(true);

    const catedra = suiteResult.results.find(
      (result) => result.testCase.id === 'ex1-catedra',
    );
    expect(catedra?.formattedInput).toBe(`${BLANK_SYMBOL}CFHBAAGDE${BLANK_SYMBOL}`);
    expect(catedra?.formattedActualOutput).toBe(
      `${BLANK_SYMBOL}CFHFGAGHI${BLANK_SYMBOL}`,
    );
  });

  it('mantiene coherencia total entre Q, Σ, Γ, q0, F y δ expandida en la definición formal', () => {
    const program = createExercise1ReferenceProgram();
    const { compiled } = compileTMProgram(program);
    const formal = buildTMFormalDefinition(compiled!);

    expect(formal.tupleHeader).toBe('MT = (Q, Σ, Γ, δ, q0, F, ƀ)');
    expect(formal.blank).toBe(BLANK_SYMBOL);

    expect(formal.Q).toEqual([
      'q0',
      'q_vio_B',
      'q_poner_F',
      'q_vio_D',
      'q_poner_H',
      'q_fin',
    ]);
    expect(formal.q0).toBe('q0');
    expect(formal.Q).toContain(formal.q0);

    expect(formal.F).toEqual(['q_fin']);
    for (const finalState of formal.F) {
      expect(formal.Q).toContain(finalState);
    }

    expect(formal.sigma).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']);
    expect(formal.sigma).not.toContain(BLANK_SYMBOL);

    expect(formal.gamma).toContain(BLANK_SYMBOL);
    for (const symbol of formal.sigma) {
      expect(formal.gamma).toContain(symbol);
    }

    // 10 (q0) + 10 (q_vio_B) + 1 (q_poner_F) + 10 (q_vio_D) + 1 (q_poner_H) = 32
    expect(formal.delta).toHaveLength(32);

    const uniqueKeys = new Set<string>();
    for (const row of formal.delta) {
      expect(formal.Q).toContain(row.fromState);
      expect(formal.Q).toContain(row.toState);
      expect(formal.gamma).toContain(row.readSymbol);
      expect(formal.gamma).toContain(row.writeSymbol);
      expect(['L', 'R', 'S']).toContain(row.move);
      expect(row.label).toBe(`${row.readSymbol};${row.writeSymbol},${row.move}`);

      const key = `${row.fromState}::${row.readSymbol}`;
      expect(uniqueKeys.has(key)).toBe(false);
      uniqueKeys.add(key);
    }

    expect(formal.formattedText).toContain('MT = (Q, Σ, Γ, δ, q0, F, ƀ)');
    expect(formal.formattedText).toContain('δ(q_poner_F, B) = (q0, F, R)');
  });

  it('proyecta el grafo de estados agrupando aristas paralelas con etiquetas legibles', () => {
    const program = createExercise1ReferenceProgram();
    const { compiled } = compileTMProgram(program);
    const graph = buildTMGraphModel(compiled!);

    expect(graph.nodes).toHaveLength(6);
    expect(graph.nodes.find((n) => n.id === 'q0')?.isInitial).toBe(true);
    expect(graph.nodes.find((n) => n.id === 'q_fin')?.isFinal).toBe(true);

    const q0Loop = graph.edges.find(
      (edge) => edge.from === 'q0' && edge.to === 'q0',
    );
    expect(q0Loop?.isSelfLoop).toBe(true);
    expect(q0Loop?.transitions).toHaveLength(7);

    const putFToQ0 = graph.edges.find(
      (edge) => edge.from === 'q_poner_F' && edge.to === 'q0',
    );
    expect(putFToQ0?.transitions.map((t) => t.label)).toEqual(['B;F,R']);
  });
});
