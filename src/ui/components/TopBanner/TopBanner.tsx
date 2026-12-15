import styles from './TopBanner.module.css';

interface TopBannerProps {
  muted: boolean;
  onToggleMute: () => void;
}

export function TopBanner({ muted, onToggleMute }: TopBannerProps) {
  return (
    <header className={styles.header}>
      <div className={styles.stripe}>
        <span>MÁQUINA DE TURING DETERMINISTA</span>
        <span className={styles.stripeTag}>MT = (Q, Σ, Γ, δ, q0, F, ƀ)</span>
      </div>

      <div className={styles.bar}>
        <div className={styles.brand}>
          <h1 className={styles.title}>Automata Lab</h1>
          <span className={styles.subtitle}>
            Sintaxis y Semántica de los Lenguajes
          </span>
        </div>

        <div className={styles.actions}>
          <div
            className={styles.shortcutsHint}
            aria-label="Atajos de teclado disponibles"
          >
            <span>
              <kbd className={styles.kbd}>Espacio</kbd> Play
            </span>
            <span>
              <kbd className={styles.kbd}>←</kbd>
              <kbd className={styles.kbd}>→</kbd> Paso
            </span>
            <span>
              <kbd className={styles.kbd}>R</kbd> Reset
            </span>
            <span>
              <kbd className={styles.kbd}>M</kbd> Audio
            </span>
          </div>

          <button
            type="button"
            className={styles.muteButton}
            aria-pressed={muted}
            onClick={onToggleMute}
            title="Silenciar o activar efectos de sonido (atajo: M)"
          >
            <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
            <span>{muted ? 'Silenciado' : 'Sonido'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
