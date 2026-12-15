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
      ifFails:
        'Caso de cátedra con ambos reemplazos: revisá que sustituyas tanto BA por FG como DE por HI sin saltear el segundo patrón.',
    },
    {
      id: 'ex1-bba',
      label: 'Prefijos pegados (B): ƀBBAƀ → ƀBFGƀ',
      input: 'BBA',
      expectedAccepted: true,
      expectedTapeOutput: 'BFG',
      ifFails:
        'Dos B seguidas antes de la A: cuando ya viste B y vuelve a venir otra B, seguís teniendo una B fresca lista para formar BA.',
    },
    {
      id: 'ex1-dde',
      label: 'Prefijos pegados (D): ƀDDEƀ → ƀDHIƀ',
      input: 'DDE',
      expectedAccepted: true,
      expectedTapeOutput: 'DHI',
      ifFails:
        'Dos D seguidas antes de la E: si ya viste D y leés otra D, no vuelvas al inicio porque esa nueva D puede empezar DE.',
    },
    {
      id: 'ex1-bde',
      label: 'Cruce B seguido de DE: ƀBDEƀ → ƀBHIƀ',
      input: 'BDE',
      expectedAccepted: true,
      expectedTapeOutput: 'BHI',
      ifFails:
        'Cruce B seguido de DE: si estabas esperando A tras ver B y aparece D, no descartes esa D porque arranca DE.',
    },
    {
      id: 'ex1-dba',
      label: 'Cruce D seguido de BA: ƀDBAƀ → ƀDFGƀ',
      input: 'DBA',
      expectedAccepted: true,
      expectedTapeOutput: 'DFG',
      ifFails:
        'Cruce D seguido de BA: si estabas esperando E tras ver D y aparece B, pasá a recordar esa B para no perder BA.',
    },
    {
      id: 'ex1-bade',
      label: 'Patrones consecutivos BA+DE: ƀBADEƀ → ƀFGHIƀ',
      input: 'BADE',
      expectedAccepted: true,
      expectedTapeOutput: 'FGHI',
      ifFails:
        'BA pegado a DE: fijate dónde queda el cabezal después de corregir el primer par para que no se saltee la D siguiente.',
    },
    {
      id: 'ex1-deba',
      label: 'Patrones consecutivos DE+BA: ƀDEBAƀ → ƀHIFGƀ',
      input: 'DEBA',
      expectedAccepted: true,
      expectedTapeOutput: 'HIFG',
      ifFails:
        'DE pegado a BA: después de reescribir HI, el cabezal tiene que avanzar parado sobre el siguiente símbolo sin comerse la B.',
    },
    {
      id: 'ex1-cab',
      label: 'Prefijo incompleto al final (B): ƀCABƀ → ƀCABƀ',
      input: 'CAB',
      expectedAccepted: true,
      expectedTapeOutput: 'CAB',
      ifFails:
        'Termina con B suelta antes del blanco ƀ: revisá que el estado que recuerda B también acepte al leer ƀ.',
    },
    {
      id: 'ex1-cad',
      label: 'Prefijo incompleto al final (D): ƀCADƀ → ƀCADƀ',
      input: 'CAD',
      expectedAccepted: true,
      expectedTapeOutput: 'CAD',
      ifFails:
        'Termina con D suelta antes del blanco ƀ: asegurate de tener transición hacia un estado final al leer ƀ desde el estado de D.',
    },
    {
      id: 'ex1-no-match',
      label: 'Sin reemplazos: ƀACFIƀ → ƀACFIƀ',
      input: 'ACFI',
      expectedAccepted: true,
      expectedTapeOutput: 'ACFI',
      ifFails:
        'Sin ninguna coincidencia: todos los demás símbolos tienen que quedar iguales hasta llegar al ƀ final.',
    },
    {
      id: 'ex1-empty',
      label: 'Cadena vacía: ƀƀ → ƀƀ',
      input: '',
      expectedAccepted: true,
      expectedTapeOutput: '',
      ifFails:
        'Entrada vacía (el cabezal arranca directo en ƀ): verificá si q0 acepta cuando lee ƀ de entrada.',
    },
  ],
};
