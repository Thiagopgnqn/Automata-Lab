import type { HeadMove, SimulationStartOptions } from '../../core/types';
import { makeTransitionKey } from './compiler';
import {
  createTape,
  extractTrimmedTapeString,
  formatTapeWithBlanks,
  readTapeCell,
  writeTapeCell,
} from './tape';
import {
  DEFAULT_INTERACTIVE_STEP_LIMIT,
  DEFAULT_TEST_STEP_LIMIT,
  type CompiledTM,
  type TMExercise,
  type TMExerciseSuiteResult,
  type TMSimulationSession,
  type TMSnapshot,
  type TMTestCase,
  type TMTestCaseResult,
} from './types';

function headDelta(move: HeadMove): number {
  switch (move) {
    case 'L':
      return -1;
    case 'R':
      return 1;
    case 'S':
      return 0;
  }
}

function getStateName(compiled: CompiledTM, stateId: string): string {
  return compiled.Q.find((state) => state.id === stateId)?.name ?? stateId;
}

/** Devuelve el snapshot activo bajo el cursor actual (soporta rebobinado). */
export function getCurrentSnapshot(session: TMSimulationSession): TMSnapshot {
  return session.snapshots[session.cursor];
}

/** Inicia una nueva sesión de simulación sobre `input` a partir de una MT compilada. */
export function createTMSession(
  compiled: CompiledTM,
  input: string,
  options?: SimulationStartOptions,
): TMSimulationSession {
  const { tape, initialHeadIndex } = createTape(
    input,
    options?.initialHeadOffset ?? 0,
  );
  const stepLimit = options?.stepLimit ?? DEFAULT_INTERACTIVE_STEP_LIMIT;

  const initialSnapshot: TMSnapshot = {
    step: 0,
    stateId: compiled.q0,
    headIndex: initialHeadIndex,
    tape,
    lastAppliedTransition: null,
    missingPair: null,
  };

  return {
    compiled,
    snapshots: [initialSnapshot],
    cursor: 0,
    stepLimit,
    status: 'ready',
  };
}

/**
 * Avanza exactamente un paso de cómputo.
 * - Si no existe transición para `(estadoActual, símboloLeído)`, frena:
 *   acepta si `estadoActual ∈ F`, o rechaza informando el par sin regla.
 * - Si existe transición pero ya alcanzó `stepLimit`, pausa en `paused_step_limit`.
 * - Si tras aplicar la transición el nuevo estado no tiene transición para el nuevo símbolo,
 *   deja la máquina detenida de inmediato conservando `lastAppliedTransition`.
 */
export function stepTMForward(session: TMSimulationSession): TMSimulationSession {
  if (
    session.status === 'halted_accepted' ||
    session.status === 'halted_rejected'
  ) {
    return session;
  }

  const current = session.snapshots[session.cursor];
  const currentSymbol = readTapeCell(current.tape, current.headIndex);
  const transition =
    session.compiled.delta[makeTransitionKey(current.stateId, currentSymbol)];

  if (!transition) {
    const isFinal = session.compiled.F.includes(current.stateId);
    if (isFinal) {
      return {
        ...session,
        status: 'halted_accepted',
      };
    }

    const updatedCurrent: TMSnapshot = {
      ...current,
      missingPair: {
        stateId: current.stateId,
        stateName: getStateName(session.compiled, current.stateId),
        readSymbol: currentSymbol,
      },
    };
    const nextSnapshots = session.snapshots.slice(0, session.cursor + 1);
    nextSnapshots[session.cursor] = updatedCurrent;

    return {
      ...session,
      snapshots: nextSnapshots,
      status: 'halted_rejected',
    };
  }

  if (current.step >= session.stepLimit) {
    return {
      ...session,
      status: 'paused_step_limit',
    };
  }

  const nextHeadIndex = current.headIndex + headDelta(transition.move);
  const nextTape = writeTapeCell(
    current.tape,
    current.headIndex,
    transition.writeSymbol,
    nextHeadIndex,
  );
  const nextReadSymbol = readTapeCell(nextTape, nextHeadIndex);
  const nextTransition =
    session.compiled.delta[
      makeTransitionKey(transition.toStateId, nextReadSymbol)
    ];

  let nextStatus: TMSimulationSession['status'] =
    session.status === 'running' ? 'running' : 'ready';
  let missingPair: TMSnapshot['missingPair'] = null;

  if (!nextTransition) {
    if (session.compiled.F.includes(transition.toStateId)) {
      nextStatus = 'halted_accepted';
    } else {
      nextStatus = 'halted_rejected';
      missingPair = {
        stateId: transition.toStateId,
        stateName: getStateName(session.compiled, transition.toStateId),
        readSymbol: nextReadSymbol,
      };
    }
  }

  const nextSnapshot: TMSnapshot = {
    step: current.step + 1,
    stateId: transition.toStateId,
    headIndex: nextHeadIndex,
    tape: nextTape,
    lastAppliedTransition: transition,
    missingPair,
  };

  const prefix = session.snapshots.slice(0, session.cursor + 1);
  prefix.push(nextSnapshot);

  return {
    ...session,
    snapshots: prefix,
    cursor: prefix.length - 1,
    status: nextStatus,
  };
}

