import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import type {
  TMBlockProgram,
  TMRuleBlock,
} from '../../../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../../../engine/core/types';
import type { HeadMove, ValidationIssue } from '../../../engine/core/types';
import type { UndoNotice } from '../../hooks/useExerciseProgram';
import type { StateColorScheme } from '../../stateColors';
import { AuxSymbolsPopover } from '../AuxSymbolsPopover/AuxSymbolsPopover';
import { IconClose, IconPlus, IconRedo, IconTrash, IconUndo } from '../Icons';
import { MonoText } from '../MonoText';
import styles from './BlockEditor.module.css';
import { SymbolPickerPopover } from './SymbolPickerPopover';

const MOVES: HeadMove[] = ['I', 'D', 'P'];

interface BlockEditorProps {
  program: TMBlockProgram;
  issues: ValidationIssue[];
  stateColors: Record<string, StateColorScheme>;
  activeStateId: string | null;
  activeRuleBlockId: string | null;
  allowAuxiliarySymbols: boolean;
  undoNotice: UndoNotice | null;
  canUndo: boolean;
  canRedo: boolean;
  onAddState: () => string;
  onUpdateStateName: (stateId: string, name: string) => void;
  onToggleInitial: (stateId: string) => void;
  onToggleFinal: (stateId: string) => void;
  onDeleteState: (stateId: string) => void;
  onAddRule: (stateId: string) => void;
  onUpdateRule: (
    stateId: string,
    ruleId: string,
    updater: (rule: TMRuleBlock) => TMRuleBlock,
  ) => void;
  onDeleteRule: (stateId: string, ruleId: string) => void;
  onAddAuxSymbol: (raw: string) => string | null;
  onRemoveAuxSymbol: (symbol: string) => void;
  resetButtonLabel?: string;
  onResetEmpty: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDismissUndo: () => void;
}

/**
 * Editor de bloques estilo Scratch: un bloque por estado con color plano propio
 * y reglas encastrables que se leen como oración.
 */
