import { useEffect, useId, useRef, useState } from 'react';
import { BLANK_SYMBOL } from '../../../engine/core/types';
import { FEEDBACK_URL } from '../../config';
import {
  IconClose,
  IconExternalLink,
  IconHelp,
  IconVolumeOff,
  IconVolumeOn,
} from '../Icons';
import styles from './TopBanner.module.css';

interface TopBannerProps {
  muted: boolean;
  onToggleMute: () => void;
  cabiSpeaks: boolean;
  onToggleCabiSpeaks: () => void;
  onOpenTour: () => void;
}

export function TopBanner({
  muted,
  onToggleMute,
  cabiSpeaks,
  onToggleCabiSpeaks,
  onOpenTour,
}: TopBannerProps) {
  const [helpOpen, setHelpOpen] = useState(false);
  const popoverId = useId();
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const helpButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!helpOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setHelpOpen(false);
        helpButtonRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (
        actionsRef.current &&
        event.target instanceof Node &&
        !actionsRef.current.contains(event.target)
      ) {
        setHelpOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [helpOpen]);

  return (
    <header className={styles.header}>
      <div className={styles.topStripe} aria-hidden="true" />

      <div className={styles.bar}>
        <div className={styles.brand}>
          <span className={styles.logoTile} aria-hidden="true">
            {BLANK_SYMBOL}
          </span>
          <h1 className={styles.title}>AUTOMATA LAB</h1>
        </div>

        <div className={styles.actions} ref={actionsRef}>
          <button
            ref={helpButtonRef}
            type="button"
            className={styles.iconBtn}
            aria-label="Ayuda y atajos"
            aria-expanded={helpOpen}
            aria-controls={popoverId}
            onClick={() => setHelpOpen((open) => !open)}
            title="Ayuda y atajos"
          >
            <IconHelp />
          </button>

          <button
            type="button"
            className={styles.muteBtn}
            aria-pressed={muted}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            onClick={onToggleMute}
            title="Silenciar o activar audio (M)"
          >
            {muted ? <IconVolumeOff /> : <IconVolumeOn />}
            <span className={styles.muteLabel}>
              {muted ? 'Silenciado' : 'Sonido'}
            </span>
          </button>

          {helpOpen && (
            <div
              id={popoverId}
              className={styles.popover}
              role="dialog"
              aria-label="Atajos de teclado"
            >
              <div className={styles.popoverHead}>
                <h2 className={styles.popoverTitle}>Atajos</h2>
                <button
                  type="button"
                  className={styles.popoverClose}
                  aria-label="Cerrar atajos"
                  onClick={() => {
                    setHelpOpen(false);
                    helpButtonRef.current?.focus();
                  }}
                >
                  <IconClose width={16} height={16} />
                </button>
              </div>

              <ul className={styles.shortcutList}>
                <li className={styles.shortcutRow}>
                  <span>Play / Pausar</span>
                  <kbd className={styles.kbd}>Espacio</kbd>
                </li>
                <li className={styles.shortcutRow}>
                  <span>Paso siguiente</span>
                  <kbd className={styles.kbd}>→</kbd>
                </li>
                <li className={styles.shortcutRow}>
                  <span>Paso anterior</span>
                  <kbd className={styles.kbd}>←</kbd>
                </li>
                <li className={styles.shortcutRow}>
                  <span>Reiniciar cinta</span>
                  <kbd className={styles.kbd}>R</kbd>
                </li>
                <li className={styles.shortcutRow}>
                  <span>Silenciar audio</span>
                  <kbd className={styles.kbd}>M</kbd>
                </li>
              </ul>

              <hr className={styles.popoverDivider} />

              <div className={styles.switchRow}>
                <span id="cabi-speaks-label">Cabi habla</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={cabiSpeaks}
                  aria-labelledby="cabi-speaks-label"
                  className={styles.switchBtn}
                  onClick={onToggleCabiSpeaks}
                >
                  <span className={styles.switchKnob} />
                </button>
              </div>

              <hr className={styles.popoverDivider} />

              <div className={styles.popoverActions}>
                <button
                  type="button"
                  className={styles.popoverActionBtn}
                  onClick={() => {
                    setHelpOpen(false);
                    onOpenTour();
                  }}
                >
                  <span>Ver recorrido inicial</span>
                </button>

                <a
                  href={FEEDBACK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.popoverLink}
                >
                  <span>Dejar un comentario</span>
                  <IconExternalLink width={15} height={15} />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
