import { describe, expect, it } from 'vitest';
import { BLANK_SYMBOL } from '../../../core/types';
import {
  addTMRule,
  addTMState,
  compactEdgeLabels,
  removeTMRule,
  removeTMRulesBetween,
  removeTMState,
  renameTMState,
  setTMFinalState,
  setTMInitialState,
  updateTMRule,
} from '../programOps';
import type { TMBlockProgram } from '../types';

function makeBaseProgram(): TMBlockProgram {
  return {
    inputAlphabet: ['A', 'B'],
    auxiliarySymbols: [],
    states: [
      {
        id: 'q0',
        name: 'q0',
        isInitial: true,
        isFinal: false,
        rules: [],
      },
    ],
  };
}

describe('Operaciones puras de edición sobre TMBlockProgram (programOps.ts)', () => {
  it('agrega estados con nombre automático q0, q1, ... sin mutar el programa previo', () => {
    const base = makeBaseProgram();
    const { program: withQ1, createdState: q1 } = addTMState(base);
    const { program: withQ2, createdState: q2 } = addTMState(withQ1);

    expect(base.states).toHaveLength(1);
    expect(q1.name).toBe('q1');
    expect(q1.isInitial).toBe(false);
    expect(q2.name).toBe('q2');
    expect(withQ2.states.map((s) => s.name)).toEqual(['q0', 'q1', 'q2']);
  });

  it('marca inicial único y final de forma pura', () => {
    const base = makeBaseProgram();
    const { program: withQ1, createdState: q1 } = addTMState(base);

    const initialQ1 = setTMInitialState(withQ1, q1.id, true);
    expect(initialQ1.states.find((s) => s.id === 'q0')?.isInitial).toBe(false);
    expect(initialQ1.states.find((s) => s.id === q1.id)?.isInitial).toBe(true);

    const finalQ1 = setTMFinalState(initialQ1, q1.id, true);
    expect(finalQ1.states.find((s) => s.id === q1.id)?.isFinal).toBe(true);
  });

  it('agrega, edita y borra reglas, y mantiene coherencia de destinos al renombrar estados', () => {
    const base = makeBaseProgram();
    const { program: withQ1, createdState: q1 } = addTMState(base);

    const { program: withRule, createdRule } = addTMRule(withQ1, 'q0', {
      readSymbols: ['A'],
      write: { mode: 'keep' },
      move: 'D',
      nextStateId: q1.id,
    });
    expect(createdRule).not.toBeNull();
    expect(withRule.states[0].rules).toHaveLength(1);

    const updated = updateTMRule(withRule, 'q0', createdRule!.id, (rule) => ({
      ...rule,
      move: 'I',
    }));
    expect(updated.states[0].rules[0].move).toBe('I');

    const renamed = renameTMState(updated, q1.id, 'q_fin');
    expect(renamed.states.find((s) => s.id === q1.id)?.name).toBe('q_fin');
    expect(renamed.states[0].rules[0].nextStateId).toBe(q1.id);

    const removedRule = removeTMRule(renamed, 'q0', createdRule!.id);
    expect(removedRule.states[0].rules).toHaveLength(0);
  });

  it('elimina un estado o las reglas entre dos estados sin mutar el original', () => {
    const base = makeBaseProgram();
    const { program: withQ1, createdState: q1 } = addTMState(base);
    const { program: withRule } = addTMRule(withQ1, 'q0', {
      readSymbols: [BLANK_SYMBOL],
      write: { mode: 'keep' },
      move: 'P',
      nextStateId: q1.id,
    });

    const clearedEdge = removeTMRulesBetween(withRule, 'q0', q1.id);
    expect(clearedEdge.states[0].rules).toHaveLength(0);

    const withoutQ1 = removeTMState(withRule, q1.id);
    expect(withoutQ1.states).toHaveLength(1);
    expect(withRule.states).toHaveLength(2);
  });

  it('compacta etiquetas paralelas con igual acción de escritura y movimiento', () => {
    expect(
      compactEdgeLabels(['A;A,D', 'B;F,D', 'C;C,D', 'F;F,D']),
    ).toEqual(['A,C,F;=,D', 'B;F,D']);

    expect(compactEdgeLabels(['A;F,D', 'C;F,D', 'D;D,I'])).toEqual([
      'A,C;F,D',
      'D;D,I',
    ]);
  });
});
