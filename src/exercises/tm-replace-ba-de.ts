import type { TMCatalogExercise } from './types';

/**
 * Ejercicio 1 principal:
 * Sustituir todas las ocurrencias de "BA" por "FG" y de "DE" por "HI"
 * sobre Σ = {A, B, C, D, E, F, G, H, I}.
 */
export const tmReplaceBaDeExercise: TMCatalogExercise = {
  id: 'tm-replace-ba-de',
  difficulty: 'desafio',
  title: 'Ejercicio 1: Sustituir BA → FG y DE → HI',
  statement:
    'Construí una Máquina de Turing determinista sobre Σ = {A, B, C, D, E, F, G, H, I} que recorra la cinta y sustituya cada subcadena "BA" por "FG" y cada subcadena "DE" por "HI".',
  hint: 'Pensá en estados de memoria: "acabo de ver B" y "acabo de ver D". Si estabas esperando "A" tras ver "B" y aparece "D", no pierdas la "D" porque puede empezar "DE". Cuando completes "BA" o "DE", volvé una celda a la izquierda (I) para reemplazar la primera letra.',
  sigma: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
  allowAuxiliarySymbols: true,
  defaultTapeInput: 'CFHBAAGDE',
  testCases: [
    {
      id: 'ex1-catedra',
      label: 'Caso de cátedra: ƀCFHBAAGDEƀ → ƀCFHFGAGHIƀ',
      input: 'CFHBAAGDE',
      expectedAccepted: true,
      expectedTapeOutput: 'CFHFGAGHI',
    },
    {
      id: 'ex1-bba',
      label: 'Prefijos pegados (B): ƀBBAƀ → ƀBFGƀ',
      input: 'BBA',
      expectedAccepted: true,
      expectedTapeOutput: 'BFG',
    },
    {
      id: 'ex1-dde',
      label: 'Prefijos pegados (D): ƀDDEƀ → ƀDHIƀ',
      input: 'DDE',
      expectedAccepted: true,
      expectedTapeOutput: 'DHI',
    },
    {
      id: 'ex1-bde',
      label: 'Cruce B seguido de DE: ƀBDEƀ → ƀBHIƀ',
      input: 'BDE',
      expectedAccepted: true,
      expectedTapeOutput: 'BHI',
    },
    {
      id: 'ex1-dba',
      label: 'Cruce D seguido de BA: ƀDBAƀ → ƀDFGƀ',
      input: 'DBA',
      expectedAccepted: true,
      expectedTapeOutput: 'DFG',
    },
    {
      id: 'ex1-bade',
      label: 'Patrones consecutivos BA+DE: ƀBADEƀ → ƀFGHIƀ',
      input: 'BADE',
      expectedAccepted: true,
      expectedTapeOutput: 'FGHI',
    },
    {
      id: 'ex1-deba',
      label: 'Patrones consecutivos DE+BA: ƀDEBAƀ → ƀHIFGƀ',
      input: 'DEBA',
      expectedAccepted: true,
      expectedTapeOutput: 'HIFG',
    },
    {
      id: 'ex1-cab',
      label: 'Prefijo incompleto al final (B): ƀCABƀ → ƀCABƀ',
      input: 'CAB',
      expectedAccepted: true,
      expectedTapeOutput: 'CAB',
    },
    {
      id: 'ex1-cad',
      label: 'Prefijo incompleto al final (D): ƀCADƀ → ƀCADƀ',
      input: 'CAD',
      expectedAccepted: true,
      expectedTapeOutput: 'CAD',
    },
    {
      id: 'ex1-no-match',
      label: 'Sin reemplazos: ƀACFIƀ → ƀACFIƀ',
      input: 'ACFI',
      expectedAccepted: true,
      expectedTapeOutput: 'ACFI',
    },
    {
      id: 'ex1-empty',
      label: 'Cadena vacía: ƀƀ → ƀƀ',
      input: '',
      expectedAccepted: true,
      expectedTapeOutput: '',
    },
  ],
};
