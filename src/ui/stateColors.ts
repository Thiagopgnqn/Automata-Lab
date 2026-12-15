import type { TMStateBlock } from '../engine/automata/tm/types';

export interface StateColorScheme {
  id: string;
  name: string;
  bg: string;
  fg: string;
  tint: string;
  border: string;
}

/**
 * Paleta plana de 6 colores para bloques de estado estilo Scratch.
 * Cada par (bg, fg) supera contraste WCAG AA.
 */
export const STATE_COLOR_PALETTE: StateColorScheme[] = [
  {
    id: 'terracota',
    name: 'Terracota',
    bg: '#D95D39',
    fg: '#1F1E1C',
    tint: '#FBF0EC',
    border: '#B44423',
  },
  {
    id: 'mostaza',
    name: 'Mostaza',
    bg: '#C9971C',
    fg: '#1F1E1C',
    tint: '#FAF3DF',
    border: '#9C730E',
  },
  {
    id: 'verde-azulado',
    name: 'Verde azulado',
    bg: '#1E7A74',
    fg: '#FFFFFF',
    tint: '#E9F4F3',
    border: '#145854',
  },
  {
    id: 'azul',
    name: 'Azul',
    bg: '#2B5B8A',
    fg: '#FFFFFF',
    tint: '#EAF0F6',
    border: '#1D4164',
  },
  {
    id: 'rosa',
    name: 'Rosa',
    bg: '#C44569',
    fg: '#FFFFFF',
    tint: '#FAECF0',
    border: '#99304E',
  },
  {
    id: 'violeta',
    name: 'Violeta',
    bg: '#6D4C9E',
    fg: '#FFFFFF',
    tint: '#F0ECF7',
    border: '#4F3477',
  },
];

/** Devuelve el color correspondiente al índice del estado dentro del programa. */
export function getStateColorByIndex(index: number): StateColorScheme {
  const safeIndex = ((index % STATE_COLOR_PALETTE.length) + STATE_COLOR_PALETTE.length) %
    STATE_COLOR_PALETTE.length;
  return STATE_COLOR_PALETTE[safeIndex];
}

/** Construye un mapa stateId -> esquema de color según el orden actual de los bloques. */
export function buildStateColorMap(
  states: TMStateBlock[],
): Record<string, StateColorScheme> {
  const map: Record<string, StateColorScheme> = {};
  states.forEach((state, index) => {
    map[state.id] = getStateColorByIndex(index);
  });
  return map;
}