/** Retrocede un paso exacto restaurando cinta, cabezal y estado desde el historial. */
export function stepTMBackward(session: TMSimulationSession): TMSimulationSession {
  if (session.cursor === 0) {
    if (session.status === 'ready') {
      return session;
    }
    const baseSnapshot: TMSnapshot = {
      ...session.snapshots[0],
      missingPair: null,
    };
    const nextSnapshots = [...session.snapshots];
    nextSnapshots[0] = baseSnapshot;
    return {
      ...session,
      snapshots: nextSnapshots,
      status: 'ready',
    };
  }

  return {
    ...session,
    cursor: session.cursor - 1,
    status: 'ready',
  };
}

/** Extiende el tope preventivo de pasos en modo interactivo para seguir probando. */
export function extendTMStepLimit(
  session: TMSimulationSession,
  extraSteps = DEFAULT_INTERACTIVE_STEP_LIMIT,
): TMSimulationSession {
  return {
    ...session,
    stepLimit: session.stepLimit + extraSteps,
    status:
      session.status === 'paused_step_limit' ? 'ready' : session.status,
  };
}

/** Ejecuta de corrido hasta que la máquina acepte, rechace o alcance `stepLimit`. */
export function runTMToPauseOrHalt(
  session: TMSimulationSession,
): TMSimulationSession {
  let current = session;
  while (current.status === 'ready' || current.status === 'running') {
    const next = stepTMForward(current);
    if (next === current) {
      break;
    }
    current = next;
  }
  return current;
}

