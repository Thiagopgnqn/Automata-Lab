import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { FormEvent } from 'react';
import { getVisibleTapeCells } from '../../../engine/automata/tm/tape';
import { BLANK_SYMBOL } from '../../../engine/core/types';
import type { ValidationIssue } from '../../../engine/core/types';
import type {
  TMSimulationSession,
  TMSnapshot,
} from '../../../engine/automata/tm/types';
import { useMascotMood } from '../../hooks/useMascotMood';
import type { EvaluationFeedback } from '../../hooks/useMascotMood';
import type { PlaybackSpeed, WritePulse } from '../../hooks/useTMSimulation';
import type { StateColorScheme } from '../../stateColors';
import {
  IconPause,
  IconPlay,
  IconReset,
  IconStepBack,
  IconStepForward,
} from '../Icons';
import { Mascot } from '../Mascot/Mascot';
import { MonoText } from '../MonoText';
import styles from './TapeStage.module.css';

const SPEED_OPTIONS: PlaybackSpeed[] = [0.5, 1, 2, 4];

interface BubblePosition {
  left: number;
  bottom: number;
  tailLeft: number;
  requiredTopPadding: number;
}

interface TapeStageProps {
  session: TMSimulationSession | null;
  snapshot: TMSnapshot | null;
  currentStateName: string;
  currentStateColor?: StateColorScheme;
  stateNames: string[];
  isCompiled: boolean;
  compileIssues: ValidationIssue[];
  evaluationFeedback: EvaluationFeedback | null;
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
  currentStateColor,
  stateNames,
  isCompiled,
  compileIssues,
  evaluationFeedback,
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
    isCompiled,
    compileIssues,
    evaluationFeedback,
  });

  const [draftInput, setDraftInput] = useState(tapeInput);
  const [bubblePos, setBubblePos] = useState<BubblePosition | null>(null);

  const tapeWindowRef = useRef<HTMLDivElement | null>(null);
  const tapeScrollRef = useRef<HTMLDivElement | null>(null);
  const headCellRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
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

  const updateBubblePosition = useCallback(() => {
    const winEl = tapeWindowRef.current;
    const headEl = headCellRef.current;
    const bubbleEl = bubbleRef.current;
    if (!winEl || !headEl || !bubbleEl) {
      setBubblePos(null);
      return;
    }

    const winRect = winEl.getBoundingClientRect();
    const headRect = headEl.getBoundingClientRect();
    const bubbleWidth = bubbleEl.offsetWidth;
    const bubbleHeight = bubbleEl.offsetHeight;

    const cabiCenterX = headRect.left - winRect.left + headRect.width / 2;
    const minLeft = 4;
    const maxLeft = Math.max(minLeft, winRect.width - bubbleWidth - 4);
    const desiredLeft = cabiCenterX - bubbleWidth / 2;
    const clampedLeft = Math.min(maxLeft, Math.max(minLeft, desiredLeft));

    const rawTailLeft = cabiCenterX - clampedLeft;
    const tailLeft = Math.min(
      Math.max(14, rawTailLeft),
      Math.max(14, bubbleWidth - 14),
    );

    const headSlotEl = headEl.querySelector<HTMLElement>('[data-cabi-slot]');
    const cabiHeight = headSlotEl ? headSlotEl.offsetHeight : 82;
    const cabiTopRel = headSlotEl
      ? headSlotEl.getBoundingClientRect().top - winRect.top
      : headRect.top - winRect.top - 80;
    const bottomFromWin = Math.max(92, winRect.height - cabiTopRel + 10);
    const requiredTopPadding = Math.ceil(cabiHeight + bubbleHeight + 26);

    setBubblePos({
      left: Math.round(clampedLeft),
      bottom: Math.round(bottomFromWin),
      tailLeft: Math.round(tailLeft),
      requiredTopPadding,
    });
  }, []);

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

    const rafId = window.requestAnimationFrame(updateBubblePosition);
    const timerId = window.setTimeout(updateBubblePosition, 220);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [snapshot?.headIndex, cells.length, updateBubblePosition]);

  useLayoutEffect(() => {
    if (!bubbleText) {
      setBubblePos(null);
      return;
    }
    updateBubblePosition();
  }, [bubbleText, snapshot?.headIndex, currentStateName, updateBubblePosition]);

  useEffect(() => {
    const scrollEl = tapeScrollRef.current;
    if (!scrollEl) {
      return;
    }
    const handleUpdate = () => updateBubblePosition();
    scrollEl.addEventListener('scroll', handleUpdate, { passive: true });
    window.addEventListener('resize', handleUpdate);
    return () => {
      scrollEl.removeEventListener('scroll', handleUpdate);
      window.removeEventListener('resize', handleUpdate);
    };
  }, [updateBubblePosition]);

  const handleLoadSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onReset(draftInput.trim());
  };

  const status = session?.status ?? 'ready';
  const step = snapshot?.step ?? 0;
  const stepLimit = session?.stepLimit ?? 500;
  const isHalted =
    status === 'halted_accepted' || status === 'halted_rejected';
  const canPlay = isCompiled && Boolean(session);
  const canStepForward =
    isCompiled &&
    Boolean(session) &&
    !isHalted &&
    status !== 'paused_step_limit';
  const canStepBackward =
    isCompiled && Boolean(session) && (session?.cursor ?? 0) > 0;
  const appliedRule = snapshot?.lastAppliedTransition?.label ?? '—';

  // Si hay error de compilación igual mostramos un casillero con Cabi sobre la cinta para explicarlo.
  const displayCells = useMemo(() => {
    if (cells.length > 0) {
      return cells;
    }
    return [
      { index: 0, symbol: BLANK_SYMBOL, isHead: true },
      { index: 1, symbol: BLANK_SYMBOL, isHead: false },
      { index: 2, symbol: BLANK_SYMBOL, isHead: false },
    ];
  }, [cells]);

  let waveOrder = 0;

  return (
    <section className={styles.stage} aria-label="Cinta de la Máquina de Turing">
      <p className={styles.statusLine} aria-live="polite">
        {isCompiled
          ? `estado ${currentStateName} · paso ${step}/${stepLimit} · regla ${appliedRule}`
          : 'programa con errores · revisá los bloques de abajo para ejecutar'}
      </p>

      <div ref={tapeWindowRef} className={styles.tapeWindow}>
        {cabiSpeaks && bubbleText && (
          <div
            ref={bubbleRef}
            className={`${styles.cabiBubble} ${
              !isCompiled || status === 'halted_rejected'
                ? styles.cabiBubbleError
                : ''
            }`}
            style={{
              left: bubblePos ? `${bubblePos.left}px` : '8px',
              bottom: bubblePos ? `${bubblePos.bottom}px` : 'calc(100% - 54px)',
              visibility: bubblePos ? 'visible' : 'hidden',
            }}
            aria-hidden="true"
          >
            <MonoText text={bubbleText} extraNames={stateNames} />
            <span
              className={styles.cabiTail}
              style={{
                left: bubblePos ? `${bubblePos.tailLeft}px` : '24px',
              }}
            />
          </div>
        )}

        <div
          key={
            status === 'halted_rejected'
              ? `shake-${step}`
              : 'tape-track'
          }
          ref={tapeScrollRef}
          className={`${styles.tapeScroll} ${
            cabiSpeaks && bubbleText ? styles.tapeScrollWithBubble : ''
          } ${status === 'halted_rejected' ? styles.tapeShake : ''}`}
          style={
            cabiSpeaks && bubbleText && bubblePos
              ? { paddingTop: `${bubblePos.requiredTopPadding}px` }
              : undefined
          }
          role="region"
          aria-label="Cinta"
          tabIndex={0}
        >
          {displayCells.map((cell) => {
            const isBlank = cell.symbol === BLANK_SYMBOL;
            const isWrittenNow =
              lastWritePulse !== null &&
              lastWritePulse.cellIndex === cell.index &&
              lastWritePulse.step === step;
            const shouldWave =
              isCompiled && status === 'halted_accepted' && !isBlank;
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
                      data-cabi-slot
                    >
                      <Mascot
                        mood={mood}
                        stateName={currentStateName}
                        stateColor={currentStateColor}
                      />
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
        {isCompiled && status === 'halted_accepted' && (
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

        {isCompiled && status === 'halted_rejected' && (
          <div
            className={`${styles.feedbackBanner} ${styles.feedbackRejected}`}
          >
            <MonoText
              text={
                snapshot?.missingPair
                  ? `Se trabó: no hay regla para (${snapshot.missingPair.stateName}, ${snapshot.missingPair.readSymbol}).`
                  : `Se trabó en ${currentStateName}, que no es estado final.`
              }
              extraNames={stateNames}
            />
          </div>
        )}

        {isCompiled && status === 'paused_step_limit' && (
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
          disabled={!isCompiled}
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
          disabled={!canPlay}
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
