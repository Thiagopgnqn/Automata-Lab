import type {
  TMBlockProgram,
  TMStateBlock,
} from '../../../engine/automata/tm/types';
import type { ValidationIssue } from '../../../engine/core/types';
import { IconClose, IconTrash } from '../Icons';
import { MonoText } from '../MonoText';
import styles from './FormalAndGraph.module.css';

export type GraphSelection =
  | { kind: 'node'; stateId: string }
  | { kind: 'edge'; fromStateId: string; toStateId: string }
  | null;

interface GraphInspectorProps {
  selection: GraphSelection;
  program: TMBlockProgram;
  issues: ValidationIssue[];
  stateNames: string[];
  onClose: () => void;
  onRenameState: (stateId: string, name: string) => void;
  onToggleInitial: (stateId: string) => void;
  onToggleFinal: (stateId: string) => void;
  onDeleteState: (stateId: string) => void;
}

/**
 * Panel inspector del nodo seleccionado en el grafo.
 * Las aristas se editan arriba con TransitionPopover en la misma posición de creación.
 */
export function GraphInspector({
  selection,
  program,
  issues,
  stateNames,
  onClose,
  onRenameState,
  onToggleInitial,
  onToggleFinal,
  onDeleteState,
}: GraphInspectorProps) {
  if (!selection || selection.kind !== 'node') {
    return null;
  }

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
