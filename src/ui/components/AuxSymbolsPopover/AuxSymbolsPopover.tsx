import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { IconClose, IconPlus } from '../Icons';
import { MonoText } from '../MonoText';
import styles from './AuxSymbolsPopover.module.css';

interface AuxSymbolsPopoverProps {
  auxiliarySymbols: string[];
  onAddAuxSymbol: (raw: string) => string | null;
  onRemoveAuxSymbol: (symbol: string) => void;
  variant?: 'light' | 'dark';
}

/**
 * Popover accesible para agregar o quitar símbolos auxiliares directamente desde
 * la barra fija de Bloques o la barra de herramientas del Grafo sin subir al panel lateral.
 */
export function AuxSymbolsPopover({
  auxiliarySymbols,
  onAddAuxSymbol,
  onRemoveAuxSymbol,
  variant = 'light',
}: AuxSymbolsPopoverProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const popoverId = useId();
  const inputId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    inputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (
        rootRef.current &&
        event.target instanceof Node &&
        !rootRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = onAddAuxSymbol(draft);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setDraft('');
    inputRef.current?.focus();
  };

  const labelText =
    auxiliarySymbols.length > 0
      ? `Auxiliares (${auxiliarySymbols.length})`
      : 'Auxiliares';

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`${styles.triggerBtn} ${
          variant === 'dark' ? styles.triggerDark : styles.triggerLight
        }`}
        aria-expanded={open}
        aria-controls={popoverId}
        title="Agregar o quitar símbolos auxiliares de la cinta"
        onClick={() => {
          setError(null);
          setOpen((prev) => !prev);
        }}
      >
        <IconPlus width={15} height={15} />
        <span>{labelText}</span>
      </button>

      {open && (
        <div
          id={popoverId}
          className={styles.popover}
          role="dialog"
          aria-label="Símbolos auxiliares"
        >
          <div className={styles.head}>
            <label htmlFor={inputId} className={styles.title}>
              Símbolos auxiliares
            </label>
            <button
              type="button"
              className={styles.closeBtn}
              aria-label="Cerrar símbolos auxiliares"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <IconClose width={15} height={15} />
            </button>
          </div>

          <div className={styles.chipsRow}>
            {auxiliarySymbols.length === 0 ? (
              <span className={styles.emptyText}>
                Todavía no sumaste ninguno.
              </span>
            ) : (
              auxiliarySymbols.map((sym) => (
                <span key={sym} className={styles.chip}>
                  <span>{sym}</span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    aria-label={`Quitar auxiliar ${sym}`}
                    onClick={() => onRemoveAuxSymbol(sym)}
                  >
                    <IconClose width={12} height={12} />
                  </button>
                </span>
              ))
            )}
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              maxLength={2}
              className={styles.input}
              placeholder="X"
              aria-label="Nuevo símbolo auxiliar"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                if (error) {
                  setError(null);
                }
              }}
              spellCheck={false}
              autoComplete="off"
            />
            <button type="submit" className={styles.addBtn}>
              Agregar
            </button>
          </form>

          {error && (
            <p className={styles.errorText} role="alert">
              <MonoText text={error} />
            </p>
          )}
        </div>
      )}
    </div>
  );
}
