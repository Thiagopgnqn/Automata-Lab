import type { MascotMood } from '../../hooks/useMascotMood';
import { Mascot } from './Mascot';
import styles from './MascotSheet.module.css';

interface ExpressionSample {
  mood: MascotMood;
  label: string;
  stateName: string;
  bubble: string;
}

const EXPRESSIONS: ExpressionSample[] = [
  {
    mood: 'idle',
    label: 'Reposo (parpadea)',
    stateName: 'q0',
    bubble: '¡Listo! Dale Play o avanzá paso a paso.',
  },
  {
    mood: 'reading',
    label: 'Leyendo celda',
    stateName: 'q0',
    bubble: 'Miro qué hay bajo el cabezal.',
  },
  {
    mood: 'moving-left',
    label: 'Moviéndose a izquierda (I)',
    stateName: 'q_poner_F',
    bubble: 'Leí A, escribo G y voy a la izquierda',
  },
  {
    mood: 'moving-right',
    label: 'Moviéndose a derecha (D)',
    stateName: 'q_vio_B',
    bubble: 'Leí B y voy a la derecha',
  },
  {
    mood: 'moving-stay',
    label: 'Quieto en la celda (P)',
    stateName: 'q_fin',
    bubble: 'Leí ƀ y me quedo acá',
  },
  {
    mood: 'writing',
    label: 'Escribiendo símbolo',
    stateName: 'q_poner_F',
    bubble: 'Leí B, escribo F y voy a la derecha',
  },
  {
    mood: 'accepted',
    label: 'Aceptó',
    stateName: 'q_fin',
    bubble: '¡Listo, acepté!',
  },
  {
    mood: 'rejected',
    label: 'Rechazó / se trabó',
    stateName: 'q1',
    bubble: 'Uy, no sé qué hacer con (q1, D)',
  },
  {
    mood: 'limit',
    label: 'Límite de 500 pasos',
    stateName: 'q0',
    bubble: '¿Seguimos?',
  },
];

/** Vista solo para desarrollo accesible en #mascota con todas las poses de Cabi. */
export function MascotSheet() {
  return (
    <main className={styles.sheet}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <h1 className={styles.title}>CABI — HOJA DE EXPRESIONES</h1>
          <a
            href="#top"
            className={styles.backLink}
            onClick={(event) => {
              event.preventDefault();
              window.history.replaceState(
                null,
                '',
                window.location.pathname + window.location.search,
              );
              window.dispatchEvent(new HashChangeEvent('hashchange'));
            }}
          >
            Volver a Automata Lab
          </a>
        </header>

        <div className={styles.grid}>
          {EXPRESSIONS.map((item) => (
            <article key={item.mood} className={styles.card}>
              <div className={styles.bubble}>{item.bubble}</div>
              <Mascot mood={item.mood} stateName={item.stateName} />
              <div className={styles.meta}>
                <h2 className={styles.name}>{item.label}</h2>
                <span className={styles.code}>mood: {item.mood}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
