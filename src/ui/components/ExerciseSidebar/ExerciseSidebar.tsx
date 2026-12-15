import { useId, useState } from 'react';
import { formatTapeWithBlanks } from '../../../engine/automata/tm/tape';
import type { TMCatalogExercise, TMFreeLabPreset } from '../../../exercises';
import styles from './ExerciseSidebar.module.css';

interface ExerciseSidebarProps {
  exercises: TMCatalogExercise[];
  freeLabPreset: TMFreeLabPreset;
  selectedId: string;
  sigma: string[];
  gamma: string[];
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
      aria-label="Consigna del ejercicio y casos de prueba"
    >
      <div className={styles.mobileHeader}>
        <div className={styles.mobileTitleWrap}>
          <span className={styles.kicker}>Desafío activo</span>
          <p className={styles.mobileTitle}>{activeTitle}</p>
        </div>

        <button
          type="button"
          className={styles.toggleButton}
          aria-expanded={mobileOpen}
          aria-controls={bodyId}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? 'Ocultar' : 'Ver consigna y casos'}
        </button>
      </div>

      <div
        id={bodyId}
        className={`${styles.body} ${mobileOpen ? styles.bodyOpen : ''}`}
      >
        <div className={styles.fieldGroup}>
          <label htmlFor={selectId} className={styles.label}>
            Elegí un desafío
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

        <section aria-label="Consigna">
          <h2 className={styles.sectionTitle}>Consigna</h2>
          <p className={styles.statement}>
            {selectedExercise
              ? selectedExercise.statement
              : freeLabPreset.description}
          </p>
        </section>

        <section aria-label="Alfabetos">
          <h2 className={styles.sectionTitle}>Alfabetos</h2>
          <div className={styles.alphabets}>
            <div className={styles.alphaRow}>
              <span className={styles.alphaName}>Σ =</span>
              <span>{`{${sigma.join(', ')}}`}</span>
            </div>
            <div className={styles.alphaRow}>
              <span className={styles.alphaName}>Γ =</span>
              <span>{`{${gamma.join(', ')}}`}</span>
            </div>
          </div>
        </section>

        {selectedExercise?.hint && (
          <div className={styles.hintBox}>
            <strong>Pista:</strong> {selectedExercise.hint}
          </div>
        )}

        {selectedExercise && (
          <section aria-label="Casos de prueba">
            <div className={styles.casesHeader}>
              <h2 className={styles.sectionTitle}>
                Casos ({selectedExercise.testCases.length})
              </h2>
              <span className={styles.casesHint}>Clic para cargar</span>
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
                      <span className={styles.caseLabel}>{testCase.label}</span>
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
    </aside>
  );
}
