import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  playAccept,
  playCellWrite,
  playHeadMove,
  playRejectOrLimit,
  playStepBack,
} from '../../audio/soundEngine';
import {
  compileTMProgram,
  createTMSession,
  extendTMStepLimit,
  extractTrimmedTapeString,
  formatTapeWithBlanks,
  getCurrentSnapshot,
  stepTMBackward,
  stepTMForward,
} from '../../engine/automata/tm';
import type {
  CompiledTM,
  TMBlockProgram,
  TMSimulationSession,
  TMSnapshot,
} from '../../engine/automata/tm/types';
import type { ValidationIssue } from '../../engine/core/types';

export type PlaybackSpeed = 0.5 | 1 | 2 | 4;

const SPEED_INTERVAL_MS: Record<PlaybackSpeed, number> = {
  0.5: 880,
  1: 460,
  2: 230,
  4: 105,
};

export interface WritePulse {
  cellIndex: number;
  step: number;
}

export interface UseTMSimulationResult {
  compiled: CompiledTM | null;
  issues: ValidationIssue[];
  session: TMSimulationSession | null;
  snapshot: TMSnapshot | null;
  currentStateName: string;
  tapeInput: string;
  formattedOutput: string;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  setSpeed: (speed: PlaybackSpeed) => void;
  stepForward: () => void;
  stepBackward: () => void;
  togglePlay: () => void;
  reset: (nextInput?: string) => void;
  extendLimit: () => void;
  lastWritePulse: WritePulse | null;
  stateChangeCount: number;
}

/** Conecta la interfaz con el motor puro de Máquina de Turing y el audio sintetizado. */
export function useTMSimulation(
  program: TMBlockProgram,
  initialInput: string,
): UseTMSimulationResult {
  const { compiled, issues } = useMemo(() => compileTMProgram(program), [program]);

  const [tapeInput, setTapeInput] = useState<string>(initialInput);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [lastWritePulse, setLastWritePulse] = useState<WritePulse | null>(null);
  const [stateChangeCount, setStateChangeCount] = useState<number>(0);

  const [session, setSession] = useState<TMSimulationSession | null>(() =>
    compiled ? createTMSession(compiled, initialInput) : null,
  );
  const sessionRef = useRef<TMSimulationSession | null>(session);
  sessionRef.current = session;

  // Reinicia sesión cuando cambia el programa compilado o la entrada por defecto al cambiar de ejercicio.
  const prevCompiledRef = useRef<CompiledTM | null>(compiled);
  useEffect(() => {
    if (prevCompiledRef.current !== compiled) {
      prevCompiledRef.current = compiled;
      const fresh = compiled ? createTMSession(compiled, tapeInput) : null;
      sessionRef.current = fresh;
      setIsPlaying(false);
      setLastWritePulse(null);
      setSession(fresh);
    }
  }, [compiled, tapeInput]);

  const emitForwardFeedback = useCallback(
    (prev: TMSimulationSession, next: TMSimulationSession) => {
      const prevSnap = getCurrentSnapshot(prev);
      const nextSnap = getCurrentSnapshot(next);

      if (nextSnap.stateId !== prevSnap.stateId) {
        setStateChangeCount((count) => count + 1);
      }

      const applied = nextSnap.lastAppliedTransition;
      if (applied && nextSnap.step > prevSnap.step) {
        if (applied.writeSymbol !== applied.readSymbol) {
          setLastWritePulse({ cellIndex: prevSnap.headIndex, step: nextSnap.step });
          playCellWrite();
        } else {
          playHeadMove();
        }
      }

      if (next.status === 'halted_accepted' && prev.status !== 'halted_accepted') {
        playAccept();
      } else if (
        (next.status === 'halted_rejected' && prev.status !== 'halted_rejected') ||
        (next.status === 'paused_step_limit' && prev.status !== 'paused_step_limit')
      ) {
        playRejectOrLimit();
      }
    },
    [],
  );

  const stepForward = useCallback(() => {
    const prev = sessionRef.current;
    if (!prev) {
      return;
    }
    const next = stepTMForward(prev);
    sessionRef.current = next;
    setSession(next);

    if (next !== prev) {
      emitForwardFeedback(prev, next);
    }
    if (
      next.status === 'halted_accepted' ||
      next.status === 'halted_rejected' ||
      next.status === 'paused_step_limit'
    ) {
      setIsPlaying(false);
    }
  }, [emitForwardFeedback]);

  const stepBackward = useCallback(() => {
    setIsPlaying(false);
    const prev = sessionRef.current;
    if (!prev) {
      return;
    }
    const next = stepTMBackward(prev);
    sessionRef.current = next;
    setSession(next);

    if (next !== prev) {
      const prevSnap = getCurrentSnapshot(prev);
      const nextSnap = getCurrentSnapshot(next);
      if (nextSnap.stateId !== prevSnap.stateId) {
        setStateChangeCount((count) => count + 1);
      }
      setLastWritePulse(null);
      playStepBack();
    }
  }, []);

  const reset = useCallback(
    (nextInput?: string) => {
      const targetInput = nextInput !== undefined ? nextInput : tapeInput;
      const fresh = compiled ? createTMSession(compiled, targetInput) : null;
      sessionRef.current = fresh;
      setIsPlaying(false);
      setLastWritePulse(null);
      setTapeInput(targetInput);
      setSession(fresh);
    },
    [compiled, tapeInput],
  );

  const togglePlay = useCallback(() => {
    const prev = sessionRef.current;
    if (!prev) {
      return;
    }
    if (
      prev.status === 'halted_accepted' ||
      prev.status === 'halted_rejected' ||
      prev.status === 'paused_step_limit'
    ) {
      // Si ya terminó, Play reinicia desde 0 y arranca automáticamente.
      const fresh = compiled ? createTMSession(compiled, tapeInput) : null;
      if (fresh) {
        sessionRef.current = fresh;
        setSession(fresh);
        setLastWritePulse(null);
        setIsPlaying(true);
      }
      return;
    }
    setIsPlaying((playing) => !playing);
  }, [compiled, tapeInput]);

  const extendLimit = useCallback(() => {
    const prev = sessionRef.current;
    if (!prev) {
      return;
    }
    const next = extendTMStepLimit(prev);
    sessionRef.current = next;
    setSession(next);
  }, []);

  // Bucle automático cuando Play está activo.
  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const timer = window.setInterval(() => {
      stepForward();
    }, SPEED_INTERVAL_MS[speed]);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, speed, stepForward]);

  const snapshot = session ? getCurrentSnapshot(session) : null;
  const currentStateName = useMemo(() => {
    if (!compiled || !snapshot) {
      return '—';
    }
    return (
      compiled.Q.find((state) => state.id === snapshot.stateId)?.name ??
      snapshot.stateId
    );
  }, [compiled, snapshot]);

  const formattedOutput = useMemo(() => {
    if (!snapshot) {
      return formatTapeWithBlanks('');
    }
    return formatTapeWithBlanks(extractTrimmedTapeString(snapshot.tape));
  }, [snapshot]);

  return {
    compiled,
    issues,
    session,
    snapshot,
    currentStateName,
    tapeInput,
    formattedOutput,
    isPlaying,
    speed,
    setSpeed,
    stepForward,
    stepBackward,
    togglePlay,
    reset,
    extendLimit,
    lastWritePulse,
    stateChangeCount,
  };
}
