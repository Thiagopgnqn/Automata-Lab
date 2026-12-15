import type { MascotMood } from '../../hooks/useMascotMood';
import type { StateColorScheme } from '../../stateColors';
import styles from './Mascot.module.css';

interface MascotProps {
  mood: MascotMood;
  stateName: string;
  stateColor?: StateColorScheme;
}

function getMoodClass(mood: MascotMood): string {
  switch (mood) {
    case 'idle':
      return styles.moodIdle;
    case 'reading':
      return styles.moodReading ?? '';
    case 'moving-left':
      return styles.moodMovingLeft;
    case 'moving-right':
      return styles.moodMovingRight;
    case 'moving-stay':
      return styles.moodMovingStay;
    case 'writing':
      return styles.moodWriting;
    case 'accepted':
      return styles.moodAccepted;
    case 'rejected':
      return styles.moodRejected;
    case 'limit':
      return styles.moodLimit;
  }
}

function getPupilOffset(mood: MascotMood): { dx: number; dy: number } {
  switch (mood) {
    case 'moving-left':
      return { dx: -3, dy: 2 };
    case 'moving-right':
      return { dx: 3, dy: 2 };
    case 'writing':
      return { dx: 0, dy: 3 };
    case 'limit':
      return { dx: 0, dy: 0 };
    default:
      // Por defecto mira hacia abajo, siguiendo la celda actual de la cinta.
      return { dx: 0, dy: 2.5 };
  }
}

/**
 * Cabi: el cabezal de la Máquina de Turing hecho personaje en SVG plano.
 * Es puramente decorativo (aria-hidden="true").
 */
export function Mascot({ mood, stateName, stateColor }: MascotProps) {
  const { dx, dy } = getPupilOffset(mood);
  const tagStateClass =
    mood === 'accepted'
      ? styles.stateTagAccepted
      : mood === 'rejected'
        ? styles.stateTagRejected
        : mood === 'limit'
          ? styles.stateTagLimit
          : '';

  const tagStyle =
    !tagStateClass && stateColor
      ? {
          backgroundColor: stateColor.bg,
          color: stateColor.fg,
          borderColor: '#1F1E1C',
        }
      : undefined;

  return (
    <div
      className={`${styles.cabiRoot} ${getMoodClass(mood)}`}
      data-cabi-mood={mood}
      aria-hidden="true"
    >
      <span className={`${styles.stateTag} ${tagStateClass}`} style={tagStyle}>
        {stateName}
      </span>

      <div className={styles.figure}>
        <svg
          className={styles.svg}
          viewBox="0 0 80 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Visera/antena superior terracota */}
          <rect
            x="28"
            y="2"
            width="24"
            height="7"
            rx="2"
            fill={mood === 'writing' ? '#F0714D' : '#D95D39'}
          />

          {/* Cuerpo cuadrado de esquinas casi rectas en carbón */}
          <rect x="10" y="9" width="60" height="50" rx="6" fill="#1F1E1C" />

          {/* Franja lateral derecha sutil en terracota */}
          <rect x="64" y="20" width="6" height="18" rx="2" fill="#D95D39" />

          {/* Ojos según expresión */}
          {mood === 'accepted' && (
            <g>
              {/* Ojos felices arqueados */}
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
              {/* Boca contenta */}
              <path
                d="M31 44 Q40 52 49 44"
                stroke="#D95D39"
                strokeWidth="4"
                strokeLinecap="square"
              />
            </g>
          )}

          {mood === 'rejected' && (
            <g>
              {/* Ojos mareados en X plana */}
              <line
                x1="22"
                y1="23"
                x2="34"
                y2="35"
                stroke="#F6F1E7"
                strokeWidth="4"
                strokeLinecap="square"
              />
              <line
                x1="34"
                y1="23"
                x2="22"
                y2="35"
                stroke="#F6F1E7"
                strokeWidth="4"
                strokeLinecap="square"
              />
              <line
                x1="46"
                y1="23"
                x2="58"
                y2="35"
                stroke="#F6F1E7"
                strokeWidth="4"
                strokeLinecap="square"
              />
              <line
                x1="58"
                y1="23"
                x2="46"
                y2="35"
                stroke="#F6F1E7"
                strokeWidth="4"
                strokeLinecap="square"
              />
              {/* Boca ondulada amable */}
              <path
                d="M30 46 Q35 42 40 46 Q45 50 50 46"
                stroke="#D95D39"
                strokeWidth="3.5"
                strokeLinecap="square"
              />
            </g>
          )}

          {mood === 'limit' && (
            <g>
              {/* Ojos sorprendidos */}
              <rect x="20" y="19" width="16" height="19" rx="4" fill="#F6F1E7" />
              <rect x="44" y="19" width="16" height="19" rx="4" fill="#F6F1E7" />
              <rect x="26" y="26" width="5" height="5" rx="1.5" fill="#1F1E1C" />
              <rect x="50" y="26" width="5" height="5" rx="1.5" fill="#1F1E1C" />
              {/* Boca sorprendida */}
              <rect x="35" y="42" width="10" height="9" rx="3" fill="#D95D39" />
            </g>
          )}

          {mood !== 'accepted' &&
            mood !== 'rejected' &&
            mood !== 'limit' && (
              <g className={styles.eyeBlinkGroup}>
                {/* Ojos grandes color hueso */}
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
                {/* Pupilas carbón mirando hacia la celda o sentido del cabezal */}
                <rect
                  x={24.5 + dx}
                  y={25 + dy}
                  width="7"
                  height="7"
                  rx="1.5"
                  fill="#1F1E1C"
                />
                <rect
                  x={48.5 + dx}
                  y={25 + dy}
                  width="7"
                  height="7"
                  rx="1.5"
                  fill="#1F1E1C"
                />
                {/* Boca plana según actividad */}
                {mood === 'writing' ? (
                  <rect
                    x="33"
                    y="44"
                    width="14"
                    height="5"
                    rx="1.5"
                    fill="#D95D39"
                  />
                ) : (
                  <rect
                    x="34"
                    y="45"
                    width="12"
                    height="3.5"
                    rx="1"
                    fill="#F6F1E7"
                  />
                )}
              </g>
            )}

          {/* Punta lectora terracota abajo apuntando a la celda */}
          <polygon points="31,59 49,59 40,71" fill="#D95D39" />
        </svg>
      </div>
    </div>
  );
}
