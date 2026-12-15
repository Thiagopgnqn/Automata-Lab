import { useState } from 'react';
import { buildTMFormalDefinition } from '../../../engine/automata/tm/formal';
import type {
  CompiledTM,
  TMCompiledTransition,
} from '../../../engine/automata/tm/types';
import { IconCopy, IconDownload } from '../Icons';
import styles from './FormalAndGraph.module.css';

interface FormalDefinitionPanelProps {
  compiled: CompiledTM | null;
  activeTransition: TMCompiledTransition | null;
  onExportSvg: () => void;
  onExportPng: () => void;
}

/**
 * Definición formal viva `MT = (Q, Σ, Γ, δ, q0, F, ƀ)` + tabla accesible de `δ`
 * y acciones de copiado y exportación en SVG / PNG.
 */
export function FormalDefinitionPanel({
  compiled,
  activeTransition,
  onExportSvg,
  onExportPng,
}: FormalDefinitionPanelProps) {
  const [copied, setCopied] = useState(false);

  const formal = compiled ? buildTMFormalDefinition(compiled) : null;

  const handleCopy = async () => {
    if (!formal) {
      return;
    }
    try {
      await navigator.clipboard.writeText(formal.formattedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      className={styles.formalSection}
      aria-label="Definición formal de la Máquina de Turing"
    >
      <div className={styles.formalHeader}>
        <h3 className={styles.formalTitle}>MT = (Q, Σ, Γ, δ, q0, F, ƀ)</h3>

        <div className={styles.exportActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            disabled={!formal}
            onClick={() => void handleCopy()}
          >
            <IconCopy width={15} height={15} />
            <span>{copied ? 'Copiada' : 'Copiar definición'}</span>
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={onExportSvg}
          >
            <IconDownload width={15} height={15} />
            <span>Descargar SVG</span>
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={onExportPng}
          >
            <IconDownload width={15} height={15} />
            <span>Descargar PNG</span>
          </button>
        </div>
      </div>

      {!formal ? (
        <p className={styles.formalEmpty}>
          Corregí los errores del programa para ver la definición formal completa de δ.
        </p>
      ) : (
        <div className={styles.formalBody}>
          <dl className={styles.tupleGrid}>
            <div className={styles.tupleRow}>
              <dt>Q</dt>
              <dd>{`{${formal.Q.join(', ')}}`}</dd>
            </div>
            <div className={styles.tupleRow}>
              <dt>Σ</dt>
              <dd>{`{${formal.sigma.join(', ')}}`}</dd>
            </div>
            <div className={styles.tupleRow}>
              <dt>Γ</dt>
              <dd>{`{${formal.gamma.join(', ')}}`}</dd>
            </div>
            <div className={styles.tupleRow}>
              <dt>q0</dt>
              <dd>{formal.q0}</dd>
            </div>
            <div className={styles.tupleRow}>
              <dt>F</dt>
              <dd>{formal.F.length > 0 ? `{${formal.F.join(', ')}}` : '∅'}</dd>
            </div>
            <div className={styles.tupleRow}>
              <dt>Blanco</dt>
              <dd>{formal.blank}</dd>
            </div>
          </dl>

          <div className={styles.deltaTableWrap}>
            <table className={styles.deltaTable}>
              <caption>
                Función de transición δ ({formal.delta.length}{' '}
                {formal.delta.length === 1 ? 'transición' : 'transiciones'})
              </caption>
              <thead>
                <tr>
                  <th scope="col">Estado</th>
                  <th scope="col">Lee</th>
                  <th scope="col">Escribe</th>
                  <th scope="col">Mueve</th>
                  <th scope="col">Pasa a</th>
                  <th scope="col">Etiqueta</th>
                </tr>
              </thead>
              <tbody>
                {formal.delta.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={styles.deltaEmptyCell}>
                      Todavía no hay transiciones definidas en δ.
                    </td>
                  </tr>
                ) : (
                  formal.delta.map((row) => {
                    const isActive =
                      activeTransition !== null &&
                      activeTransition.readSymbol === row.readSymbol &&
                      activeTransition.label === row.label &&
                      compiled?.Q.find((q) => q.id === activeTransition.fromStateId)
                        ?.name === row.fromState;

                    return (
                      <tr
                        key={`${row.fromState}-${row.readSymbol}`}
                        className={isActive ? styles.deltaRowActive : undefined}
                      >
                        <td>{row.fromState}</td>
                        <td>{row.readSymbol}</td>
                        <td>{row.writeSymbol}</td>
                        <td>{row.move}</td>
                        <td>{row.toState}</td>
                        <td>{row.label}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
