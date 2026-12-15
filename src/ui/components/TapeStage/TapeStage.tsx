import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { getVisibleTapeCells } from '../../../engine/automata/tm/tape';
import { BLANK_SYMBOL } from '../../../engine/core/types';
import type {
  TMSimulationSession,
  TMSnapshot,
} from '../../../engine/automata/tm/types';
import { useMascotMood } from '../../hooks/useMascotMood';
import type { PlaybackSpeed, WritePulse } from '../../hooks/useTMSimulation';
import {
  IconPause,
  IconPlay,
  IconReset,
  IconStepBack,
  IconStepForward,
} from '../Icons';
import { Mascot } from '../Mascot/Mascot';
import styles from './TapeStage.module.css';

const SPEED_OPTIONS: PlaybackSpeed[] = [0.5, 1, 2, 4];

interface TapeStageProps {
  session: TMSimulationSession | null;
  snapshot: TMSnapshot | null;
  currentStateName: string;
  tapeInput: string;
  formattedOutput: string;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  lastWritePulse: WritePulse | null;
  cabiSpeaks: boolean;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onTogglePlay: () => void;
  onReset: (nextInput?: string) => void;
  onExtendLimit: () => void;
}

export function TapeStage({
  session,
  snapshot,
  currentStateName,
  tapeInput,
  formattedOutput,
  isPlaying,
  speed,
  lastWritePulse,
  cabiSpeaks,
  onSpeedChange,
  onStepForward,
  onStepBackward,
  onTogglePlay,
  onReset,
  onExtendLimit,
}: TapeStageProps) {
  const { mood, bubbleText } = useMascotMood({
    session,
    snapshot,
    currentStateName,
    isPlaying,
    speed,
    lastWritePulse,
    cabiSpeaks,
  });
  const [draftInput, setDraftInput] = useState(tapeInput);
  const tapeScrollRef = useRef<HTMLDivElement | null>(null);
  const headCellRef = useRef<HTMLDivElement | null>(null);
  const inputId = useId();

  useEffect(() => {
    setDraftInput(tapeInput);
  }, [tapeInput]);

  const cells = useMemo(() => {
    if (!snapshot) {
      return [];
    }
    return getVisibleTapeCells(snapshot.tape, snapshot.headIndex, 3);
  }, [snapshot]);

  // Centra suavemente el cabezal dentro de la pista de casilleros.
  useEffect(() => {
    const container = tapeScrollRef.current;
    const headEl = headCellRef.current;
    if (!container || !headEl) {
      return;
    }

    const targetLeft =
      headEl.offsetLeft - container.clientWidth / 2 + headEl.offsetWidth / 2;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }, [snapshot?.headIndex, cells.length]);

  const handleLoadSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onReset(draftInput.trim());
  };

  const status = session?.status ?? 'ready';
  const step = snapshot?.step ?? 0;
  const stepLimit = session?.stepLimit ?? 500;
  const isHalted =
    status === 'halted_accepted' || status === 'halted_rejected';
  const canStepForward =
    Boolean(session) && !isHalted && status !== 'paused_step_limit';
  const canStepBackward = Boolean(session) && (session?.cursor ?? 0) > 0;
  const appliedRule = snapshot?.lastAppliedTransition?.label ?? '—';

  let waveOrder = 0;

  return (
    <section className={styles.stage} aria-label="Cinta de la Máquina de Turing">
      <p className={styles.statusLine} aria-live="polite">
        estado {currentStateName} · paso {step}/{stepLimit} · regla{' '}
        {appliedRule}
      </p>

      {cabiSpeaks && (
        <div className={styles.bubbleBar} aria-hidden="true">
          {bubbleText && (
            <span className={styles.cabiBubble}>{bubbleText}</span>
          )}
        </div>
      )}

      <div className={styles.tapeWindow}>
        <div
          key={
            status === 'halted_rejected'
              ? `shake-${step}`
              : 'tape-track'
          }
          ref={tapeScrollRef}
          className={`${styles.tapeScroll} ${
            status === 'halted_rejected' ? styles.tapeShake : ''
          }`}
          role="region"
          aria-label="Cinta"
          tabIndex={0}
        >
          {cells.map((cell) => {
            const isBlank = cell.symbol === BLANK_SYMBOL;
            const isWrittenNow =
              lastWritePulse !== null &&
              lastWritePulse.cellIndex === cell.index &&
              lastWritePulse.step === step;
            const shouldWave = status === 'halted_accepted' && !isBlank;
            const delayMs = shouldWave ? waveOrder++ * 42 : 0;

            return (
              <div
                key={cell.index}
                ref={cell.isHead ? headCellRef : undefined}
                className={styles.tileWrap}
              >
                <div className={styles.tileAnchor}>
                  {cell.isHead && (
                    <div
                      key={`head-${step}-${cell.index}`}
                      className={styles.headSlot}
                    >
                      <Mascot mood={mood} stateName={currentStateName} />
                    </div>
                  )}
                  <div
                    key={
                      isWrittenNow
                        ? `${cell.index}-flip-${step}`
                        : shouldWave
                          ? `${cell.index}-wave-${step}`
                          : `${cell.index}`
                    }
                    style={
                      shouldWave
                        ? { animationDelay: `${delayMs}ms` }
                        : undefined
                    }
                    className={`${styles.tile} ${
                      isBlank ? styles.tileBlank : ''
                    } ${cell.isHead ? styles.tileHead : ''} ${
                      isWrittenNow ? styles.tileFlip : ''
                    } ${shouldWave ? styles.tileWave : ''}`}
                    aria-label={`Celda ${cell.index}: ${
                      isBlank ? 'blanco ƀ' : cell.symbol
                    }${cell.isHead ? ' (cabezal acá)' : ''}`}
                  >
                    {cell.symbol}
                  </div>
                </div>
                <span className={styles.tileIndex} aria-hidden="true">
                  {cell.index}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div role="status" aria-live="polite">
        {status === 'halted_accepted' && (
          <div
            className={`${styles.feedbackBanner} ${styles.feedbackAccepted}`}
          >
            <span>
              Acepta en{' '}
              <span className={styles.feedbackMono}>{currentStateName}</span> (
              {step} {step === 1 ? 'paso' : 'pasos'}) →{' '}
              <span className={styles.feedbackMono}>{formattedOutput}</span>
            </span>
          </div>
        )}

        {status === 'halted_rejected' && (
          <div
            className={`${styles.feedbackBanner} ${styles.feedbackRejected}`}
          >
            <span>
              {snapshot?.missingPair
                ? `Se trabó: no hay regla para (${snapshot.missingPair.stateName}, ${snapshot.missingPair.readSymbol}).`
                : `Se trabó en ${currentStateName}, que no es estado final.`}
            </span>
          </div>
        )}

        {status === 'paused_step_limit' && (
          <div className={`${styles.feedbackBanner} ${styles.feedbackLimit}`}>
            <span>Llegó a {stepLimit} pasos. ¿Seguimos probando?</span>
            <button
              type="button"
              className={styles.extendBtn}
              onClick={onExtendLimit}
            >
              Seguir 500 pasos más
            </button>
          </div>
        )}
      </div>

      <div
        className={styles.transportDock}
        role="group"
        aria-label="Controles de simulación"
      >
        <button
          type="button"
          className={styles.transportBtn}
          onClick={() => onReset()}
          title="Reiniciar (R)"
        >
          <IconReset />
          <span>Reiniciar</span>
        </button>

        <button
          type="button"
          className={styles.transportBtn}
          disabled={!canStepBackward}
          onClick={onStepBackward}
          title="Anterior (←)"
        >
          <IconStepBack />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          className={`${styles.transportBtn} ${styles.playBtn}`}
          disabled={!session}
          onClick={onTogglePlay}
          title="Play o pausar (Espacio)"
        >
          {isPlaying ? <IconPause /> : <IconPlay />}
          <span>{isPlaying ? 'Pausar' : 'Play'}</span>
        </button>

        <button
          type="button"
          className={styles.transportBtn}
          disabled={!canStepForward}
          onClick={onStepForward}
          title="Siguiente (→)"
        >
          <IconStepForward />
          <span>Siguiente</span>
        </button>
      </div>

      <div className={styles.secondaryRow}>
        <div className={styles.speedWrap}>
          <span className={styles.fieldLabel} id="speed-group-label">
            Velocidad
          </span>
          <div
            className={styles.segmented}
            role="group"
            aria-labelledby="speed-group-label"
          >
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                className={styles.segmentBtn}
                aria-pressed={speed === opt}
                onClick={() => onSpeedChange(opt)}
              >
                {opt}x
              </button>
            ))}
          </div>
        </div>

        <form className={styles.inputForm} onSubmit={handleLoadSubmit}>
          <div className={styles.inputFieldWrap}>
            <label htmlFor={inputId} className={styles.fieldLabel}>
              Entrada en la cinta
            </label>
            <input
              id={inputId}
              type="text"
              className={styles.tapeInput}
              value={draftInput}
              onChange={(event) => setDraftInput(event.target.value)}
              placeholder="Ej.: CFHBAAGDE"
              spellCheck={false}
              autoComplete="off"
            />
          </div>

          <button type="submit" className={styles.loadBtn}>
            Cargar
          </button>
        </form>
      </div>
    </section>
  );
}
