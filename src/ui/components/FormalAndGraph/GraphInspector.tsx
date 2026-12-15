import type {
  TMBlockProgram,
  TMRuleBlock,
  TMStateBlock,
} from '../../../engine/automata/tm/types';
import type { HeadMove, ValidationIssue } from '../../../engine/core/types';
import { SymbolPickerPopover } from '../BlockEditor/SymbolPickerPopover';
import { IconClose, IconTrash } from '../Icons';
import { MonoText } from '../MonoText';
import styles from './FormalAndGraph.module.css';

const MOVES: HeadMove[] = ['I', 'D', 'P'];

export type GraphSelection =
  | { kind: 'node'; stateId: string }
  | { kind: 'edge'; fromStateId: string; toStateId: string }
  | null;

interface GraphInspectorProps {
  selection: GraphSelection;
  program: TMBlockProgram;
  issues: ValidationIssue[];
  availableGamma: string[];
  stateNames: string[];
  onClose: () => void;
  onRenameState: (stateId: string, name: string) => void;
  onToggleInitial: (stateId: string) => void;
  onToggleFinal: (stateId: string) => void;
  onDeleteState: (stateId: string) => void;
  onUpdateRule: (
    stateId: string,
    ruleId: string,
    updater: (rule: TMRuleBlock) => TMRuleBlock,
  ) => void;
  onDeleteRule: (stateId: string, ruleId: string) => void;
  onDeleteEdgeRules: (fromStateId: string, toStateId: string) => void;
}

/**
 * Panel inspector del nodo o arista seleccionada en el grafo.
 * Edita directamente sobre el mismo programa de bloques.
 */
export function GraphInspector({
  selection,
  program,
  issues,
  availableGamma,
  stateNames,
  onClose,
  onRenameState,
  onToggleInitial,
  onToggleFinal,
  onDeleteState,
  onUpdateRule,
  onDeleteRule,
  onDeleteEdgeRules,
}: GraphInspectorProps) {
  if (!selection) {
    return null;
  }

  if (selection.kind === 'node') {
    const state: TMStateBlock | undefined = program.states.find(
      (st) => st.id === selection.stateId,
    );
    if (!state) {
      return null;
    }
    const stateIssues = issues.filter(
      (issue) => issue.stateId === state.id && !issue.ruleId,
    );

    return (
      <aside className={styles.inspector} aria-label="Inspector de estado">
        <div className={styles.inspectorHead}>
          <h3 className={styles.inspectorTitle}>
            Estado <span className={styles.monoInline}>{state.name || state.id}</span>
          </h3>
          <button
            type="button"
            className={styles.inspectorClose}
            aria-label="Cerrar inspector"
            onClick={onClose}
          >
            <IconClose width={16} height={16} />
          </button>
        </div>

        <div className={styles.inspectorRow}>
          <label htmlFor="inspector-state-name" className={styles.dialogLabel}>
            Nombre
          </label>
          <input
            id="inspector-state-name"
            type="text"
            className={styles.inspectorInput}
            value={state.name}
            onChange={(event) => onRenameState(state.id, event.target.value)}
            spellCheck={false}
            autoComplete="off"
          />
        </div>

        <div className={styles.inspectorFlags}>
          <button
            type="button"
            className={styles.flagToggle}
            aria-pressed={state.isInitial}
            onClick={() => onToggleInitial(state.id)}
          >
            Inicial (q0)
          </button>
          <button
            type="button"
            className={styles.flagToggle}
            aria-pressed={state.isFinal}
            onClick={() => onToggleFinal(state.id)}
          >
            Final (∈ F)
          </button>
        </div>

        {stateIssues.map((issue, idx) => (
          <div key={`${issue.code}-${idx}`} className={styles.inspectorError}>
            <MonoText text={issue.message} extraNames={stateNames} />
          </div>
        ))}

        <button
          type="button"
          className={styles.dangerBtn}
          onClick={() => {
            onDeleteState(state.id);
            onClose();
          }}
        >
          <IconTrash width={15} height={15} />
          <span>Borrar estado</span>
        </button>
      </aside>
    );
  }

  const fromState = program.states.find((st) => st.id === selection.fromStateId);
  const toState = program.states.find((st) => st.id === selection.toStateId);
  if (!fromState || !toState) {
    return null;
  }

  const edgeRules = fromState.rules.filter(
    (rule) => rule.nextStateId === toState.id,
  );
  const fromLabel = fromState.name.trim() || fromState.id;
  const toLabel = toState.name.trim() || toState.id;

  return (
    <aside className={styles.inspector} aria-label="Inspector de arista">
      <div className={styles.inspectorHead}>
        <h3 className={styles.inspectorTitle}>
          Arista <span className={styles.monoInline}>{fromLabel}</span> →{' '}
          <span className={styles.monoInline}>{toLabel}</span>
        </h3>
        <button
          type="button"
          className={styles.inspectorClose}
          aria-label="Cerrar inspector"
          onClick={onClose}
        >
          <IconClose width={16} height={16} />
        </button>
      </div>

      {edgeRules.length === 0 ? (
        <p className={styles.inspectorEmpty}>
          No quedaron reglas en esta arista.
        </p>
      ) : (
        <div className={styles.inspectorRules}>
          {edgeRules.map((rule) => {
            const ruleIssues = issues.filter(
              (issue) =>
                issue.stateId === fromState.id && issue.ruleId === rule.id,
            );
            const writeValue =
              rule.write.mode === 'keep' ? '__keep__' : rule.write.symbol;

            return (
              <div key={rule.id} className={styles.inspectorRuleCard}>
                <div className={styles.inspectorRuleLine}>
                  <span>Leo</span>
                  <SymbolPickerPopover
                    availableSymbols={availableGamma}
                    selectedSymbols={rule.readSymbols}
                    readOthers={Boolean(rule.readOthers)}
                    onChange={(nextSymbols, nextOthers) =>
                      onUpdateRule(fromState.id, rule.id, (curr) => ({
                        ...curr,
                        readSymbols: nextSymbols,
                        readOthers: nextOthers,
                      }))
                    }
                  />

                  <span>Escribo</span>
                  <select
                    className={styles.inspectorSelect}
                    aria-label="Símbolo a escribir en la regla"
                    value={writeValue}
                    onChange={(event) => {
                      const val = event.target.value;
                      onUpdateRule(fromState.id, rule.id, (curr) => ({
                        ...curr,
                        write:
                          val === '__keep__'
                            ? { mode: 'keep' }
                            : { mode: 'fixed', symbol: val },
                      }));
                    }}
                  >
                    <option value="__keep__">igual</option>
                    {availableGamma.map((sym) => (
                      <option key={sym} value={sym}>
                        {sym}
                      </option>
                    ))}
                  </select>

                  <span>Muevo</span>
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
                          onUpdateRule(fromState.id, rule.id, (curr) => ({
                            ...curr,
                            move: mv,
                          }))
                        }
                      >
                        {mv}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className={styles.inspectorDeleteRule}
                    aria-label="Borrar regla de la arista"
                    onClick={() => onDeleteRule(fromState.id, rule.id)}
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
                    <MonoText text={issue.message} extraNames={stateNames} />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {edgeRules.length > 0 && (
        <button
          type="button"
          className={styles.dangerBtn}
          onClick={() => {
            onDeleteEdgeRules(fromState.id, toState.id);
            onClose();
          }}
        >
          <IconTrash width={15} height={15} />
          <span>Borrar todas las reglas de esta arista</span>
        </button>
      )}
    </aside>
  );
}
