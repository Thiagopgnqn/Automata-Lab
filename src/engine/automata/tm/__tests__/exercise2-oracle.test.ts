import { describe, expect, it } from 'vitest';
import { tmFinalCopiarOrdenarExercise } from '../../../../exercises/tm-final-copiar-ordenar';

/**
 * Oráculo puro derivado directamente de la consigna del Ejercicio 2 (final):
 * - Entrada: w* con w ∈ {1, 2}+ (al menos un símbolo antes del asterisco).
 * - Si el último símbolo de w es '1': w* + (w ordenada ascendentemente).
 * - Si el último símbolo de w es '2': reemplazar cada '1' de w por 'A' y dejar '*'.
 */
function oracleEjercicio2(input: string): string {
  const starIdx = input.indexOf('*');
  if (starIdx === -1) {
    throw new Error(`Entrada sin asterisco: ${input}`);
  }
  const w = input.slice(0, starIdx);
  const rest = input.slice(starIdx + 1);
  if (w.length === 0) {
    throw new Error(`Entrada sin dígitos antes de '*': ${input}`);
  }

  const lastSymbol = w[w.length - 1];
  if (lastSymbol === '1') {
    const sorted = Array.from(w).sort().join('');
    return `${w}*${sorted}${rest}`;
  }
  if (lastSymbol === '2') {
    const replaced = w.replace(/1/g, 'A');
    return `${replaced}*${rest}`;
  }
  throw new Error(`Símbolo inesperado en w: ${lastSymbol}`);
}

describe('Oráculo del Ejercicio 2 (final): copiar ordenado o reemplazar', () => {
  it('verifica que los 11 casos del Ejercicio 2 coinciden con el oráculo y tienen ifFails', () => {
    expect(tmFinalCopiarOrdenarExercise.sigma).toEqual(['1', '2', '*']);
    expect(tmFinalCopiarOrdenarExercise.allowAuxiliarySymbols).toBe(true);
    expect(tmFinalCopiarOrdenarExercise.testCases).toHaveLength(11);

    for (const testCase of tmFinalCopiarOrdenarExercise.testCases) {
      expect(testCase.input).not.toBe('*');
      expect(testCase.expectedAccepted).toBe(true);
      expect(testCase.expectedTapeOutput).toBe(oracleEjercicio2(testCase.input));
      expect(testCase.ifFails && testCase.ifFails.trim().length > 0).toBe(true);
    }
  });
});
