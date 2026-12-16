import { useEffect, useState } from 'react';
import type {
  TMRuleBlock,
  TMWriteAction,
} from '../../../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../../../engine/core/types';
import type { HeadMove, ValidationIssue } from '../../../engine/core/types';
import { SymbolPickerPopover } from '../BlockEditor/SymbolPickerPopover';
import { IconClose, IconPlus, IconTrash } from '../Icons';
import { MonoText } from '../MonoText';
import styles from './FormalAndGraph.module.css';

const MOVES: HeadMove[] = ['I', 'D', 'P'];

type TransitionPopoverProps =
  | {
      mode: 'create';
      fromLabel: string;
      toLabel: string;
      availableGamma: string[];
      onAddAuxSymbol?: (raw: string) => string | null;
      onConfirm: (payload: {
        readSymbols: string[];
        readOthers: boolean;
        write: TMWriteAction;
        move: HeadMove;
      }) => void;
      onCancel: () => void;
    }
  | {
      mode: 'edit';
      fromStateId: string;
      toStateId: string;
      fromLabel: string;
      toLabel: string;
      rules: TMRuleBlock[];
      issues: ValidationIssue[];
      stateNames: string[];
      availableGamma: string[];
      onAddAuxSymbol?: (raw: string) => string | null;
      onUpdateRule: (
        stateId: string,
        ruleId: string,
        updater: (rule: TMRuleBlock) => TMRuleBlock,
      ) => void;
      onDeleteRule: (stateId: string, ruleId: string) => void;
      onDeleteEdgeRules: (fromStateId: string, toStateId: string) => void;
      onAddRuleOnEdge: () => void;
      onClose: () => void;
    };

/**
 * Editor unificado de transiciones sobre el lienzo del grafo:
 * se muestra en la misma posición tanto al crear una arista nueva como al editar una existente.
 */
