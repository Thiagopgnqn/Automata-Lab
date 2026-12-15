import { describe, expect, it } from 'vitest';
import { BLANK_SYMBOL } from '../../../core/types';
import { compileTMProgram } from '../compiler';
import {
  createTMSession,
  extendTMStepLimit,
  getCurrentSnapshot,
  runTMTestCase,
  runTMToPauseOrHalt,
  stepTMBackward,
  stepTMForward,
} from '../simulator';
import { extractTrimmedTapeString } from '../tape';
import type { TMBlockProgram } from '../types';

describe('Simulador paso a paso de Máquina de Turing (simulator.ts)', () => {
  it('avanza paso a paso y rebobina exactamente con stepTMBackward', () => {
    const program: TMBlockProgram = {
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
              id: 'r_a',
              readSymbols: ['A'],
              write: { mode: 'fixed', symbol: 'B' },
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

    const { compiled } = compileTMProgram(program);
    expect(compiled).not.toBeNull();

    let session = createTMSession(compiled!, 'AA');
    expect(getCurrentSnapshot(session).step).toBe(0);
    expect(getCurrentSnapshot(session).headIndex).toBe(0);

    session = stepTMForward(session);
    expect(getCurrentSnapshot(session).step).toBe(1);
    expect(getCurrentSnapshot(session).headIndex).toBe(1);
    expect(extractTrimmedTapeString(getCurrentSnapshot(session).tape)).toBe('BA');

    session = stepTMForward(session);
    expect(getCurrentSnapshot(session).step).toBe(2);
    expect(getCurrentSnapshot(session).headIndex).toBe(2);
    expect(extractTrimmedTapeString(getCurrentSnapshot(session).tape)).toBe('BB');

    session = stepTMForward(session);
    expect(session.status).toBe('halted_accepted');
    expect(getCurrentSnapshot(session).step).toBe(3);
    expect(getCurrentSnapshot(session).stateId).toBe('q_fin');
    expect(getCurrentSnapshot(session).lastAppliedTransition?.label).toBe(
      `${BLANK_SYMBOL};${BLANK_SYMBOL},P`,
    );

    // Rebobinar hasta el paso 1 y verificar restauración exacta de cinta y cabezal
    session = stepTMBackward(session);
    session = stepTMBackward(session);
    expect(session.status).toBe('ready');
    expect(getCurrentSnapshot(session).step).toBe(1);
    expect(getCurrentSnapshot(session).headIndex).toBe(1);
    expect(extractTrimmedTapeString(getCurrentSnapshot(session).tape)).toBe('BA');

    // Re-ejecutar hasta terminar
    session = runTMToPauseOrHalt(session);
    expect(session.status).toBe('halted_accepted');
    expect(extractTrimmedTapeString(getCurrentSnapshot(session).tape)).toBe('BB');
  });

  it('rechaza si frena en un estado no final e informa el par (estado, símbolo) faltante', () => {
    const program: TMBlockProgram = {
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
              id: 'r_a',
              readSymbols: ['A'],
              write: { mode: 'keep' },
              move: 'D',
              nextStateId: 'q0',
            },
          ],
        },
      ],
    };

    const { compiled } = compileTMProgram(program);
    const result = runTMTestCase(compiled!, {
      id: 'rej',
      label: 'Falta regla para B',
      input: 'AB',
      expectedAccepted: true,
      expectedTapeOutput: 'AB',
    });

    expect(result.passed).toBe(false);
    expect(result.reason).toBe('rejected');
    expect(result.finalStatus).toBe('halted_rejected');
    expect(result.message).toContain('"q0"');
    expect(result.message).toContain('"B"');
  });

  it('pausa a los 500 pasos en modo interactivo con opción de extender y corta a los 1000 en tests', () => {
    const loopProgram: TMBlockProgram = {
      inputAlphabet: ['A'],
      auxiliarySymbols: [],
      states: [
        {
          id: 'q0',
          name: 'q0',
          isInitial: true,
          isFinal: false,
          rules: [
            {
              id: 'r_loop',
              readSymbols: ['A', BLANK_SYMBOL],
              write: { mode: 'keep' },
              move: 'D',
              nextStateId: 'q0',
            },
          ],
        },
      ],
    };

    const { compiled } = compileTMProgram(loopProgram);
    let session = createTMSession(compiled!, 'A');
    session = runTMToPauseOrHalt(session);

    expect(session.status).toBe('paused_step_limit');
    expect(getCurrentSnapshot(session).step).toBe(500);

    session = extendTMStepLimit(session, 500);
    expect(session.status).toBe('ready');
    expect(session.stepLimit).toBe(1000);

    session = runTMToPauseOrHalt(session);
    expect(session.status).toBe('paused_step_limit');
    expect(getCurrentSnapshot(session).step).toBe(1000);

    const testResult = runTMTestCase(compiled!, {
      id: 'loop-test',
      label: 'Bucle infinito',
      input: 'A',
      expectedAccepted: true,
    });

    expect(testResult.passed).toBe(false);
    expect(testResult.reason).toBe('step_limit_exceeded');
    expect(testResult.stepsTaken).toBe(1000);
  });
});