/** Evalúa un único caso de prueba con tope duro de pasos (1000 por defecto). */
export function runTMTestCase(
  compiled: CompiledTM,
  testCase: TMTestCase,
  maxSteps = DEFAULT_TEST_STEP_LIMIT,
): TMTestCaseResult {
  const initialSession = createTMSession(compiled, testCase.input, {
    initialHeadOffset: testCase.initialHeadOffset ?? 0,
    stepLimit: maxSteps,
  });
  const finalSession = runTMToPauseOrHalt(initialSession);
  const snapshot = getCurrentSnapshot(finalSession);
  const actualTapeOutput = extractTrimmedTapeString(snapshot.tape);
  const finalStateName = getStateName(compiled, snapshot.stateId);
  const actualAccepted = finalSession.status === 'halted_accepted';
  const formattedInput = formatTapeWithBlanks(testCase.input);
  const formattedActualOutput = formatTapeWithBlanks(actualTapeOutput);
  const formattedExpectedOutput =
    testCase.expectedTapeOutput !== undefined
      ? formatTapeWithBlanks(testCase.expectedTapeOutput)
      : undefined;

  if (finalSession.status === 'paused_step_limit') {
    return {
      testCase,
      passed: false,
      reason: 'step_limit_exceeded',
      message: `Posible bucle infinito: superó los ${maxSteps} pasos en el estado "${finalStateName}".`,
      stepsTaken: snapshot.step,
      finalStatus: finalSession.status,
      finalStateName,
      actualAccepted: false,
      actualTapeOutput,
      formattedInput,
      formattedExpectedOutput,
      formattedActualOutput,
      finalHeadIndex: snapshot.headIndex,
    };
  }

  if (testCase.expectedAccepted && !actualAccepted) {
    const missingDetail = snapshot.missingPair
      ? `Frenó en "${snapshot.missingPair.stateName}" (no es final) leyendo "${snapshot.missingPair.readSymbol}".`
      : `Frenó en "${finalStateName}", que no está marcado como final.`;
    return {
      testCase,
      passed: false,
      reason: 'rejected',
      message: `La máquina rechazó la entrada. ${missingDetail}`,
      stepsTaken: snapshot.step,
      finalStatus: finalSession.status,
      finalStateName,
      actualAccepted,
      actualTapeOutput,
      formattedInput,
      formattedExpectedOutput,
      formattedActualOutput,
      finalHeadIndex: snapshot.headIndex,
    };
  }

  if (!testCase.expectedAccepted && actualAccepted) {
    return {
      testCase,
      passed: false,
      reason: 'unexpected_accept',
      message: `Se esperaba que rechazara, pero aceptó en el estado final "${finalStateName}".`,
      stepsTaken: snapshot.step,
      finalStatus: finalSession.status,
      finalStateName,
      actualAccepted,
      actualTapeOutput,
      formattedInput,
      formattedExpectedOutput,
      formattedActualOutput,
      finalHeadIndex: snapshot.headIndex,
    };
  }

  if (
    testCase.expectedTapeOutput !== undefined &&
    actualTapeOutput !== testCase.expectedTapeOutput
  ) {
    return {
      testCase,
      passed: false,
      reason: 'wrong_tape_output',
      message: `Aceptó en "${finalStateName}", pero la cinta quedó en ${formattedActualOutput} y se esperaba ${formattedExpectedOutput}.`,
      stepsTaken: snapshot.step,
      finalStatus: finalSession.status,
      finalStateName,
      actualAccepted,
      actualTapeOutput,
      formattedInput,
      formattedExpectedOutput,
      formattedActualOutput,
      finalHeadIndex: snapshot.headIndex,
    };
  }

  if (
    testCase.expectedFinalHeadIndex !== undefined &&
    snapshot.headIndex !== testCase.expectedFinalHeadIndex
  ) {
    return {
      testCase,
      passed: false,
      reason: 'wrong_head_position',
      message: `La cinta coincide, pero el cabezal terminó en la celda ${snapshot.headIndex} y se esperaba ${testCase.expectedFinalHeadIndex}.`,
      stepsTaken: snapshot.step,
      finalStatus: finalSession.status,
      finalStateName,
      actualAccepted,
      actualTapeOutput,
      formattedInput,
      formattedExpectedOutput,
      formattedActualOutput,
      finalHeadIndex: snapshot.headIndex,
    };
  }

  return {
    testCase,
    passed: true,
    reason: 'passed',
    message: `¡Aprobado en ${snapshot.step} ${snapshot.step === 1 ? 'paso' : 'pasos'}!`,
    stepsTaken: snapshot.step,
    finalStatus: finalSession.status,
    finalStateName,
    actualAccepted,
    actualTapeOutput,
    formattedInput,
    formattedExpectedOutput,
    formattedActualOutput,
    finalHeadIndex: snapshot.headIndex,
  };
}

/** Corre toda la batería de casos de prueba de un ejercicio sin asumir cantidad fija. */
export function runTMExerciseSuite(
  compiled: CompiledTM,
  exercise: TMExercise,
  maxSteps = DEFAULT_TEST_STEP_LIMIT,
): TMExerciseSuiteResult {
  const results = exercise.testCases.map((testCase) =>
    runTMTestCase(compiled, testCase, maxSteps),
  );
  const passedCount = results.filter((result) => result.passed).length;

  return {
    exerciseId: exercise.id,
    allPassed: results.length > 0 && passedCount === results.length,
    passedCount,
    totalCount: results.length,
    results,
  };
}
