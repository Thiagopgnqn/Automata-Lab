import { useEffect } from 'react';

interface KeyboardShortcutsHandlers {
  onTogglePlay: () => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onReset: () => void;
  onToggleMute: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return target.isContentEditable;
}

/**
 * Registra atajos globales de teclado para manejar la simulación:
 * Espacio = Play/Pausa, Flecha derecha = Siguiente, Flecha izquierda = Anterior,
 * R = Reiniciar, M = Silenciar/Activar audio.
 */
export function useKeyboardShortcuts(handlers: KeyboardShortcutsHandlers): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (isEditableElement(event.target)) {
        return;
      }

      const targetTag =
        event.target instanceof HTMLElement ? event.target.tagName : '';

      switch (event.key) {
        case ' ': {
          // Si el foco está en un botón o enlace, dejamos que Espacio active ese control.
          if (targetTag === 'BUTTON' || targetTag === 'A') {
            return;
          }
          event.preventDefault();
          handlers.onTogglePlay();
          break;
        }
        case 'ArrowRight': {
          event.preventDefault();
          handlers.onStepForward();
          break;
        }
        case 'ArrowLeft': {
          event.preventDefault();
          handlers.onStepBackward();
          break;
        }
        case 'r':
        case 'R': {
          event.preventDefault();
          handlers.onReset();
          break;
        }
        case 'm':
        case 'M': {
          event.preventDefault();
          handlers.onToggleMute();
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handlers]);
}
