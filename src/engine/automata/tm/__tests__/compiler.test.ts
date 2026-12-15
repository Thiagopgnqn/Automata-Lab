import { describe, expect, it } from 'vitest';
import { BLANK_SYMBOL } from '../../../core/types';
import { compileTMProgram, formatTransitionLabel, makeTransitionKey } from '../compiler';
import { buildTMFormalDefinition } from '../formal';
import { buildTMGraphModel } from '../graph';
import type { TMBlockProgram } from '../types';

describe('Compilador de bloques a MT determinista (compiler.ts)', () => {
  it('expande reglas agrupadas y usa el formato "leído; escrito, movimiento"', () => {
    expect(formatTransitionLabel('B', 'F', 'D')).toBe('B;F,D');

    const program: TMBlockProgram = {
      inputAlphabet: ['A', 'B', 'C'],
      auxiliarySymbols: ['X'],
      states: [
        {
          id: 'q0',
          name: 'q0',
          isInitial: true,
          isFinal: false,
          rules: [
            {
              id: 'r_keep',
              readSymbols: ['A', 'C'],
              write: { mode: 'keep' },
              move: 'D',
              nextStateId: 'q0',
            },
            {
              id: 'r_b',
              readSymbols: ['B'],
              write: { mode: 'fixed', symbol: 'F' },
              move: 'D',
              nextStateId: 'q1',
            },
          ],
        },
        {
          id: 'q1',
          name: 'q_fin',
          isInitial: false,
          isFinal: true,
          rules: [],
        },
      ],
    };

    const { compiled, issues } = compileTMProgram(program);

    expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    expect(compiled).not.toBeNull();
    expect(compiled?.blank).toBe(BLANK_SYMBOL);
    expect(compiled?.sigma).toEqual(['A', 'B', 'C']);
    expect(compiled?.gamma).toEqual(['A', 'B', 'C', 'X', 'F', BLANK_SYMBOL]);

    expect(compiled?.delta[makeTransitionKey('q0', 'A')].label).toBe('A;A,D');
    expect(compiled?.delta[makeTransitionKey('q0', 'C')].label).toBe('C;C,D');
    expect(compiled?.delta[makeTransitionKey('q0', 'B')].label).toBe('B;F,D');
    expect(compiled?.delta[makeTransitionKey('q0', 'B')].sourceRuleBlockId).toBe('r_b');
  });

  it('detecta no-determinismo si un símbolo se repite dentro del mismo estado', () => {
    const program: TMBlockProgram = {
      inputAlphabet: ['A', 'B'],
      auxiliarySymbols: [],
      states: [
        {
          id: 'q0',
          name: 'q0',
          isInitial: true,
          isFinal: true,
          rules: [
            {
              id: 'r1',
              readSymbols: ['A', 'B'],
              write: { mode: 'keep' },
              move: 'D',
              nextStateId: 'q0',
            },
            {
              id: 'r2',
              readSymbols: ['B'],
              write: { mode: 'fixed', symbol: 'A' },
              move: 'P',
              nextStateId: 'q0',
            },
          ],
        },
      ],
    };

    const { compiled, issues } = compileTMProgram(program);
    expect(compiled).toBeNull();
    expect(issues.some((i) => i.code === 'non_deterministic_rule')).toBe(true);
  });

  it('valida que haya exactamente un estado inicial y destinos existentes', () => {
    const program: TMBlockProgram = {
      inputAlphabet: ['A'],
      auxiliarySymbols: [],
      states: [
        {
          id: 'q0',
          name: 'q0',
          isInitial: false,
          isFinal: false,
          rules: [
            {
              id: 'r1',
              readSymbols: ['A'],
              write: { mode: 'keep' },
              move: 'D',
              nextStateId: 'inexistente',
            },
          ],
        },
      ],
    };

    const { compiled, issues } = compileTMProgram(program);
    expect(compiled).toBeNull();
    expect(issues.some((i) => i.code === 'missing_initial_state')).toBe(true);
    expect(issues.some((i) => i.code === 'invalid_target_state')).toBe(true);
  });

  it('expande "todos los demás símbolos" a los símbolos de Γ sin cubrir y se refleja en formal y grafo', () => {
    const program: TMBlockProgram = {
      inputAlphabet: ['A', 'B', 'C'],
      auxiliarySymbols: [],
      states: [
        {
          id: 'q0',
          name: 'q0',
          isInitial: true,
          isFinal: false,
          rules: [
            {
              id: 'r_b',
              readSymbols: ['B'],
              write: { mode: 'fixed', symbol: 'F' },
              move: 'D',
              nextStateId: 'q0',
            },
            {
              id: 'r_blank',
              readSymbols: [BLANK_SYMBOL],
              write: { mode: 'keep' },
              move: 'P',
              nextStateId: 'q_fin',
            },
            {
              id: 'r_others',
              readSymbols: [],
              readOthers: true,
              write: { mode: 'keep' },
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

    const { compiled, issues } = compileTMProgram(program);
    expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    expect(compiled).not.toBeNull();

    // Γ = {A, B, C, F, ƀ} -> B y ƀ ya están cubiertos, así que r_others expande A, C y F
    expect(compiled?.delta[makeTransitionKey('q0', 'A')].label).toBe('A;A,D');
    expect(compiled?.delta[makeTransitionKey('q0', 'C')].label).toBe('C;C,D');
    expect(compiled?.delta[makeTransitionKey('q0', 'F')].label).toBe('F;F,D');
    expect(compiled?.delta[makeTransitionKey('q0', 'A')].sourceRuleBlockId).toBe(
      'r_others',
    );
    expect(compiled?.delta[makeTransitionKey('q0', 'B')].label).toBe('B;F,D');

    const formal = buildTMFormalDefinition(compiled!);
    expect(formal.delta).toHaveLength(5);

    const graph = buildTMGraphModel(compiled!);
    const q0Loop = graph.edges.find((e) => e.from === 'q0' && e.to === 'q0');
    expect(q0Loop?.transitions.map((t) => t.label).sort()).toEqual([
      'A;A,D',
      'B;F,D',
      'C;C,D',
      'F;F,D',
    ]);
  });

  it('rechaza por no determinismo si hay dos reglas "todos los demás" en el mismo estado', () => {
    const program: TMBlockProgram = {
      inputAlphabet: ['A', 'B'],
      auxiliarySymbols: [],
      states: [
        {
          id: 'q0',
          name: 'q0',
          isInitial: true,
          isFinal: true,
          rules: [
            {
              id: 'r_o1',
              readSymbols: [],
              readOthers: true,
              write: { mode: 'keep' },
              move: 'D',
              nextStateId: 'q0',
            },
            {
              id: 'r_o2',
              readSymbols: [],
              readOthers: true,
              write: { mode: 'keep' },
              move: 'I',
              nextStateId: 'q0',
            },
          ],
        },
      ],
    };

    const { compiled, issues } = compileTMProgram(program);
    expect(compiled).toBeNull();
    expect(
      issues.some(
        (i) => i.code === 'non_deterministic_rule' && i.ruleId === 'r_o2',
      ),
    ).toBe(true);
  });

  it('avisa como advertencia si una regla "todos los demás" no deja símbolos sin cubrir', () => {
    const program: TMBlockProgram = {
      inputAlphabet: ['A'],
      auxiliarySymbols: [],
      states: [
        {
          id: 'q0',
          name: 'q0',
          isInitial: true,
          isFinal: true,
          rules: [
            {
              id: 'r_all',
              readSymbols: ['A', BLANK_SYMBOL],
              write: { mode: 'keep' },
              move: 'D',
              nextStateId: 'q0',
            },
            {
              id: 'r_others',
              readSymbols: [],
              readOthers: true,
              write: { mode: 'keep' },
              move: 'P',
              nextStateId: 'q0',
            },
          ],
        },
      ],
    };

    const { compiled, issues } = compileTMProgram(program);
    expect(compiled).not.toBeNull();
    expect(
      issues.some(
        (i) =>
          i.code === 'empty_others_rule' &&
          i.severity === 'warning' &&
          i.ruleId === 'r_others',
      ),
    ).toBe(true);
  });

  it('incluye los símbolos auxiliares en Γ, en la definición formal y en "todos los demás"', () => {
    const program: TMBlockProgram = {
      inputAlphabet: ['1', '2', '*'],
      auxiliarySymbols: ['A', 'X'],
      states: [
        {
          id: 'q0',
          name: 'q0',
          isInitial: true,
          isFinal: false,
          rules: [
            {
              id: 'r_1',
              readSymbols: ['1'],
              write: { mode: 'fixed', symbol: 'A' },
              move: 'D',
              nextStateId: 'q0',
            },
            {
              id: 'r_blank',
              readSymbols: [BLANK_SYMBOL],
              write: { mode: 'keep' },
              move: 'P',
              nextStateId: 'q_fin',
            },
            {
              id: 'r_others',
              readSymbols: [],
              readOthers: true,
              write: { mode: 'keep' },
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

    const { compiled, issues } = compileTMProgram(program);
    expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    expect(compiled).not.toBeNull();
    expect(compiled?.sigma).toEqual(['1', '2', '*']);
    expect(compiled?.gamma).toEqual(['1', '2', '*', 'A', 'X', BLANK_SYMBOL]);

    // "todos los demás" debe cubrir también el auxiliar X además de 2 y *
    expect(compiled?.delta[makeTransitionKey('q0', 'X')].label).toBe('X;X,D');
    expect(compiled?.delta[makeTransitionKey('q0', 'A')].label).toBe('A;A,D');

    const formal = buildTMFormalDefinition(compiled!);
    expect(formal.sigma).toEqual(['1', '2', '*']);
    expect(formal.gamma).toEqual(['1', '2', '*', 'A', 'X', BLANK_SYMBOL]);
    expect(formal.delta.some((row) => row.readSymbol === 'X')).toBe(true);
  });
});
