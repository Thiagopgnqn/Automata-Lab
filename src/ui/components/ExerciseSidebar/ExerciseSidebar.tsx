import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { formatTapeWithBlanks } from '../../../engine/automata/tm/tape';
import type {
  TMExerciseSuiteResult,
  TMTestCaseResult,
} from '../../../engine/automata/tm/types';
import type { TMCatalogExercise, TMFreeLabPreset } from '../../../exercises';
import type { UndoNotice } from '../../hooks/useExerciseProgram';
import {
  IconAlertCircle,
  IconCheck,
  IconChevronDown,
  IconCircle,
  IconClose,
  IconPlay,
  IconUndo,
} from '../Icons';
import { MonoText } from '../MonoText';
import styles from './ExerciseSidebar.module.css';

interface ExerciseSidebarProps {
  exercises: TMCatalogExercise[];
  freeLabPreset: TMFreeLabPreset;
  selectedId: string;
  isFreeLab: boolean;
  allowAuxiliarySymbols: boolean;
  sigma: string[];
  auxiliarySymbols: string[];
  gamma: string[];
  stateNames: string[];
  activeTapeInput: string;
  isCompiled: boolean;
  suiteResult: TMExerciseSuiteResult | null;
  undoNotice: UndoNotice | null;
  onSelectExercise: (id: string) => void;
  onLoadTestCase: (input: string) => void;
  onRunSuite: () => void;
  onAddAuxSymbol: (raw: string) => string | null;
  onRemoveAuxSymbol: (symbol: string) => void;
  onAddInputSymbol: (raw: string) => string | null;
  onRemoveInputSymbol: (symbol: string) => void;
  onUndo: () => void;
  onOpenGraphTab: () => void;
}

function findFirstDiffIndex(actual: string, expected: string): number {
  const maxLen = Math.max(actual.length, expected.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (actual[i] !== expected[i]) {
      return i;
    }
  }
  return -1;
}

function HighlightedDiff({
  value,
  diffIndex,
}: {
  value: string;
  diffIndex: number;
}) {
  if (diffIndex < 0) {
    return <span className={styles.diffValue}>{value}</span>;
  }

  const chars = Array.from(value);
  const safeIndex = Math.min(diffIndex, Math.max(0, chars.length - 1));
  const prefix = chars.slice(0, safeIndex).join('');
  const diffChar = chars[safeIndex] ?? '∅';
  const suffix = chars.slice(safeIndex + 1).join('');

  return (
    <span className={styles.diffValue}>
      {prefix}
      <span className={styles.diffHighlight} title="Primera diferencia">
        {diffChar}
      </span>
      {suffix}
    </span>
  );
}

function CaseDiagnostic({
  result,
  stateNames,
}: {
  result: TMTestCaseResult;
  stateNames: string[];
}) {
  const showTapeDiff =
    result.reason === 'wrong_tape_output' &&
    result.formattedExpectedOutput !== undefined;
  const diffIndex = showTapeDiff
    ? findFirstDiffIndex(
        result.formattedActualOutput,
        result.formattedExpectedOutput!,
      )
    : -1;

  return (
    <div className={styles.diagPanel}>
      {result.reason === 'step_limit_exceeded' && (
        <p className={styles.diagMsg}>
          <MonoText
            text={`No frenó en 1000 pasos (quedó en ${result.finalStateName}): probablemente entró en un bucle infinito.`}
            extraNames={stateNames}
          />
        </p>
      )}

      {result.reason === 'rejected' && (
        <p className={styles.diagMsg}>
          <MonoText text={result.message} extraNames={stateNames} />
        </p>
      )}

      {result.reason !== 'step_limit_exceeded' &&
        result.reason !== 'rejected' && (
          <p className={styles.diagMsg}>
            <MonoText
              text={
                showTapeDiff
                  ? `Aceptó en ${result.finalStateName}, pero la cinta no coincide:`
                  : result.message
              }
              extraNames={stateNames}
            />
          </p>
        )}

      {showTapeDiff && (
        <div className={styles.diffBlock}>
          <div className={styles.diffRow}>
            <span className={styles.diffTitle}>Obtenida:</span>
            <HighlightedDiff
              value={result.formattedActualOutput}
              diffIndex={diffIndex}
            />
          </div>
          <div className={styles.diffRow}>
            <span className={styles.diffTitle}>Esperada:</span>
            <HighlightedDiff
              value={result.formattedExpectedOutput!}
              diffIndex={diffIndex}
            />
          </div>
        </div>
      )}

      {result.testCase.ifFails && (
        <p className={styles.diagHint}>
          <strong>Pista:</strong>{' '}
          <MonoText text={result.testCase.ifFails} extraNames={stateNames} />
        </p>
      )}
    </div>
  );
}

