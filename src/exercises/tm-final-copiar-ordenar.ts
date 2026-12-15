import type { TMCatalogExercise } from './types';

/**
 * Ejercicio 2 (final):
 * Copiar w ordenada ascendentemente si termina en 1,
 * o reemplazar todos los 1 por A si termina en 2.
 */
export const tmFinalCopiarOrdenarExercise: TMCatalogExercise = {
  id: 'tm-final-copiar-ordenar',
  difficulty: 'desafio',
  title: 'Ejercicio 2 (final): copiar ordenado o reemplazar',
  statement:
    'La cadena de entrada es una palabra w formada por 1 y 2, seguida de un asterisco: w*. Si el último símbolo de w es 1, copiá w a la derecha del asterisco, pero ordenada de forma ascendente. Si el último símbolo de w es 2, cambiá todos los 1 de w por A.',
  hint: 'Primero viajá hasta * y mirá un paso a la izquierda para saber si el último símbolo de w es 1, 2 o si no hay dígitos. Si vas a copiar ordenado o a marcar símbolos procesados, podés sumar símbolos auxiliares desde el panel.',
  sigma: ['1', '2', '*'],
  allowAuxiliarySymbols: true,
  defaultTapeInput: '121*',
  testCases: [
    {
      id: 'ex2-min-1',
      label: 'Mínimo con último 1: ƀ1*ƀ → ƀ1*1ƀ',
      input: '1*',
      expectedAccepted: true,
      expectedTapeOutput: '1*1',
      ifFails:
        'Caso mínimo con último 1: ¿tu máquina sabe copiar aunque haya un solo símbolo?',
    },
    {
      id: 'ex2-min-2',
      label: 'Mínimo con último 2: ƀ2*ƀ → ƀ2*ƀ',
      input: '2*',
      expectedAccepted: true,
      expectedTapeOutput: '2*',
      ifFails:
        'Último 2 y nada para reemplazar: ¿tu máquina frena bien sin tocar nada?',
    },
    {
      id: 'ex2-121',
      label: 'Mezcla ascendente: ƀ121*ƀ → ƀ121*112ƀ',
      input: '121*',
      expectedAccepted: true,
      expectedTapeOutput: '121*112',
      ifFails:
        'Mezcla de 1 y 2 con último 1: revisá si copiás en orden ascendente (los 1 antes que los 2), no en el orden original.',
    },
    {
      id: 'ex2-212',
      label: 'Último 2 con 1 en el medio: ƀ212*ƀ → ƀ2A2*ƀ',
      input: '212*',
      expectedAccepted: true,
      expectedTapeOutput: '2A2*',
      ifFails:
        'Último 2 con un 1 en el medio: solo los 1 cambian a A, los 2 se quedan.',
    },
    {
      id: 'ex2-2211',
      label: 'Ordenada al revés: ƀ2211*ƀ → ƀ2211*1122ƀ',
      input: '2211*',
      expectedAccepted: true,
      expectedTapeOutput: '2211*1122',
      ifFails:
        'Viene ordenada al revés: ¿ordenás de verdad o solo copiás?',
    },
    {
      id: 'ex2-1122',
      label: 'Varios 1 antes del 2 final: ƀ1122*ƀ → ƀAA22*ƀ',
      input: '1122*',
      expectedAccepted: true,
      expectedTapeOutput: 'AA22*',
      ifFails: 'Último 2: reemplazás todos los 1, no solo el primero.',
    },
    {
      id: 'ex2-111',
      label: 'Todos 1: ƀ111*ƀ → ƀ111*111ƀ',
      input: '111*',
      expectedAccepted: true,
      expectedTapeOutput: '111*111',
      ifFails: 'Todos 1: ¿copiás todos sin perder ninguno?',
    },
    {
      id: 'ex2-222',
      label: 'Todos 2: ƀ222*ƀ → ƀ222*ƀ',
      input: '222*',
      expectedAccepted: true,
      expectedTapeOutput: '222*',
      ifFails: 'Todos 2 y último 2: no hay nada que reemplazar.',
    },
    {
      id: 'ex2-21',
      label: 'Dos dígitos con último 1: ƀ21*ƀ → ƀ21*12ƀ',
      input: '21*',
      expectedAccepted: true,
      expectedTapeOutput: '21*12',
      ifFails:
        'Último 1 con un 2 antes: después del asterisco tiene que quedar 12.',
    },
    {
      id: 'ex2-12',
      label: 'Dos dígitos con último 2: ƀ12*ƀ → ƀA2*ƀ',
      input: '12*',
      expectedAccepted: true,
      expectedTapeOutput: 'A2*',
      ifFails:
        'El último es 2 aunque haya un 1 antes: ¿mirás bien el último símbolo antes del asterisco?',
    },
    {
      id: 'ex2-211',
      label: 'Un 2 al inicio y dos 1 al final: ƀ211*ƀ → ƀ211*112ƀ',
      input: '211*',
      expectedAccepted: true,
      expectedTapeOutput: '211*112',
      ifFails:
        'Dos 1 al final y un 2 al principio: revisá que el 2 quede después de todos los 1.',
    },
    {
      id: 'ex2-only-star',
      label: 'Sin dígitos antes de *: ƀ*ƀ → ƀ*ƀ',
      input: '*',
      expectedAccepted: true,
      expectedTapeOutput: '*',
      ifFails:
        'Sin dígitos no hay último símbolo: la dejamos igual (supuesto; confirmalo con el enunciado original).',
    },
  ],
};
