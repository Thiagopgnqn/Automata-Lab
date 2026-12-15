import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { getVisibleTapeCells } from '../../../engine/automata/tm/tape';
import { BLANK_SYMBOL } from '../../../engine/core/types';
import type {
  TMSimulationSession,
  TMSnapshot,
} from '../../../engine/automata/tm/types';
import type { PlaybackSpeed, WritePulse } from '../../hooks/useTMSimulation';
import styles from './TapeStage.module.css';

interface TapeStageProps {
  session: TMSimulationSession | null;
  snapshot: TMSnapshot | null;
  currentStateName: string;
  tapeInput: string;
  formattedOutput: string;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  lastWritePulse: WritePulse | null;
  stateChangeCount: number;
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
  stateChangeCount,
  onSpeedChange,
  onStepForward,
  onStepBackward,
  onTogglePlay,
  onReset,
  onExtendLimit,
}: TapeStageProps) {
  const [draftInput, setDraftInput] = useState(tapeInput);
  const tapeScrollRef = useRef<HTMLDivElement | null>(null);
  const headCellRef = useRef<HTMLDivElement | null>(null);
  const speedId = useId();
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

  // Centra suavemente el cabezal dentro del contenedor horizontal de la cinta.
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

  return (
    <section className={styles.stage} aria-label="Simulación en la cinta">
      <div className={styles.topMeta}>
        <div className={styles.stateGroup}>
          <span className={styles.metaLabel}>Estado actual</span>
          <span
            key={`${currentStateName}-${stateChangeCount}`}
            className={`${styles.stateBadge} ${
              stateChangeCount > 0 ? styles.stateBadgePop : ''
            }`}
          >
            {currentStateName}
          </span>
        </div>

        <div className={styles.stepCounter}>
          <span className={styles.stepValue}>
            Paso {step} / máx {stepLimit}
          </span>
          {snapshot?.lastAppliedTransition && (
            <span
              className={styles.transitionPill}
              title="Última transición aplicada (leído; escrito, movimiento)"
            >
              Regla: {snapshot.lastAppliedTransition.label}
            </span>
          )}
        </div>
      </div>

      <div className={styles.tapeWindow}>
        <div
          ref={tapeScrollRef}
          className={styles.tapeScroll}
          role="region"
          aria-label="Cinta de la Máquina de Turing"
          tabIndex={0}
        >
          {cells.map((cell) => {
            const isBlank = cell.symbol === BLANK_SYMBOL;
            const isWrittenNow =
              lastWritePulse !== null &&
              lastWritePulse.cellIndex === cell.index &&
              lastWritePulse.step === step;

            return (
              <div
                key={cell.index}
                ref={cell.isHead ? headCellRef : undefined}
                className={styles.cellWrap}
              >
                {cell.isHead && (
                  <span className={styles.headPointer} aria-hidden="true">
                    CABEZAL
                  </span>
                )}
                <div
                  key={
                    isWrittenNow
                      ? `${cell.index}-w-${step}`
                      : `${cell.index}`
                  }
                  className={`${styles.cell} ${
                    isBlank ? styles.cellBlank : ''
                  } ${cell.isHead ? styles.cellHead : ''} ${
                    isWrittenNow ? styles.cellWritten : ''
                  }`}
                  aria-label={`Celda ${cell.index}: ${
                    isBlank ? 'blanco ƀ' : cell.symbol
                  }${cell.isHead ? ' (cabezal acá)' : ''}`}
                >
                  {cell.symbol}
                </div>
                <span className={styles.cellIndex} aria-hidden="true">
                  {cell.index}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div role="status" aria-live="polite">
        {status === 'halted_accepted' && (
          <div className={`${styles.statusBanner} ${styles.statusAccepted}`}>
            <span>
              <strong>Aceptada</strong> en el estado final{' '}
              <span className={styles.statusMono}>{currentStateName}</span> (
              {step} {step === 1 ? 'paso' : 'pasos'}). Cinta resultante:{' '}
              <span className={styles.statusMono}>{formattedOutput}</span>
            </span>
          </div>
        )}

        {status === 'halted_rejected' && (
          <div className={`${styles.statusBanner} ${styles.statusRejected}`}>
            <span>
              <strong>Rechazada:</strong>{' '}
              {snapshot?.missingPair
                ? `frenó en "${snapshot.missingPair.stateName}" (no es final) leyendo "${snapshot.missingPair.readSymbol}".`
                : `frenó en "${currentStateName}", que no pertenece a F.`}
            </span>
          </div>
        )}

        {status === 'paused_step_limit' && (
          <div className={`${styles.statusBanner} ${styles.statusLimit}`}>
            <span>
              <strong>Pausa preventiva:</strong> llegaste a {stepLimit} pasos.
              ¿Querés verificar si sigue o si entró en bucle?
            </span>
            <button
              type="button"
              className={styles.extendButton}
              onClick={onExtendLimit}
            >
              Seguir 500 pasos más
            </button>
          </div>
        )}
      </div>

      <div className={styles.controlsBar}>
        <div className={styles.transportGroup}>
          <button
            type="button"
            className={styles.ctrlButton}
            onClick={() => onReset()}
            title="Reiniciar simulación (atajo: R)"
          >
            <span aria-hidden="true">⏮</span>
            <span>Reiniciar</span>
          </button>

          <button
            type="button"
            className={styles.ctrlButton}
            disabled={!canStepBackward}
            onClick={onStepBackward}
            title="Paso anterior (atajo: ←)"
          >
            <span aria-hidden="true">⏪</span>
            <span>Anterior</span>
          </button>

          <button
            type="button"
            className={`${styles.ctrlButton} ${styles.playButton}`}
            disabled={!session}
            onClick={onTogglePlay}
            title="Reproducir o pausar (atajo: Espacio)"
          >
            <span aria-hidden="true">{isPlaying ? '⏸' : '▶'}</span>
            <span>{isPlaying ? 'Pausar' : 'Play'}</span>
          </button>

          <button
            type="button"
            className={styles.ctrlButton}
            disabled={!canStepForward}
            onClick={onStepForward}
            title="Paso siguiente (atajo: →)"
          >
            <span>Siguiente</span>
            <span aria-hidden="true">⏩</span>
          </button>
        </div>

        <div className={styles.speedGroup}>
          <label htmlFor={speedId} className={styles.speedLabel}>
            Velocidad
          </label>
          <select
            id={speedId}
            className={styles.speedSelect}
            value={speed}
            onChange={(event) =>
              onSpeedChange(Number(event.target.value) as PlaybackSpeed)
            }
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={4}>4x</option>
          </select>
        </div>
      </div>

      <form className={styles.inputForm} onSubmit={handleLoadSubmit}>
        <div className={styles.inputFieldWrap}>
          <label htmlFor={inputId} className={styles.inputLabel}>
            Cadena de entrada en la cinta (sin necesidad de escribir los ƀ)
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

        <button type="submit" className={styles.loadButton}>
          Cargar
        </button>
      </form>
    </section>
  );
}