export function TransitionPopover(props: TransitionPopoverProps) {
  const [readSymbols, setReadSymbols] = useState<string[]>([
    props.availableGamma[0] ?? BLANK_SYMBOL,
  ]);
  const [readOthers, setReadOthers] = useState<boolean>(false);
  const [writeMode, setWriteMode] = useState<'keep' | string>('keep');
  const [move, setMove] = useState<HeadMove>('D');

  const onEscapeClose = props.mode === 'create' ? props.onCancel : props.onClose;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onEscapeClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onEscapeClose]);

  if (props.mode === 'create') {
    const canConfirm = readOthers || readSymbols.length > 0;

    return (
      <div
        className={styles.transitionDialog}
        role="dialog"
        aria-label={`Nueva transición de ${props.fromLabel} a ${props.toLabel}`}
      >
        <div className={styles.dialogHeader}>
          <h3 className={styles.dialogTitle}>
            Nueva transición:{' '}
            <span className={styles.monoInline}>{props.fromLabel}</span> →{' '}
            <span className={styles.monoInline}>{props.toLabel}</span>
          </h3>
          <button
            type="button"
            className={styles.dialogCloseBtn}
            aria-label="Cancelar transición"
            onClick={props.onCancel}
          >
            <IconClose width={16} height={16} />
          </button>
        </div>

        <div className={styles.dialogBody}>
          <div className={styles.dialogField}>
            <span className={styles.dialogLabel}>Si leo</span>
            <SymbolPickerPopover
              availableSymbols={props.availableGamma}
              selectedSymbols={readSymbols}
              readOthers={readOthers}
              onChange={(nextSymbols, nextOthers) => {
                setReadSymbols(nextSymbols);
                setReadOthers(nextOthers);
              }}
              onAddAuxSymbol={props.onAddAuxSymbol}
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
              {props.availableGamma.map((sym) => (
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
            onClick={props.onCancel}
          >
            Cancelar
          </button>
          <button
            type="button"
            className={styles.primaryBtn}
            disabled={!canConfirm}
            onClick={() =>
              props.onConfirm({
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

  return (
    <div
      className={styles.transitionDialog}
      role="dialog"
      aria-label={`Editar transición de ${props.fromLabel} a ${props.toLabel}`}
    >
      <div className={styles.dialogHeader}>
        <h3 className={styles.dialogTitle}>
          Editar transición:{' '}
          <span className={styles.monoInline}>{props.fromLabel}</span> →{' '}
          <span className={styles.monoInline}>{props.toLabel}</span>
        </h3>
        <button
          type="button"
          className={styles.dialogCloseBtn}
          aria-label="Cerrar editor de transición"
          onClick={props.onClose}
        >
          <IconClose width={16} height={16} />
        </button>
      </div>

      {props.rules.length === 0 ? (
        <p className={styles.inspectorEmpty}>
          No quedaron reglas en esta arista.
        </p>
      ) : (
        <div className={styles.inspectorRules}>
          {props.rules.map((rule) => {
            const ruleIssues = props.issues.filter(
              (issue) =>
                issue.stateId === props.fromStateId && issue.ruleId === rule.id,
            );
            const writeValue =
              rule.write.mode === 'keep' ? '__keep__' : rule.write.symbol;

            return (
              <div key={rule.id} className={styles.inspectorRuleCard}>
                <div className={styles.dialogBody}>
                  <div className={styles.dialogField}>
                    <span className={styles.dialogLabel}>Si leo</span>
                    <SymbolPickerPopover
                      availableSymbols={props.availableGamma}
                      selectedSymbols={rule.readSymbols}
                      readOthers={Boolean(rule.readOthers)}
                      onChange={(nextSymbols, nextOthers) =>
                        props.onUpdateRule(props.fromStateId, rule.id, (curr) => ({
                          ...curr,
                          readSymbols: nextSymbols,
                          readOthers: nextOthers,
                        }))
                      }
                      onAddAuxSymbol={props.onAddAuxSymbol}
                    />
                  </div>

                  <div className={styles.dialogField}>
                    <label
                      htmlFor={`edge-write-${rule.id}`}
                      className={styles.dialogLabel}
                    >
                      Escribo
                    </label>
                    <select
                      id={`edge-write-${rule.id}`}
                      className={styles.inspectorSelect}
                      value={writeValue}
                      onChange={(event) => {
                        const val = event.target.value;
                        props.onUpdateRule(
                          props.fromStateId,
                          rule.id,
                          (curr) => ({
                            ...curr,
                            write:
                              val === '__keep__'
                                ? { mode: 'keep' }
                                : { mode: 'fixed', symbol: val },
                          }),
                        );
                      }}
                    >
                      <option value="__keep__">dejar igual</option>
                      {props.availableGamma.map((sym) => (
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
                      aria-label="Movimiento de la regla"
                    >
                      {MOVES.map((mv) => (
                        <button
                          key={mv}
                          type="button"
                          className={styles.moveBtn}
                          aria-pressed={rule.move === mv}
                          onClick={() =>
                            props.onUpdateRule(
                              props.fromStateId,
                              rule.id,
                              (curr) => ({
                                ...curr,
                                move: mv,
                              }),
                            )
                          }
                        >
                          {mv}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    className={styles.inspectorDeleteRule}
                    aria-label="Borrar regla de la arista"
                    title="Borrar regla"
                    onClick={() => props.onDeleteRule(props.fromStateId, rule.id)}
                  >
                    <IconTrash width={15} height={15} />
                  </button>
                </div>

                {ruleIssues.map((issue, idx) => (
                  <div
                    key={`${issue.code}-${idx}`}
                    className={
                      issue.severity === 'error'
                        ? styles.inspectorError
                        : styles.inspectorWarn
                    }
                  >
                    <MonoText
                      text={issue.message}
                      extraNames={props.stateNames}
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      <div className={styles.dialogEditFooter}>
        <div className={styles.dialogEditLeft}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={props.onAddRuleOnEdge}
          >
            <IconPlus width={15} height={15} />
            <span>Agregar regla</span>
          </button>

          {props.rules.length > 0 && (
            <button
              type="button"
              className={styles.dangerBtn}
              onClick={() => {
                props.onDeleteEdgeRules(props.fromStateId, props.toStateId);
                props.onClose();
              }}
            >
              <IconTrash width={15} height={15} />
              <span>Borrar arista</span>
            </button>
          )}
        </div>

        <button
          type="button"
          className={styles.primaryBtn}
          onClick={props.onClose}
        >
          Listo
        </button>
      </div>
    </div>
  );
}
