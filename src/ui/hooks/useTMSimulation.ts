import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  playAccept,
  playCellWrite,
  playHeadMove,
  playRejectOrLimit,
  playStepBack,
} from '../../audio/soundEngine';
import {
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
  TMSimulationSession,
  TMSnapshot,
} from '../../engine/automata/tm/types';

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
}

/** Conecta la interfaz con una MT compilada del editor y el audio sintetizado. */
export function useTMSimulation(
  compiled: CompiledTM | null,
  initialInput: string,
): UseTMSimulationResult {
  const [tapeInput, setTapeInput] = useState<string>(initialInput);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [lastWritePulse, setLastWritePulse] = useState<WritePulse | null>(null);

  const [session, setSession] = useState<TMSimulationSession | null>(() =>
    compiled ? createTMSession(compiled, initialInput) : null,
  );
  const sessionRef = useRef<TMSimulationSession | null>(session);
  sessionRef.current = session;

  // Reinicia sesión cuando cambia el programa compilado (o pasa a null si hay error de compilación).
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
  };
}
