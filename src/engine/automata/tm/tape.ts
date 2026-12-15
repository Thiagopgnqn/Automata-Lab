import { BLANK_SYMBOL } from '../../core/types';
import type { TMTape } from './types';

/** Celda serializada para mostrar una ventana ordenada de la cinta. */
export interface VisibleTapeCell {
  index: number;
  symbol: string;
  isHead: boolean;
}

/**
 * Crea una cinta infinita inicializada con `input`.
 * Por defecto el cabezal arranca sobre el primer símbolo no blanco (índice 0),
 * o sobre `ƀ` en el índice 0 cuando la entrada es vacía.
 */
export function createTape(
  input: string,
  initialHeadOffset = 0,
): { tape: TMTape; initialHeadIndex: number } {
  const symbols = Array.from(input);
  const cells: Record<number, string> = {};

  symbols.forEach((symbol, index) => {
    if (symbol !== BLANK_SYMBOL) {
      cells[index] = symbol;
    }
  });

  const initialHeadIndex = initialHeadOffset;
  const lastContentIndex = symbols.length > 0 ? symbols.length - 1 : 0;

  return {
    tape: {
      cells,
      minVisitedIndex: Math.min(0, initialHeadIndex),
      maxVisitedIndex: Math.max(lastContentIndex, initialHeadIndex),
    },
    initialHeadIndex,
  };
}

/** Lee el símbolo de la posición `index` (si no fue escrita, vale `ƀ`). */
export function readTapeCell(tape: TMTape, index: number): string {
  return tape.cells[index] ?? BLANK_SYMBOL;
}

/**
 * Devuelve una nueva cinta inmutable tras escribir `symbol` en `index`
 * y mover el cabezal a `nextHeadIndex`.
 */
export function writeTapeCell(
  tape: TMTape,
  index: number,
  symbol: string,
  nextHeadIndex: number,
): TMTape {
  const nextCells: Record<number, string> = { ...tape.cells };

  if (symbol === BLANK_SYMBOL) {
    delete nextCells[index];
  } else {
    nextCells[index] = symbol;
  }

  return {
    cells: nextCells,
    minVisitedIndex: Math.min(tape.minVisitedIndex, index, nextHeadIndex),
    maxVisitedIndex: Math.max(tape.maxVisitedIndex, index, nextHeadIndex),
  };
}

/**
 * Extrae el contenido útil de la cinta ignorando los blancos `ƀ` sobrantes en ambos bordes,
 * pero preservando cualquier `ƀ` interno que quede entre símbolos no blancos.
 */
export function extractTrimmedTapeString(tape: TMTape): string {
  const nonBlankIndices = Object.entries(tape.cells)
    .filter(([, symbol]) => symbol !== BLANK_SYMBOL)
    .map(([rawIndex]) => Number(rawIndex));

  if (nonBlankIndices.length === 0) {
    return '';
  }

  const minIndex = Math.min(...nonBlankIndices);
  const maxIndex = Math.max(...nonBlankIndices);
  let output = '';

  for (let i = minIndex; i <= maxIndex; i += 1) {
    output += tape.cells[i] ?? BLANK_SYMBOL;
  }

  return output;
}

/** Envuelve un contenido de cinta con blancos visibles `ƀ` en ambos extremos. */
export function formatTapeWithBlanks(content: string): string {
  return `${BLANK_SYMBOL}${content}${BLANK_SYMBOL}`;
}

/** Genera la ventana ordenada de celdas visibles alrededor de lo visitado y el cabezal. */
export function getVisibleTapeCells(
  tape: TMTape,
  headIndex: number,
  padding = 1,
): VisibleTapeCell[] {
  const nonBlankIndices = Object.keys(tape.cells).map(Number);
  const start =
    Math.min(
      tape.minVisitedIndex,
      headIndex,
      ...(nonBlankIndices.length > 0 ? nonBlankIndices : [headIndex]),
    ) - padding;
  const end =
    Math.max(
      tape.maxVisitedIndex,
      headIndex,
      ...(nonBlankIndices.length > 0 ? nonBlankIndices : [headIndex]),
    ) + padding;

  const visible: VisibleTapeCell[] = [];
  for (let index = start; index <= end; index += 1) {
    visible.push({
      index,
      symbol: readTapeCell(tape, index),
      isHead: index === headIndex,
    });
  }
  return visible;
}