export function BlockEditor({
  program,
  issues,
  stateColors,
  activeStateId,
  activeRuleBlockId,
  allowAuxiliarySymbols,
  undoNotice,
  canUndo,
  canRedo,
  onAddState,
  onUpdateStateName,
  onToggleInitial,
  onToggleFinal,
  onDeleteState,
  onAddRule,
  onUpdateRule,
  onDeleteRule,
  onAddAuxSymbol,
  onRemoveAuxSymbol,
  resetButtonLabel = 'Empezar de cero',
  onResetEmpty,
  onUndo,
  onRedo,
  onDismissUndo,
}: BlockEditorProps) {
  const stateBlockRefs = useRef<Record<string, HTMLElement | null>>({});
  const stateNameInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const pendingFocusStateIdRef = useRef<string | null>(null);

  // Símbolos disponibles de Γ del ejercicio activo (Σ + auxiliares + ƀ).
  const availableGamma = Array.from(
    new Set([
      ...program.inputAlphabet.filter((s) => s !== BLANK_SYMBOL),
      ...program.auxiliarySymbols.filter((s) => s !== BLANK_SYMBOL),
      BLANK_SYMBOL,
    ]),
  );
  const stateNames = program.states.map((s) => s.name.trim()).filter(Boolean);
  const stateIdsSet = new Set(program.states.map((s) => s.id));

  // Al crear un estado nuevo, lo desplazamos a la vista y enfocamos su nombre para editarlo.
  useEffect(() => {
    const targetId = pendingFocusStateIdRef.current;
    if (!targetId) {
      return;
    }
    const blockEl = stateBlockRefs.current[targetId];
    const inputEl = stateNameInputRefs.current[targetId];
    if (!blockEl && !inputEl) {
      return;
    }
    pendingFocusStateIdRef.current = null;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (blockEl && typeof blockEl.scrollIntoView === 'function') {
      blockEl.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
    if (inputEl) {
      inputEl.focus({ preventScroll: true });
      inputEl.select();
    }
  }, [program.states]);

  const handleCreateState = () => {
    const createdId = onAddState();
    pendingFocusStateIdRef.current = createdId;
  };

  const globalIssues = issues.filter((issue) => !issue.stateId);

  return (
    <section className={styles.editorWrap} aria-label="Editor de bloques">
      <div className={styles.toolbar}>
        <div className={styles.toolbarGroup}>
          <button
            type="button"
            className={styles.primaryActionBtn}
            onClick={handleCreateState}
          >
            <IconPlus width={17} height={17} />
            <span>Nuevo estado</span>
          </button>

          {allowAuxiliarySymbols && (
            <AuxSymbolsPopover
              auxiliarySymbols={program.auxiliarySymbols}
              onAddAuxSymbol={onAddAuxSymbol}
              onRemoveAuxSymbol={onRemoveAuxSymbol}
              variant="light"
            />
          )}

          <button
            type="button"
            className={styles.secondaryActionBtn}
            onClick={onResetEmpty}
          >
            {resetButtonLabel}
          </button>
        </div>

        <div className={styles.toolbarGroup}>
          <button
            type="button"
            className={styles.secondaryActionBtn}
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Deshacer"
            title="Deshacer"
          >
            <IconUndo width={16} height={16} />
          </button>
          <button
            type="button"
            className={styles.secondaryActionBtn}
            disabled={!canRedo}
            onClick={onRedo}
            aria-label="Rehacer"
            title="Rehacer"
          >
            <IconRedo width={16} height={16} />
          </button>
        </div>
      </div>

      {undoNotice && (
        <div className={styles.undoBanner} role="status" aria-live="polite">
          <MonoText text={undoNotice.message} extraNames={stateNames} />
          <div className={styles.undoActions}>
            <button type="button" className={styles.undoBtn} onClick={onUndo}>
              <IconUndo width={15} height={15} />
              <span>Deshacer</span>
            </button>
            <button
              type="button"
              className={styles.undoCloseBtn}
              aria-label="Cerrar aviso"
              onClick={onDismissUndo}
            >
              <IconClose width={15} height={15} />
            </button>
          </div>
        </div>
      )}

      {globalIssues.length > 0 && (
        <div className={styles.globalIssues} role="alert">
          {globalIssues.map((issue, idx) => (
            <div
              key={`${issue.code}-${idx}`}
              className={
                issue.severity === 'error'
                  ? styles.issueError
                  : styles.issueWarning
              }
            >
              <MonoText text={issue.message} extraNames={stateNames} />
            </div>
          ))}
        </div>
      )}

      <div className={styles.statesList}>
        {program.states.map((state) => {
          const scheme = stateColors[state.id];
          const isCurrentState = activeStateId === state.id;
          const stateHeaderIssues = issues.filter(
            (issue) => issue.stateId === state.id && !issue.ruleId,
          );

          return (
            <article
              key={state.id}
              ref={(el) => {
                stateBlockRefs.current[state.id] = el;
              }}
              className={`${styles.stateBlock} ${
                isCurrentState ? styles.stateBlockActive : ''
              }`}
              data-state-id={state.id}
              data-state-active={isCurrentState ? 'true' : 'false'}
              style={{ borderColor: scheme?.border ?? '#1F1E1C' }}
            >
              <header
                className={styles.stateHeader}
                style={{
                  backgroundColor: scheme?.bg ?? '#D95D39',
                  color: scheme?.fg ?? '#1F1E1C',
                }}
              >
                <div className={styles.stateNameWrap}>
                  <input
                    ref={(el) => {
                      stateNameInputRefs.current[state.id] = el;
                    }}
                    type="text"
                    className={styles.stateNameInput}
                    value={state.name}
                    aria-label={`Nombre del estado ${state.name || state.id}`}
                    onChange={(event) =>
                      onUpdateStateName(state.id, event.target.value)
                    }
                    spellCheck={false}
                    autoComplete="off"
                  />
                </div>

                <div className={styles.stateControls}>
                  <button
                    type="button"
                    className={styles.flagBtn}
                    aria-pressed={state.isInitial}
                    onClick={() => onToggleInitial(state.id)}
                  >
                    Inicial
                  </button>

                  <button
                    type="button"
                    className={styles.flagBtn}
                    aria-pressed={state.isFinal}
                    onClick={() => onToggleFinal(state.id)}
                  >
                    Final
                  </button>

                  <button
                    type="button"
                    className={styles.deleteStateBtn}
                    aria-label={`Borrar estado ${state.name || state.id}`}
                    onClick={() => onDeleteState(state.id)}
                    title="Borrar estado"
                  >
                    <IconTrash width={16} height={16} />
                  </button>
                </div>
              </header>

              <div
                className={styles.stateBody}
                style={
                  {
                    backgroundColor: scheme?.tint ?? '#FBF0EC',
                    '--notch-bg': scheme?.tint ?? '#FBF0EC',
                  } as CSSProperties
                }
              >
                {stateHeaderIssues.map((issue, idx) => (
                  <div
                    key={`${issue.code}-${idx}`}
                    className={
                      issue.severity === 'error'
                        ? styles.issueError
                        : styles.issueWarning
                    }
                  >
                    <MonoText text={issue.message} extraNames={stateNames} />
                  </div>
                ))}

                {state.rules.length === 0 ? (
                  <p className={styles.emptyRulesNote}>
                    Todavía no hay reglas acá. Sumá una o dejalo vacío si es un estado final.
                  </p>
                ) : (
                  state.rules.map((rule) => {
                    const ruleIssues = issues.filter(
                      (issue) =>
                        issue.stateId === state.id && issue.ruleId === rule.id,
                    );
                    const hasRuleError = ruleIssues.some(
                      (issue) => issue.severity === 'error',
                    );
                    const isActiveRule = activeRuleBlockId === rule.id;
                    const writeSelectValue =
                      rule.write.mode === 'keep'
                        ? '__keep__'
                        : rule.write.symbol;
                    const hasValidTarget = stateIdsSet.has(rule.nextStateId);

                    return (
                      <div
                        key={rule.id}
                        data-rule-id={rule.id}
                        data-rule-active={isActiveRule ? 'true' : 'false'}
                        className={`${styles.rulePiece} ${
                          isActiveRule ? styles.rulePieceActive : ''
                        } ${hasRuleError ? styles.rulePieceError : ''}`}
                      >
                        <div className={styles.ruleSentence}>
                          <span>Si leo</span>
                          <SymbolPickerPopover
                            availableSymbols={availableGamma}
                            selectedSymbols={rule.readSymbols}
                            readOthers={Boolean(rule.readOthers)}
                            onChange={(nextSymbols, nextReadOthers) =>
                              onUpdateRule(state.id, rule.id, (curr) => ({
                                ...curr,
                                readSymbols: nextSymbols,
                                readOthers: nextReadOthers,
                              }))
                            }
                            onAddAuxSymbol={
                              allowAuxiliarySymbols ? onAddAuxSymbol : undefined
                            }
                          />

                          <span className={styles.arrow} aria-hidden="true">
                            →
                          </span>
                          <span>escribo</span>
                          <select
                            className={styles.slotSelect}
                            aria-label="Símbolo a escribir"
                            value={writeSelectValue}
                            onChange={(event) => {
                              const val = event.target.value;
                              onUpdateRule(state.id, rule.id, (curr) => ({
                                ...curr,
                                write:
                                  val === '__keep__'
                                    ? { mode: 'keep' }
                                    : { mode: 'fixed', symbol: val },
                              }));
                            }}
                          >
                            <option value="__keep__">dejar igual</option>
                            {availableGamma.map((sym) => (
                              <option key={sym} value={sym}>
                                {sym}
                              </option>
                            ))}
                          </select>

                          <span className={styles.arrow} aria-hidden="true">
                            →
                          </span>
                          <span>muevo</span>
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
                                aria-pressed={rule.move === mv}
                                onClick={() =>
                                  onUpdateRule(state.id, rule.id, (curr) => ({
                                    ...curr,
                                    move: mv,
                                  }))
                                }
                              >
                                {mv}
                              </button>
                            ))}
                          </div>

                          <span className={styles.arrow} aria-hidden="true">
                            →
                          </span>
                          <span>voy a</span>
                          <select
                            className={styles.slotSelect}
                            aria-label="Estado destino"
                            value={hasValidTarget ? rule.nextStateId : '__missing__'}
                            onChange={(event) => {
                              const nextId = event.target.value;
                              if (nextId === '__missing__') {
                                return;
                              }
                              onUpdateRule(state.id, rule.id, (curr) => ({
                                ...curr,
                                nextStateId: nextId,
                              }));
                            }}
                          >
                            {!hasValidTarget && (
                              <option value="__missing__">
                                (estado borrado)
                              </option>
                            )}
                            {program.states.map((target) => (
                              <option key={target.id} value={target.id}>
                                {target.name.trim() || target.id}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            className={styles.deleteRuleBtn}
                            aria-label="Borrar regla"
                            onClick={() => onDeleteRule(state.id, rule.id)}
                            title="Borrar regla"
                          >
                            <IconTrash width={15} height={15} />
                          </button>
                        </div>

                        {ruleIssues.map((issue, idx) => (
                          <div
                            key={`${issue.code}-${idx}`}
                            className={
                              issue.severity === 'error'
                                ? styles.issueError
                                : styles.issueWarning
                            }
                          >
                            <MonoText
                              text={issue.message}
                              extraNames={stateNames}
                            />
                          </div>
                        ))}
                      </div>
                    );
                  })
                )}

                <button
                  type="button"
                  className={styles.addRuleBtn}
                  onClick={() => onAddRule(state.id)}
                >
                  <IconPlus width={15} height={15} />
                  <span>Agregar regla</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className={styles.statesListFooter}>
        <button
          type="button"
          className={styles.primaryActionBtn}
          onClick={handleCreateState}
        >
          <IconPlus width={17} height={17} />
          <span>Nuevo estado</span>
        </button>
      </div>
    </section>
  );
}
