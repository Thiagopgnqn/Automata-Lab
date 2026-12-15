import type { TMCatalogExercise } from './types';

/** Ejercicio corto de calentamiento para familiarizarse con los bloques. */
export const tmWarmupExercise: TMCatalogExercise = {
  id: 'tm-warmup-flip-ab',
  difficulty: 'calentamiento',
  title: 'Calentamiento: Invertir A y B',
  statement:
    'Construí una Máquina de Turing sobre Σ = {A, B} que recorra la cinta de izquierda a derecha cambiando cada A por B y cada B por A hasta encontrar el blanco ƀ.',
  hint: 'Podés resolverlo con 2 estados: uno que recorre y reemplaza A↔B moviéndose a la derecha (D), y un estado final ∈ F al leer ƀ.',
  sigma: ['A', 'B'],
  allowAuxiliarySymbols: true,
  defaultTapeInput: 'ABBA',
  testCases: [
    {
      id: 'warmup-abba',
      label: 'Caso base ƀABBAƀ → ƀBAABƀ',
      input: 'ABBA',
      expectedAccepted: true,
      expectedTapeOutput: 'BAAB',
    },
    {
      id: 'warmup-aaa',
      label: 'Todas A: ƀAAAƀ → ƀBBBƀ',
      input: 'AAA',
      expectedAccepted: true,
      expectedTapeOutput: 'BBB',
    },
    {
      id: 'warmup-single-b',
      label: 'Un símbolo: ƀBƀ → ƀAƀ',
      input: 'B',
      expectedAccepted: true,
      expectedTapeOutput: 'A',
    },
    {
      id: 'warmup-empty',
      label: 'Cadena vacía: ƀƀ → ƀƀ',
      input: '',
      expectedAccepted: true,
      expectedTapeOutput: '',
    },
  ],
};
