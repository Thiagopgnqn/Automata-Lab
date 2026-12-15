import { useId, useState } from 'react';
import { formatTapeWithBlanks } from '../../../engine/automata/tm/tape';
import type { TMCatalogExercise, TMFreeLabPreset } from '../../../exercises';
import { IconChevronDown } from '../Icons';
import { MonoText } from '../MonoText';
import styles from './ExerciseSidebar.module.css';

interface ExerciseSidebarProps {
  exercises: TMCatalogExercise[];
  freeLabPreset: TMFreeLabPreset;
  selectedId: string;
  sigma: string[];
  gamma: string[];
  stateNames: string[];
  activeTapeInput: string;
  onSelectExercise: (id: string) => void;
  onLoadTestCase: (input: string) => void;
}

export function ExerciseSidebar({
  exercises,
  freeLabPreset,
  selectedId,
  sigma,
  gamma,
  stateNames,
  activeTapeInput,
  onSelectExercise,
  onLoadTestCase,
}: ExerciseSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const selectId = useId();
  const bodyId = useId();

  const selectedExercise =
    exercises.find((item) => item.id === selectedId) ?? null;
  const activeTitle = selectedExercise
    ? selectedExercise.title
    : freeLabPreset.title;

  return (
    <aside
      className={styles.sidebar}
      aria-label="Desafío y tipo de autómata"
    >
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
              onChange={(event) => onSelectExercise(event.target.value)}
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

          {selectedExercise?.hint && (
            <p className={styles.hintText}>
              <strong>Pista:</strong>{' '}
              <MonoText text={selectedExercise.hint} extraNames={stateNames} />
            </p>
          )}

          {selectedExercise && (
            <section aria-label="Casos para probar">
              <div className={styles.casesHeader}>
                <h2 className={styles.sectionHeading}>Casos para probar</h2>
                <span className={styles.casesCount}>
                  {selectedExercise.testCases.length} casos
                </span>
              </div>

              <ul className={styles.casesList}>
                {selectedExercise.testCases.map((testCase) => {
                  const isActive = activeTapeInput === testCase.input;
                  return (
                    <li key={testCase.id}>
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
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <nav
          className={styles.automataBands}
          aria-label="Modelos de autómatas"
        >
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
