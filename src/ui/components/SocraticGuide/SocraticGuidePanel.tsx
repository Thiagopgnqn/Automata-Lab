import type { TMExerciseSuiteResult } from '../../../engine/automata/tm/types';
import type { SocraticGuide } from '../../../guides/types';
import type { UseSocraticGuideResult } from '../../hooks/useSocraticGuide';
import {
  IconCheck,
  IconClose,
  IconPlay,
  IconStepBack,
  IconStepForward,
  IconUndo,
} from '../Icons';
import { MonoText } from '../MonoText';
import styles from './SocraticGuidePanel.module.css';

interface SocraticGuidePanelProps {
  guide: SocraticGuide;
  guideState: UseSocraticGuideResult;
  exerciseStatement: string;
  stateNames: string[];
  isCompiled: boolean;
  suiteResult: TMExerciseSuiteResult | null;
  onClose: () => void;
  onLoadTapeInput: (input: string) => void;
  onRunSuite: () => void;
}

function CabiGuideAvatar({
  mood,
}: {
  mood: 'asking' | 'retry' | 'correct' | 'final';
}) {
  return (
    <svg
      className={styles.cabiSvg}
      viewBox="0 0 80 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="28" y="2" width="24" height="7" rx="2" fill="#D95D39" />
      <rect x="10" y="9" width="60" height="50" rx="6" fill="#1F1E1C" />
      <rect x="64" y="20" width="6" height="18" rx="2" fill="#D95D39" />
      {mood === 'correct' || mood === 'final' ? (
        <g>
          <path
            d="M21 31 Q28 22 35 31"
            stroke="#F6F1E7"
            strokeWidth="4.5"
            strokeLinecap="square"
          />
          <path
            d="M45 31 Q52 22 59 31"
            stroke="#F6F1E7"
            strokeWidth="4.5"
            strokeLinecap="square"
          />
          <path
            d="M31 44 Q40 52 49 44"
            stroke="#D95D39"
            strokeWidth="4"
            strokeLinecap="square"
          />
        </g>
      ) : (
        <g>
          <rect x="20" y="20" width="16" height="17" rx="3.5" fill="#F6F1E7" />
          <rect x="44" y="20" width="16" height="17" rx="3.5" fill="#F6F1E7" />
          <rect
            x={mood === 'retry' ? 23 : 26}
            y={mood === 'retry' ? 25 : 26.5}
            width="7"
            height="7"
            rx="1.5"
            fill="#1F1E1C"
          />
          <rect
            x={mood === 'retry' ? 47 : 50}
            y={mood === 'retry' ? 25 : 26.5}
            width="7"
            height="7"
            rx="1.5"
            fill="#1F1E1C"
          />
          <rect
            x="33"
            y="45"
            width={mood === 'retry' ? 10 : 13}
            height="3.5"
            rx="1"
            fill={mood === 'retry' ? '#D95D39' : '#F6F1E7'}
          />
        </g>
      )}
      <polygon points="31,59 49,59 40,71" fill="#D95D39" />
    </svg>
  );
}

/**
 * Panel socrático reutilizable "Cabi te pregunta":
 * muestra una pregunta por vez con opciones mezcladas, respuestas de Cabi,
 * pistas bajo demanda, indicador de caminos e inventario de piezas desbloqueadas.
 */
