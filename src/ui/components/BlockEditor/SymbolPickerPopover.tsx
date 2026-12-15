import { useEffect, useId, useRef, useState } from 'react';
import { BLANK_SYMBOL } from '../../../engine/core/types';
import { IconClose } from '../Icons';
import styles from './BlockEditor.module.css';

interface SymbolPickerPopoverProps {
  availableSymbols: string[];
  selectedSymbols: string[];
  readOthers: boolean;
  onChange: (nextSymbols: string[], nextReadOthers: boolean) => void;
}

function formatTriggerSummary(
  selectedSymbols: string[],
  readOthers: boolean,
): string {
  if (readOthers) {
    return 'los demás';
  }
  if (selectedSymbols.length === 0) {
    return 'elegir…';
  }
  if (selectedSymbols.length === 1) {
    return selectedSymbols[0];
  }
  return `{${selectedSymbols.join(',')}}`;
}

/**
 * Popover accesible para elegir uno o varios símbolos de Γ
 * o la opción especial "todos los demás".
 */
export function SymbolPickerPopover({
  availableSymbols,
  selectedSymbols,
  readOthers,
  onChange,
}: SymbolPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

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

  const toggleSymbol = (symbol: string) => {
    const exists = selectedSymbols.includes(symbol);
    const next = exists
      ? selectedSymbols.filter((s) => s !== symbol)
      : [...selectedSymbols, symbol];
    onChange(next, false);
  };

  const handleToggleOthers = () => {
    if (readOthers) {
      onChange(
        selectedSymbols.length > 0
          ? selectedSymbols
          : [availableSymbols[0] ?? BLANK_SYMBOL],
        false,
      );
    } else {
      onChange([], true);
    }
  };

  const summary = formatTriggerSummary(selectedSymbols, readOthers);

  return (
    <div className={styles.pickerRoot} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`${styles.slotBtn} ${
          !readOthers && selectedSymbols.length === 0 ? styles.slotBtnEmpty : ''
        }`}
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={`Símbolos que lee: ${
          readOthers
            ? 'todos los demás'
            : selectedSymbols.length > 0
              ? selectedSymbols.join(', ')
              : 'ninguno seleccionado'
        }`}
        onClick={() => setOpen((prev) => !prev)}
      >
        {summary}
      </button>

      {open && (
        <div
          id={popoverId}
          className={styles.symbolPopover}
          role="dialog"
          aria-label="Elegir símbolos de lectura"
        >
          <div className={styles.symbolPopoverHead}>
            <span className={styles.symbolPopoverTitle}>
              ¿Qué símbolos lee?
            </span>
            <button
              type="button"
              className={styles.symbolPopoverClose}
              aria-label="Cerrar selector de símbolos"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <IconClose width={15} height={15} />
            </button>
          </div>

          <button
            type="button"
            className={styles.othersBtn}
            aria-pressed={readOthers}
            onClick={handleToggleOthers}
          >
            todos los demás símbolos
          </button>

          <div className={styles.symbolChipsGrid} role="group" aria-label="Símbolos de Γ">
            {availableSymbols.map((symbol) => {
              const active = !readOthers && selectedSymbols.includes(symbol);
              return (
                <button
                  key={symbol}
                  type="button"
                  className={styles.symbolChip}
                  aria-pressed={active}
                  onClick={() => toggleSymbol(symbol)}
                >
                  {symbol}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
