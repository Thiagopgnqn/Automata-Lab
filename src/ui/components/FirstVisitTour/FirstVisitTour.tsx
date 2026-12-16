import { useEffect, useId, useRef, useState } from 'react';
import { IconClose, IconStepBack, IconStepForward } from '../Icons';
import styles from './FirstVisitTour.module.css';

interface FirstVisitTourProps {
  open: boolean;
  reopenSignal: number;
  onDismiss: () => void;
}

interface TourStep {
  title: string;
  hint: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: '1. Armá estados y reglas con los bloques o en el grafo',
    hint: 'Cada cambio se refleja en las dos vistas al instante; si te equivocás, tenés Deshacer.',
  },
  {
    title: '2. Probá con Play o con los casos de prueba',
    hint: 'Seguí la cinta paso a paso acá arriba o evaluá todos los casos desde el panel.',
  },
  {
    title: '3. Mirá tu grafo y la definición formal',
    hint: 'Acomodá los nodos, copiá la definición formal o descargá el grafo en SVG y PNG.',
  },
];

/**
 * Recorrido inicial descartable con la voz de Cabi (3 pasos).
 * Usa <dialog> no modal en flujo normal para no tapar la barra fija inferior en móvil.
 */
export function FirstVisitTour({
  open,
  reopenSignal,
  onDismiss,
}: FirstVisitTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const headingId = useId();

  // Sincroniza apertura y cierre con la API nativa de <dialog>.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.show();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Al reabrir desde "?", vuelve al paso 1 y lleva el foco y la vista al recorrido.
  useEffect(() => {
    if (!open || reopenSignal === 0) {
      return;
    }
    setStepIndex(0);
    const dialog = dialogRef.current;
    if (dialog) {
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      dialog.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
    nextBtnRef.current?.focus();
  }, [open, reopenSignal]);

  // Permite cerrar el recorrido no modal con la tecla Escape desde cualquier lugar.
  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onDismiss();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onDismiss]);

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <dialog
      ref={dialogRef}
      className={styles.tourDialog}
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    >
      <div className={styles.header}>
        <div className={styles.cabiWrap} aria-hidden="true">
          <svg
            className={styles.cabiSvg}
            viewBox="0 0 80 72"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="28" y="2" width="24" height="7" rx="2" fill="#D95D39" />
            <rect x="10" y="9" width="60" height="50" rx="6" fill="#1F1E1C" />
            <rect x="64" y="20" width="6" height="18" rx="2" fill="#D95D39" />
            {isLast ? (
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
                <rect
                  x="20"
                  y="20"
                  width="16"
                  height="17"
                  rx="3.5"
                  fill="#F6F1E7"
                />
                <rect
                  x="44"
                  y="20"
                  width="16"
                  height="17"
                  rx="3.5"
                  fill="#F6F1E7"
                />
                <rect
                  x={stepIndex === 0 ? 25 : 27}
                  y="26.5"
                  width="7"
                  height="7"
                  rx="1.5"
                  fill="#1F1E1C"
                />
                <rect
                  x={stepIndex === 0 ? 49 : 51}
                  y="26.5"
                  width="7"
                  height="7"
                  rx="1.5"
                  fill="#1F1E1C"
                />
                <rect
                  x="34"
                  y="45"
                  width="12"
                  height="3.5"
                  rx="1"
                  fill="#F6F1E7"
                />
              </g>
            )}
            <polygon points="31,59 49,59 40,71" fill="#D95D39" />
          </svg>
        </div>

        <div className={styles.intro}>
          <h2 id={headingId} className={styles.heading}>
            Hola, soy Cabi. Te muestro cómo arrancar
          </h2>
          <p className={styles.stepTitle}>{currentStep.title}</p>
          <p className={styles.stepHint}>{currentStep.hint}</p>
        </div>

        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Cerrar recorrido inicial"
          onClick={onDismiss}
          title="Cerrar (Esc)"
        >
          <IconClose width={18} height={18} />
        </button>
      </div>

      <div className={styles.footer}>
        <div className={styles.stepButtons} aria-label="Pasos del recorrido">
          {TOUR_STEPS.map((step, index) => (
            <button
              key={step.title}
              type="button"
              className={`${styles.stepDot} ${
                index === stepIndex ? styles.stepDotActive : ''
              }`}
              aria-current={index === stepIndex ? 'step' : undefined}
              aria-label={`Ir al paso ${index + 1}`}
              onClick={() => setStepIndex(index)}
            >
              {index + 1}
            </button>
          ))}
        </div>

        <div className={styles.navActions}>
          <button
            type="button"
            className={styles.skipBtn}
            onClick={onDismiss}
          >
            Saltar
          </button>

          {!isFirst && (
            <button
              type="button"
              className={styles.prevBtn}
              onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            >
              <IconStepBack width={16} height={16} />
              <span>Anterior</span>
            </button>
          )}

          <button
            ref={nextBtnRef}
            type="button"
            className={styles.nextBtn}
            onClick={() => {
              if (isLast) {
                onDismiss();
              } else {
                setStepIndex((prev) =>
                  Math.min(TOUR_STEPS.length - 1, prev + 1),
                );
              }
            }}
          >
            <span>{isLast ? 'Listo, a probar' : 'Siguiente'}</span>
            {!isLast && <IconStepForward width={16} height={16} />}
          </button>
        </div>
      </div>
    </dialog>
  );
}
