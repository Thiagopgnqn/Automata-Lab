import { useMemo } from 'react';
import type {
  TMSimulationSession,
  TMSnapshot,
} from '../../engine/automata/tm/types';
import type { ValidationIssue } from '../../engine/core/types';
import type { PlaybackSpeed, WritePulse } from './useTMSimulation';

const CABI_SPEAKS_STORAGE_KEY = 'automata-lab:cabi-speaks';

export type MascotMood =
  | 'idle'
  | 'reading'
  | 'moving-left'
  | 'moving-right'
  | 'moving-stay'
  | 'writing'
  | 'accepted'
  | 'rejected'
  | 'limit';

export interface MascotPresentation {
  mood: MascotMood;
  bubbleText: string | null;
}

export interface EvaluationFeedback {
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
}

/** Lee de localStorage si Cabi tiene habilitados los globitos de texto. */
export function getCabiSpeaks(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  try {
    const raw = window.localStorage.getItem(CABI_SPEAKS_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

/** Persiste en localStorage la preferencia "Cabi habla". */
export function setCabiSpeaks(enabled: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(CABI_SPEAKS_STORAGE_KEY, String(enabled));
  } catch {
    // Si localStorage no está disponible, continuamos sin romper la UI.
  }
}

function describeMove(move: 'I' | 'D' | 'P'): string {
  switch (move) {
    case 'I':
      return 'voy a la izquierda';
    case 'D':
      return 'voy a la derecha';
    case 'P':
      return 'me quedo acá';
  }
}

function explainCompileError(issues: ValidationIssue[]): string {
  const errors = issues.filter((issue) => issue.severity === 'error');
  const first = errors[0];
  if (!first) {
    return 'Revisá los bloques para poder arrancar.';
  }
  switch (first.code) {
    case 'missing_initial_state':
      return 'Falta marcar un estado inicial q0 para poder arrancar.';
    case 'multiple_initial_states':
      return 'Hay más de un estado inicial; dejá marcado solo uno.';
    case 'empty_states':
      return 'Agregá al menos un bloque de estado para empezar.';
    case 'non_deterministic_rule':
      return first.message;
    default:
      return first.message;
  }
}

export interface UseMascotMoodParams {
  session: TMSimulationSession | null;
  snapshot: TMSnapshot | null;
  currentStateName: string;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  lastWritePulse: WritePulse | null;
  cabiSpeaks: boolean;
  isCompiled: boolean;
  compileIssues: ValidationIssue[];
  evaluationFeedback: EvaluationFeedback | null;
}

/**
 * Calcula la expresión y el globito de Cabi únicamente a partir del estado
 * actual de la simulación, la compilación y el resultado de evaluar casos.
 */
export function useMascotMood({
  session,
  snapshot,
  currentStateName,
  isPlaying,
  speed,
  lastWritePulse,
  cabiSpeaks,
  isCompiled,
  compileIssues,
  evaluationFeedback,
}: UseMascotMoodParams): MascotPresentation {
  return useMemo(() => {
    if (!isCompiled) {
      return {
        mood: 'rejected',
        bubbleText: cabiSpeaks ? explainCompileError(compileIssues) : null,
      };
    }

    if (evaluationFeedback) {
      if (evaluationFeedback.allPassed) {
        return {
          mood: 'accepted',
          bubbleText: cabiSpeaks
            ? `¡Pasaron los ${evaluationFeedback.totalCount} casos!`
            : null,
        };
      }
      return {
        mood: 'rejected',
        bubbleText: cabiSpeaks
          ? `Pasaron ${evaluationFeedback.passedCount} de ${evaluationFeedback.totalCount}. Mirá "Qué pasó" en los que fallaron.`
          : null,
      };
    }

    const status = session?.status ?? 'ready';
    const step = snapshot?.step ?? 0;
    const applied = snapshot?.lastAppliedTransition ?? null;
    const wroteDifferent =
      applied !== null && applied.writeSymbol !== applied.readSymbol;
    const isFreshWrite =
      (lastWritePulse !== null && lastWritePulse.step === step) ||
      wroteDifferent;

    let mood: MascotMood;
    if (status === 'halted_accepted') {
      mood = 'accepted';
    } else if (status === 'halted_rejected') {
      mood = 'rejected';
    } else if (status === 'paused_step_limit') {
      mood = 'limit';
    } else if (step === 0 && !isPlaying) {
      mood = 'idle';
    } else if (isFreshWrite) {
      mood = 'writing';
    } else if (applied) {
      if (applied.move === 'I') {
        mood = 'moving-left';
      } else if (applied.move === 'D') {
        mood = 'moving-right';
      } else {
        mood = 'moving-stay';
      }
    } else {
      mood = 'reading';
    }

    if (!cabiSpeaks) {
      return { mood, bubbleText: null };
    }

    let bubbleText: string | null = null;
    if (status === 'halted_accepted') {
      bubbleText = '¡Listo, acepté!';
    } else if (status === 'halted_rejected') {
      if (snapshot?.missingPair) {
        bubbleText = `Uy, no sé qué hacer con (${snapshot.missingPair.stateName}, ${snapshot.missingPair.readSymbol})`;
      } else {
        bubbleText = `Frené en ${currentStateName}, que no es final`;
      }
    } else if (status === 'paused_step_limit') {
      bubbleText = '¿Seguimos?';
    } else if (step === 0) {
      bubbleText = '¡Listo! Dale Play o avanzá paso a paso.';
    } else if (applied && (speed === 0.5 || speed === 1)) {
      const dir = describeMove(applied.move);
      bubbleText = wroteDifferent
        ? `Leí ${applied.readSymbol}, escribo ${applied.writeSymbol} y ${dir}`
        : `Leí ${applied.readSymbol} y ${dir}`;
    }

    return { mood, bubbleText };
  }, [
    cabiSpeaks,
    compileIssues,
    currentStateName,
    evaluationFeedback,
    isCompiled,
    isPlaying,
    lastWritePulse,
    session?.status,
    snapshot,
    speed,
  ]);
}