export function ExerciseSidebar({
  exercises,
  freeLabPreset,
  selectedId,
  isFreeLab,
  allowAuxiliarySymbols,
  sigma,
  auxiliarySymbols,
  gamma,
  stateNames,
  activeTapeInput,
  isCompiled,
  suiteResult,
  undoNotice,
  onSelectExercise,
  onLoadTestCase,
  onRunSuite,
  onAddAuxSymbol,
  onRemoveAuxSymbol,
  onAddInputSymbol,
  onRemoveInputSymbol,
  onUndo,
  onOpenGraphTab,
}: ExerciseSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [auxDraft, setAuxDraft] = useState('');
  const [auxError, setAuxError] = useState<string | null>(null);
  const [sigmaDraft, setSigmaDraft] = useState('');
  const [sigmaError, setSigmaError] = useState<string | null>(null);
  const [expandedDiagIds, setExpandedDiagIds] = useState<Record<string, boolean>>(
    {},
  );

  const selectId = useId();
  const bodyId = useId();
  const auxInputId = useId();
  const sigmaInputId = useId();

  const selectedExercise =
    exercises.find((item) => item.id === selectedId) ?? null;
  const activeTitle = selectedExercise
    ? selectedExercise.title
    : freeLabPreset.title;

  const handleAuxSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = onAddAuxSymbol(auxDraft);
    if (error) {
      setAuxError(error);
      return;
    }
    setAuxError(null);
    setAuxDraft('');
  };

  const handleSigmaSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = onAddInputSymbol(sigmaDraft);
    if (error) {
      setSigmaError(error);
      return;
    }
    setSigmaError(null);
    setSigmaDraft('');
  };

  const toggleDiag = (caseId: string) => {
    setExpandedDiagIds((prev) => ({
      ...prev,
      [caseId]: !prev[caseId],
    }));
  };

  const resultByCaseId = new Map<string, TMTestCaseResult>();
  if (suiteResult) {
    suiteResult.results.forEach((res) => {
      resultByCaseId.set(res.testCase.id, res);
    });
  }

  return (
    <aside className={styles.sidebar} aria-label="Desafío y tipo de autómata">
      <div className={styles.mobileHeader}>
        <div className={styles.mobileTitleWrap}>
          <p className={styles.mobileTitle}>{activeTitle}</p>
        </div>

        <button
          type="button"
          className={styles.toggleButton}
          aria-expanded={mobileOpen}
          aria-controls={bodyId}
          onClick={() => setMobileOpen((open) => !open)}
        >
          <span>{mobileOpen ? 'Ocultar' : 'Desafío'}</span>
          <IconChevronDown
            width={16}
            height={16}
            className={`${styles.chevron} ${
              mobileOpen ? styles.chevronOpen : ''
            }`}
          />
        </button>
      </div>

      <div
        id={bodyId}
        className={`${styles.body} ${mobileOpen ? styles.bodyOpen : ''}`}
      >
        <div className={styles.challengeSection}>
          <div className={styles.fieldGroup}>
            <label htmlFor={selectId} className={styles.fieldLabel}>
              Desafío
            </label>
            <select
              id={selectId}
              className={styles.select}
              value={selectedId}
              onChange={(event) => {
                setExpandedDiagIds({});
                setAuxError(null);
                setSigmaError(null);
                onSelectExercise(event.target.value);
              }}
            >
              {exercises.map((exercise) => (
                <option key={exercise.id} value={exercise.id}>
                  {exercise.title}
                </option>
              ))}
              <option value={freeLabPreset.id}>{freeLabPreset.title}</option>
            </select>
          </div>

          <section aria-label="Enunciado">
            <h2 className={styles.sectionHeading}>Qué tenés que lograr</h2>
            <p className={styles.statement}>
              <MonoText
                text={
                  selectedExercise
                    ? selectedExercise.statement
                    : freeLabPreset.description
                }
                extraNames={stateNames}
              />
            </p>
          </section>

          <div className={styles.alphabets} aria-label="Alfabetos">
            <div className={styles.alphaLine}>
              <strong>Σ =</strong> {`{${sigma.join(', ')}}`}
            </div>
            <div className={styles.alphaLine}>
              <strong>Γ =</strong> {`{${gamma.join(', ')}}`}
            </div>
          </div>

          {isFreeLab && (
            <div className={styles.symbolEditor}>
              <p className={styles.symbolEditorTitle}>
                Alfabeto de entrada (Σ)
              </p>

              <div className={styles.symbolChipsRow}>
                {sigma.length === 0 ? (
                  <span className={styles.symbolEmpty}>
                    Sin símbolos en Σ todavía.
                  </span>
                ) : (
                  sigma.map((sym) => (
                    <span key={sym} className={styles.symbolChip}>
                      <span>{sym}</span>
                      <button
                        type="button"
                        className={styles.symbolRemoveBtn}
                        aria-label={`Quitar símbolo ${sym} de Σ`}
                        onClick={() => onRemoveInputSymbol(sym)}
                      >
                        <IconClose width={13} height={13} />
                      </button>
                    </span>
                  ))
                )}
              </div>

              <form className={styles.symbolForm} onSubmit={handleSigmaSubmit}>
                <input
                  id={sigmaInputId}
                  type="text"
                  maxLength={2}
                  className={styles.symbolInput}
                  aria-label="Nuevo símbolo para Σ"
                  placeholder="C"
                  value={sigmaDraft}
                  onChange={(event) => {
                    setSigmaDraft(event.target.value);
                    if (sigmaError) setSigmaError(null);
                  }}
                />
                <button type="submit" className={styles.symbolAddBtn}>
                  Agregar a Σ
                </button>
              </form>

              {sigmaError && (
                <p className={styles.symbolError} role="alert">
                  <MonoText text={sigmaError} extraNames={stateNames} />
                </p>
              )}
            </div>
          )}

          {allowAuxiliarySymbols && (
            <div className={styles.symbolEditor}>
              <p className={styles.symbolEditorTitle}>Símbolos auxiliares</p>

              <div className={styles.symbolChipsRow}>
                {auxiliarySymbols.length === 0 ? (
                  <span className={styles.symbolEmpty}>
                    Ninguno agregado todavía.
                  </span>
                ) : (
                  auxiliarySymbols.map((sym) => (
                    <span key={sym} className={styles.symbolChip}>
                      <span>{sym}</span>
                      <button
                        type="button"
                        className={styles.symbolRemoveBtn}
                        aria-label={`Quitar auxiliar ${sym}`}
                        onClick={() => onRemoveAuxSymbol(sym)}
                      >
                        <IconClose width={13} height={13} />
                      </button>
                    </span>
                  ))
                )}
              </div>

              <form className={styles.symbolForm} onSubmit={handleAuxSubmit}>
                <input
                  id={auxInputId}
                  type="text"
                  maxLength={2}
                  className={styles.symbolInput}
                  aria-label="Nuevo símbolo auxiliar"
                  placeholder="X"
                  value={auxDraft}
                  onChange={(event) => {
                    setAuxDraft(event.target.value);
                    if (auxError) setAuxError(null);
                  }}
                />
                <button type="submit" className={styles.symbolAddBtn}>
                  Agregar auxiliar
                </button>
              </form>

              {auxError && (
                <p className={styles.symbolError} role="alert">
                  <MonoText text={auxError} extraNames={stateNames} />
                </p>
              )}

              {undoNotice && (
                <div className={styles.undoInline} role="status">
                  <MonoText text={undoNotice.message} extraNames={stateNames} />
                  <button
                    type="button"
                    className={styles.undoInlineBtn}
                    onClick={onUndo}
                  >
                    <IconUndo width={13} height={13} />
                    <span>Deshacer</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {selectedExercise?.hint && (
            <p className={styles.hintText}>
              <strong>Pista:</strong>{' '}
              <MonoText text={selectedExercise.hint} extraNames={stateNames} />
            </p>
          )}

          {selectedExercise && !isFreeLab && (
            <section aria-label="Casos para probar">
              <div className={styles.evalControls}>
                <button
                  type="button"
                  className={styles.runSuiteBtn}
                  disabled={!isCompiled}
                  onClick={() => {
                    setExpandedDiagIds({});
                    onRunSuite();
                  }}
                >
                  <IconPlay width={16} height={16} />
                  <span>Probar todos los casos</span>
                </button>

                {!isCompiled && (
                  <p className={styles.blockedNote}>
                    Corregí los errores de los bloques para poder probar los
                    casos.
                  </p>
                )}

                {suiteResult && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={
                      suiteResult.allPassed
                        ? styles.suiteSummaryPass
                        : styles.suiteSummaryPartial
                    }
                  >
                    <span>
                      {suiteResult.passedCount} de {suiteResult.totalCount}{' '}
                      aprobados
                    </span>
                    {suiteResult.allPassed && (
                      <>
                        <span>Pasaron los {suiteResult.totalCount} casos</span>
                        <button
                          type="button"
                          className={styles.viewGraphBtn}
                          onClick={() => {
                            onOpenGraphTab();
                            setMobileOpen(false);
                          }}
                        >
                          Mirá el grafo de tu máquina
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className={styles.casesHeader}>
                <h2 className={styles.sectionHeading}>Casos para probar</h2>
                <span className={styles.casesCount}>
                  {selectedExercise.testCases.length} casos
                </span>
              </div>

              <ul className={styles.casesList}>
                {selectedExercise.testCases.map((testCase) => {
                  const isActive = activeTapeInput === testCase.input;
                  const result = resultByCaseId.get(testCase.id);
                  const isDiagOpen = Boolean(expandedDiagIds[testCase.id]);

                  return (
                    <li key={testCase.id} className={styles.caseItem}>
                      <button
                        type="button"
                        className={`${styles.caseButton} ${
                          isActive ? styles.caseButtonActive : ''
                        }`}
                        onClick={() => {
                          onLoadTestCase(testCase.input);
                          setMobileOpen(false);
                        }}
                      >
                        <span
                          className={`${styles.caseStatusIcon} ${
                            !result
                              ? styles.iconPending
                              : result.passed
                                ? styles.iconPassed
                                : styles.iconFailed
                          }`}
                          aria-label={
                            !result
                              ? 'Pendiente'
                              : result.passed
                                ? 'Aprobado'
                                : 'Fallado'
                          }
                        >
                          {!result && <IconCircle width={16} height={16} />}
                          {result?.passed && <IconCheck width={16} height={16} />}
                          {result && !result.passed && (
                            <IconAlertCircle width={16} height={16} />
                          )}
                        </span>

                        <span className={styles.caseTextWrap}>
                          <span className={styles.caseLabel}>
                            <MonoText
                              text={testCase.label}
                              extraNames={stateNames}
                            />
                          </span>
                          <span className={styles.caseIO}>
                            {formatTapeWithBlanks(testCase.input)}
                            {testCase.expectedTapeOutput !== undefined
                              ? ` → ${formatTapeWithBlanks(testCase.expectedTapeOutput)}`
                              : ''}
                          </span>
                        </span>
                      </button>

                      {result && !result.passed && (
                        <>
                          <button
                            type="button"
                            className={styles.diagToggleBtn}
                            aria-expanded={isDiagOpen}
                            onClick={() => toggleDiag(testCase.id)}
                          >
                            <span>Qué pasó</span>
                            <IconChevronDown
                              width={14}
                              height={14}
                              className={`${styles.chevron} ${
                                isDiagOpen ? styles.chevronOpen : ''
                              }`}
                            />
                          </button>

                          {isDiagOpen && (
                            <CaseDiagnostic
                              result={result}
                              stateNames={stateNames}
                            />
                          )}
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <nav className={styles.automataBands} aria-label="Modelos de autómatas">
          <button
            type="button"
            className={`${styles.band} ${styles.bandTm}`}
            aria-current="page"
          >
            <span>Máquina de Turing</span>
            <span className={styles.bandMeta}>Activa</span>
          </button>

          <button
            type="button"
            className={`${styles.band} ${styles.bandAfd}`}
            disabled
          >
            <span>AFD</span>
            <span className={styles.bandMeta}>Pronto</span>
          </button>

          <button
            type="button"
            className={`${styles.band} ${styles.bandAp}`}
            disabled
          >
            <span>Autómata de Pila</span>
            <span className={styles.bandMeta}>Pronto</span>
          </button>

          <button
            type="button"
            className={`${styles.band} ${styles.bandAla}`}
            disabled
          >
            <span>ALA</span>
            <span className={styles.bandMeta}>Pronto</span>
          </button>
        </nav>
      </div>
    </aside>
  );
}
