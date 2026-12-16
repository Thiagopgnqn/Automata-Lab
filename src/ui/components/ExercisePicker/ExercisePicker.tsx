import type { TMCatalogExercise, TMFreeLabPreset } from '../../../exercises';
import { MonoText } from '../MonoText';
import styles from './ExercisePicker.module.css';

interface ExercisePickerProps {
  exercises: TMCatalogExercise[];
  freeLabPreset: TMFreeLabPreset;
  selectedId: string;
  onSelectExercise: (id: string) => void;
}

interface PickerOption {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
}

function capitalizeFirst(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function splitExerciseTitle(rawTitle: string): { title: string; subtitle: string } {
  const colonIdx = rawTitle.indexOf(':');
  if (colonIdx === -1) {
    return { title: rawTitle.trim(), subtitle: '' };
  }
  return {
    title: rawTitle.slice(0, colonIdx).trim(),
    subtitle: capitalizeFirst(rawTitle.slice(colonIdx + 1)),
  };
}

/**
 * Selector principal y visible de desafíos y Laboratorio Libre,
 * ubicado arriba del espacio de trabajo para elegir qué hacer de un vistazo.
 */
export function ExercisePicker({
  exercises,
  freeLabPreset,
  selectedId,
  onSelectExercise,
}: ExercisePickerProps) {
  const options: PickerOption[] = [
    ...exercises.map((exercise) => {
      const { title, subtitle } = splitExerciseTitle(exercise.title);
      return {
        id: exercise.id,
        title,
        subtitle,
        meta: `${exercise.testCases.length} casos`,
      };
    }),
    {
      id: freeLabPreset.id,
      title: freeLabPreset.title,
      subtitle: 'Armá tu propia MT',
      meta: 'Libre',
    },
  ];

  return (
    <section className={styles.wrap} aria-label="Elegí qué practicar">
      <div className={styles.head}>
        <h2 className={styles.heading}>Elegí qué practicar</h2>
      </div>

      <nav className={styles.grid} aria-label="Desafíos y modos disponibles">
        {options.map((option) => {
          const isSelected = option.id === selectedId;
          return (
            <button
              key={option.id}
              type="button"
              className={`${styles.optionBtn} ${
                isSelected ? styles.optionBtnActive : ''
              }`}
              aria-pressed={isSelected}
              onClick={() => onSelectExercise(option.id)}
            >
              <span className={styles.optionTop}>
                <span className={styles.optionTitle}>{option.title}</span>
                <span className={styles.optionMeta}>{option.meta}</span>
              </span>
              {option.subtitle && (
                <span className={styles.optionSubtitle}>
                  <MonoText text={option.subtitle} />
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </section>
  );
}
