import { describe, expect, it } from 'vitest';
import { BLANK_SYMBOL } from '../../../core/types';
import {
  createTape,
  extractTrimmedTapeString,
  formatTapeWithBlanks,
  getVisibleTapeCells,
  readTapeCell,
  writeTapeCell,
} from '../tape';

describe('Cinta infinita de Máquina de Turing (tape.ts)', () => {
  it('ubica el cabezal en el primer símbolo no blanco por defecto', () => {
    const { tape, initialHeadIndex } = createTape('CFHBAAGDE');

    expect(initialHeadIndex).toBe(0);
    expect(readTapeCell(tape, initialHeadIndex)).toBe('C');
    expect(readTapeCell(tape, -1)).toBe(BLANK_SYMBOL);
    expect(readTapeCell(tape, 9)).toBe(BLANK_SYMBOL);
  });

  it('ubica el cabezal sobre ƀ cuando la entrada es vacía', () => {
    const { tape, initialHeadIndex } = createTape('');

    expect(initialHeadIndex).toBe(0);
    expect(readTapeCell(tape, 0)).toBe(BLANK_SYMBOL);
    expect(extractTrimmedTapeString(tape)).toBe('');
    expect(formatTapeWithBlanks('')).toBe(`${BLANK_SYMBOL}${BLANK_SYMBOL}`);
  });

  it('permite configurar otro offset inicial cuando un ejercicio lo necesita', () => {
    const { tape, initialHeadIndex } = createTape('ABC', -1);

    expect(initialHeadIndex).toBe(-1);
    expect(readTapeCell(tape, initialHeadIndex)).toBe(BLANK_SYMBOL);
    expect(readTapeCell(tape, 0)).toBe('A');
  });

  it('se expande dinámicamente hacia índices negativos y positivos sin mutar la cinta previa', () => {
    const { tape } = createTape('A');
    const tapeLeft = writeTapeCell(tape, -3, 'X', -3);
    const tapeRight = writeTapeCell(tapeLeft, 4, 'Y', 4);

    expect(readTapeCell(tape, -3)).toBe(BLANK_SYMBOL);
    expect(readTapeCell(tapeRight, -3)).toBe('X');
    expect(readTapeCell(tapeRight, 0)).toBe('A');
    expect(readTapeCell(tapeRight, 4)).toBe('Y');

    const erased = writeTapeCell(tapeRight, -3, BLANK_SYMBOL, 0);
    expect(readTapeCell(erased, -3)).toBe(BLANK_SYMBOL);
    expect(erased.cells[-3]).toBeUndefined();
  });

  it('recorta blancos sobrantes en los bordes pero preserva blancos internos', () => {
    const { tape } = createTape('A');
    const withGap = writeTapeCell(tape, 2, 'B', 2);
    const withLeadingBlank = writeTapeCell(withGap, -2, BLANK_SYMBOL, -2);

    expect(extractTrimmedTapeString(withLeadingBlank)).toBe(`A${BLANK_SYMBOL}B`);
    expect(formatTapeWithBlanks('CFHBAAGDE')).toBe(
      `${BLANK_SYMBOL}CFHBAAGDE${BLANK_SYMBOL}`,
    );

    const visible = getVisibleTapeCells(withLeadingBlank, 2, 1);
    expect(visible[0].symbol).toBe(BLANK_SYMBOL);
    expect(visible.some((cell) => cell.index === 2 && cell.isHead)).toBe(true);
  });
});
