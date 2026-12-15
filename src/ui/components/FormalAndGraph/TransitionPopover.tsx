import { useEffect, useState } from 'react';
import type { TMWriteAction } from '../../../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../../../engine/core/types';
import type { HeadMove } from '../../../engine/core/types';
import { SymbolPickerPopover } from '../BlockEditor/SymbolPickerPopover';
import { IconClose } from '../Icons';
import styles from './FormalAndGraph.module.css';

const MOVES: HeadMove[] = ['I', 'D', 'P'];

interface TransitionPopoverProps {
  fromLabel: string;
  toLabel: string;
  availableGamma: string[];
  onConfirm: (payload: {
    readSymbols: string[];
    readOthers: boolean;
    write: TMWriteAction;
    move: HeadMove;
  }) => void;
  onCancel: () => void;
}

/**
 * Popover para crear una transición entre dos nodos del grafo usando los
 * mismos controles que el editor de bloques.
 */
export function TransitionPopover({
  fromLabel,
  toLabel,
  availableGamma,
  onConfirm,
  onCancel,
}: TransitionPopoverProps) {
  const [readSymbols, setReadSymbols] = useState<string[]>([
    availableGamma[0] ?? BLANK_SYMBOL,
  ]);
  const [readOthers, setReadOthers] = useState<boolean>(false);
  const [writeMode, setWriteMode] = useState<'keep' | string>('keep');
  const [move, setMove] = useState<HeadMove>('D');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  const canConfirm = readOthers || readSymbols.length > 0;

  return (
    <div
      className={styles.transitionDialog}
      role="dialog"
      aria-label={`Nueva transición de ${fromLabel} a ${toLabel}`}
    >
      <div className={styles.dialogHeader}>
        <h3 className={styles.dialogTitle}>
          Nueva transición:{' '}
          <span className={styles.monoInline}>{fromLabel}</span> →{' '}
          <span className={styles.monoInline}>{toLabel}</span>
        </h3>
        <button
          type="button"
          className={styles.dialogCloseBtn}
          aria-label="Cancelar transición"
          onClick={onCancel}
        >
          <IconClose width={16} height={16} />
        </button>
      </div>

      <div className={styles.dialogBody}>
        <div className={styles.dialogField}>
          <span className={styles.dialogLabel}>Si leo</span>
          <SymbolPickerPopover
            availableSymbols={availableGamma}
            selectedSymbols={readSymbols}
            readOthers={readOthers}
            onChange={(nextSymbols, nextOthers) => {
              setReadSymbols(nextSymbols);
              setReadOthers(nextOthers);
            }}
          />
        </div>

        <div className={styles.dialogField}>
          <label htmlFor="graph-write-select" className={styles.dialogLabel}>
            Escribo
          </label>
          <select
            id="graph-write-select"
            className={styles.inspectorSelect}
            value={writeMode}
            onChange={(event) => setWriteMode(event.target.value)}
          >
            <option value="keep">dejar igual</option>
            {availableGamma.map((sym) => (
              <option key={sym} value={sym}>
                {sym}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.dialogField}>
          <span className={styles.dialogLabel}>Muevo</span>
          <div
            className={styles.moveSegmented}
            role="group"
            aria-label="Movimiento del cabezal"
          >
            {MOVES.map((mv) => (
              <button
                key={mv}
                type="button"
                className={styles.moveBtn}
                aria-pressed={move === mv}
                onClick={() => setMove(mv)}
              >
                {mv}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.dialogFooter}>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button
          type="button"
          className={styles.primaryBtn}
          disabled={!canConfirm}
          onClick={() =>
            onConfirm({
              readSymbols,
              readOthers,
              write:
                writeMode === 'keep'
                  ? { mode: 'keep' }
                  : { mode: 'fixed', symbol: writeMode },
              move,
            })
          }
        >
          Confirmar
        </button>
      </div>
    </div>
  );
}