export function SocraticGuidePanel({
  guide,
  guideState,
  exerciseStatement,
  stateNames,
  isCompiled,
  suiteResult,
  onClose,
  onLoadTapeInput,
  onRunSuite,
}: SocraticGuidePanelProps) {
  const {
    currentStep,
    currentStepIndex,
    totalSteps,
    isFinalScreen,
    orderedOptions,
    selectedOption,
    triedWrongOptionIds,
    isCurrentStepCompleted,
    revealedHints,
    hasMoreHints,
    unlockedPieces,
    totalPieceCount,
    branchProgress,
    canGoPrev,
    canUndoReset,
    selectOption,
    revealNextHint,
    goNext,
    goPrev,
    resetGuide,
    undoResetGuide,
  } = guideState;

  const cabiMood = isFinalScreen
    ? 'final'
    : selectedOption
      ? selectedOption.isCorrect
        ? 'correct'
        : 'retry'
      : 'asking';

  const showBranches =
    guide.branches.length > 0 &&
    (isFinalScreen ||
      currentStep?.id === 'P5' ||
      Boolean(currentStep?.branchId));

  const nextButtonLabel =
    currentStep?.nextStepId === 'final' ? 'Ir al cierre' : 'Siguiente';

  return (
    <aside
      className={styles.panel}
      aria-label={`Guía socrática ${guide.title}`}
    >
      <div className={styles.topBar}>
        <div className={styles.brandRow}>
          <CabiGuideAvatar mood={cabiMood} />
          <div className={styles.titleBlock}>
            <h2 className={styles.title}>Cabi te pregunta</h2>
            <p className={styles.progressText}>
              {isFinalScreen
                ? `Cierre · ${totalSteps} pasos completos`
                : `Paso ${currentStepIndex + 1} de ${totalSteps} (${currentStep?.id ?? ''})`}
            </p>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.resetBtn}
            onClick={resetGuide}
            title="Reiniciar recorrido de preguntas"
          >
            Reiniciar
          </button>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Salir de Cabi te pregunta"
            onClick={onClose}
            title="Salir (se guarda tu progreso)"
          >
            <IconClose width={16} height={16} />
          </button>
        </div>
      </div>

      {canUndoReset && (
        <div className={styles.undoBar} role="status" aria-live="polite">
          <span>Reiniciaste la guía.</span>
          <button
            type="button"
            className={styles.undoBtn}
            onClick={undoResetGuide}
          >
            <IconUndo width={14} height={14} />
            <span>Deshacer</span>
          </button>
        </div>
      )}

      {!isFinalScreen && currentStepIndex === 0 && (
        <div className={styles.introBox}>
          <p className={styles.introStatement}>
            <MonoText text={exerciseStatement} extraNames={stateNames} />
          </p>
          <p className={styles.introNote}>
            <MonoText text={guide.introNote} extraNames={stateNames} />
          </p>
        </div>
      )}

      {showBranches && (
        <div
          className={styles.branchesBox}
          aria-label="Avance de caminos"
        >
          {branchProgress.map((branch) => (
            <div
              key={branch.id}
              className={`${styles.branchItem} ${
                branch.status === 'active'
                  ? styles.branchActive
                  : branch.status === 'done'
                    ? styles.branchDone
                    : styles.branchPending
              }`}
            >
              <span className={styles.branchLabel}>
                <MonoText text={branch.shortLabel} extraNames={stateNames} />
              </span>
              <span className={styles.branchState}>
                {branch.status === 'done'
                  ? 'Listo'
                  : branch.status === 'active'
                    ? 'En curso'
                    : 'Falta'}
              </span>
            </div>
          ))}
        </div>
      )}

      {currentStep && (
        <div className={styles.stepBody}>
          <h3 className={styles.question}>
            <span className={styles.stepCode}>{currentStep.id}.</span>{' '}
            <MonoText text={currentStep.question} extraNames={stateNames} />
          </h3>

          <div
            className={styles.optionsList}
            role="group"
            aria-label={`Opciones de respuesta para ${currentStep.id}`}
          >
            {orderedOptions.map((option) => {
              const isSelected = selectedOption?.id === option.id;
              const wasWrongTried = triedWrongOptionIds.includes(option.id);
              const showAsCorrect =
                option.isCorrect && (isSelected || isCurrentStepCompleted);

              return (
                <button
                  key={option.id}
                  type="button"
                  className={`${styles.optionBtn} ${
                    showAsCorrect
                      ? styles.optionCorrect
                      : isSelected || wasWrongTried
                        ? styles.optionWrong
                        : ''
                  }`}
                  aria-pressed={isSelected}
                  onClick={() => selectOption(option.id)}
                >
                  <span className={styles.optionText}>
                    <MonoText text={option.label} extraNames={stateNames} />
                  </span>
                </button>
              );
            })}
          </div>

          {selectedOption && (
            <div
              className={`${styles.cabiReply} ${
                selectedOption.isCorrect
                  ? styles.cabiReplyCorrect
                  : styles.cabiReplyRetry
              }`}
              role="status"
              aria-live="polite"
            >
              <strong className={styles.cabiReplyName}>Cabi:</strong>{' '}
              <MonoText
                text={selectedOption.cabiReply}
                extraNames={stateNames}
              />
            </div>
          )}

          {isCurrentStepCompleted && currentStep.branchIntroNote && (
            <p className={styles.branchIntroNote}>
              <MonoText
                text={currentStep.branchIntroNote}
                extraNames={stateNames}
              />
            </p>
          )}

          {isCurrentStepCompleted && currentStep.piece && (
            <div className={styles.unlockedBanner}>
              <div className={styles.unlockedTitleRow}>
                <IconCheck width={16} height={16} />
                <span>Pieza desbloqueada ({currentStep.id})</span>
              </div>
              <p className={styles.unlockedText}>
                <MonoText text={currentStep.piece} extraNames={stateNames} />
              </p>
              <p className={styles.buildPrompt}>
                Armala vos en los bloques o en el grafo.
              </p>
            </div>
          )}

          {currentStep.tryCase && isCurrentStepCompleted && (
            <div className={styles.tryCaseBox}>
              <span>
                Probá con:{' '}
                <strong className={styles.tryCaseMono}>
                  {currentStep.tryCase.label}
                </strong>
              </span>
              <button
                type="button"
                className={styles.tryCaseBtn}
                onClick={() => onLoadTapeInput(currentStep.tryCase!.input)}
              >
                Cargar en la cinta
              </button>
            </div>
          )}

          <div className={styles.hintsArea}>
            {revealedHints.length > 0 && (
              <ul className={styles.hintsList} aria-label="Pistas reveladas">
                {revealedHints.map((hint, idx) => (
                  <li key={`${currentStep.id}-hint-${idx}`} className={styles.hintItem}>
                    <strong>Pista {idx + 1}:</strong>{' '}
                    <MonoText text={hint} extraNames={stateNames} />
                  </li>
                ))}
              </ul>
            )}

            {hasMoreHints && (
              <button
                type="button"
                className={styles.hintBtn}
                onClick={revealNextHint}
              >
                {revealedHints.length === 0
                  ? 'Pedir pista'
                  : 'Pedir otra pista'}
              </button>
            )}
          </div>

          <div className={styles.navRow}>
            <button
              type="button"
              className={styles.navBtn}
              disabled={!canGoPrev}
              onClick={goPrev}
            >
              <IconStepBack width={15} height={15} />
              <span>Anterior</span>
            </button>

            <button
              type="button"
              className={styles.nextBtn}
              disabled={!isCurrentStepCompleted}
              onClick={goNext}
            >
              <span>{nextButtonLabel}</span>
              <IconStepForward width={15} height={15} />
            </button>
          </div>
        </div>
      )}

      {isFinalScreen && (
        <div className={styles.stepBody}>
          <h3 className={styles.question}>{guide.finalScreen.title}</h3>
          <div className={styles.cabiReply}>
            <strong className={styles.cabiReplyName}>Cabi:</strong>{' '}
            <MonoText
              text={guide.finalScreen.cabiPrompt}
              extraNames={stateNames}
            />
          </div>

          <button
            type="button"
            className={styles.suiteBtn}
            disabled={!isCompiled}
            onClick={onRunSuite}
          >
            <IconPlay width={16} height={16} />
            <span>{guide.finalScreen.actionLabel}</span>
          </button>

          {!isCompiled && (
            <p className={styles.blockedHint}>
              Corregí primero los errores de los bloques para probar todos los casos.
            </p>
          )}

          {suiteResult && !suiteResult.allPassed && (
            <p className={styles.retrySuiteNote} role="status">
              Pasaron {suiteResult.passedCount} de {suiteResult.totalCount} casos. Revisá `"Qué pasó"` en el panel para ajustar tu máquina.
            </p>
          )}

          {suiteResult?.allPassed && (
            <div className={styles.reflectionBox} role="region" aria-label={guide.finalScreen.reflectionTitle}>
              <h4 className={styles.reflectionTitle}>
                {guide.finalScreen.reflectionTitle}
              </h4>
              <ol className={styles.reflectionList}>
                {guide.finalScreen.reflectionQuestions.map((q, idx) => (
                  <li key={idx}>
                    <MonoText text={q} extraNames={stateNames} />
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className={styles.navRow}>
            <button
              type="button"
              className={styles.navBtn}
              disabled={!canGoPrev}
              onClick={goPrev}
            >
              <IconStepBack width={15} height={15} />
              <span>Anterior</span>
            </button>
          </div>
        </div>
      )}

      <section
        className={styles.piecesSection}
        aria-label="Piezas desbloqueadas"
      >
        <div className={styles.piecesHeader}>
          <h4 className={styles.piecesTitle}>Piezas desbloqueadas</h4>
          <span className={styles.piecesCount}>
            {unlockedPieces.length}/{totalPieceCount}
          </span>
        </div>

        {unlockedPieces.length === 0 ? (
          <p className={styles.piecesEmpty}>
            Todavía no desbloqueaste piezas. Respondé las preguntas para juntar los bloques que tenés que armar.
          </p>
        ) : (
          <ul className={styles.piecesList}>
            {unlockedPieces.map((item) => (
              <li key={item.stepId} className={styles.pieceItem}>
                <span className={styles.pieceStepId}>{item.stepId}</span>
                <span className={styles.pieceText}>
                  <MonoText text={item.piece} extraNames={stateNames} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
