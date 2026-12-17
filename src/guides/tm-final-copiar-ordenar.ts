import type { SocraticGuide } from './types';

/**
 * Guía socrática "Cabi te pregunta" para el Ejercicio 2 (final):
 * copiar ordenado o reemplazar (w*).
 * Textos transcriptos literalmente desde docs/guias/tm-final-copiar-ordenar.md.
 */
export const tmFinalCopiarOrdenarGuide: SocraticGuide = {
  exerciseId: 'tm-final-copiar-ordenar',
  title: 'Cabi te pregunta · Ejercicio 2',
  introNote: 'El cabezal arranca en el primer símbolo de w.',
  firstStepId: 'P1',
  branches: [
    {
      id: 'A',
      title: 'Camino A: el último es un 2',
      shortLabel: 'Camino A (último 2)',
      entryStepId: 'A1',
      endStepId: 'A2',
    },
    {
      id: 'B',
      title: 'Camino B: el último es un 1',
      shortLabel: 'Camino B (último 1)',
      entryStepId: 'B1',
      endStepId: 'B9',
    },
  ],
  steps: [
    {
      id: 'P1',
      question: '¿Qué necesitás saber antes de poder hacer cualquier cosa?',
      options: [
        {
          id: 'P1-a',
          label: 'Cuál es el último número de la palabra.',
          isCorrect: true,
          cabiReply: 'Exacto. Según cuál sea, hacés una cosa u otra.',
        },
        {
          id: 'P1-b',
          label: 'Cuál es el primer número.',
          isCorrect: false,
          cabiReply: 'Mirá el enunciado: ¿el primero decide algo?',
        },
        {
          id: 'P1-c',
          label: 'Cuántos unos hay.',
          isCorrect: false,
          cabiReply:
            'Puede que te sirva después, pero todavía no sabés si tenés que ordenar.',
        },
      ],
      hints: [
        'releé las condiciones que empiezan con "si".',
        'con 121* y 212* pasan cosas distintas. ¿Qué número marca la diferencia?',
      ],
      piece: null,
      nextStepId: 'P2',
    },
    {
      id: 'P2',
      question: 'Estás en el primer símbolo. ¿Cómo llegás al último número?',
      options: [
        {
          id: 'P2-a',
          label: 'Avanzo a la derecha sin cambiar nada hasta el final.',
          isCorrect: true,
          cabiReply: 'Bien. Ahora falta saber dónde es el final.',
        },
        {
          id: 'P2-b',
          label: 'Salto directo al último.',
          isCorrect: false,
          cabiReply: 'Yo solo veo una celda y me muevo de a una.',
        },
        {
          id: 'P2-c',
          label: 'Avanzo dos celdas.',
          isCorrect: false,
          cabiReply: 'Andaría con 121*, pero ¿y con 12121*?',
        },
      ],
      hints: [
        'la palabra puede tener cualquier largo.',
        'necesitás repetir algo hasta que pase otra cosa.',
      ],
      piece: null,
      nextStepId: 'P3',
    },
    {
      id: 'P3',
      question: '¿Cómo sabés que llegaste al final?',
      options: [
        {
          id: 'P3-a',
          label: 'Porque leo el asterisco.',
          isCorrect: true,
          cabiReply: 'Eso. El * es tu cartel de fin de palabra.',
        },
        {
          id: 'P3-b',
          label: 'Porque leo un 1 o un 2.',
          isCorrect: false,
          cabiReply: 'Esos están por todos lados.',
        },
        {
          id: 'P3-c',
          label: 'Porque leo ƀ.',
          isCorrect: false,
          cabiReply: 'Te pasaste: antes del blanco hay otra cosa.',
        },
      ],
      hints: [
        '¿qué hay siempre al final, según el enunciado?',
        'es el único símbolo que no es un número.',
      ],
      piece: 'estado que avanza hasta el *.',
      nextStepId: 'P4',
    },
    {
      id: 'P4',
      question: 'Leíste el asterisco. ¿Qué hacés?',
      options: [
        {
          id: 'P4-a',
          label: 'Me muevo una a la izquierda.',
          isCorrect: true,
          cabiReply: 'Ahí está el último número.',
        },
        {
          id: 'P4-b',
          label: 'Me muevo a la derecha.',
          isCorrect: false,
          cabiReply: 'A la derecha no hay nada escrito.',
        },
        {
          id: 'P4-c',
          label: 'Lo borro.',
          isCorrect: false,
          cabiReply: 'El * tiene que seguir ahí al terminar.',
        },
      ],
      hints: [
        'vos querías el último número. ¿De qué lado del * está?',
        'una sola celda alcanza.',
      ],
      piece: 'transición que, al leer *, se mueve a la izquierda y cambia de estado.',
      nextStepId: 'P5',
    },
    {
      id: 'P5',
      question: 'Estás en el último número. ¿Qué puede pasar?',
      options: [
        {
          id: 'P5-a',
          label: 'Que sea un 1 o un 2, y cada uno necesita su camino.',
          isCorrect: true,
          cabiReply: 'Dos casos, dos caminos. Vamos de a uno.',
        },
        {
          id: 'P5-b',
          label: 'Que sea un 1; el 2 lo veo después.',
          isCorrect: false,
          cabiReply: 'La máquina tiene que decidir ahora, con lo que lee.',
        },
        {
          id: 'P5-c',
          label: 'Puedo seguir con el mismo estado para los dos.',
          isCorrect: false,
          cabiReply:
            'Si no cambiás de estado según lo que leíste, ¿cómo te vas a acordar?',
        },
      ],
      hints: [
        'el alfabeto de w tiene dos números.',
        'un estado distinto es la forma de recordar qué leíste.',
      ],
      piece: 'estado que lee el último número y dos estados destino.',
      branchIntroNote:
        'Primero A (es un 2), que es más corto. Al terminarlo, camino B (es un 1).',
      nextStepId: 'A1',
    },
    {
      id: 'A1',
      branchId: 'A',
      question:
        '¿Qué pide el enunciado y dónde están las letras que tenés que cambiar?',
      options: [
        {
          id: 'A1-a',
          label: 'Cambiar los 1 por A; están de acá hacia la izquierda.',
          isCorrect: true,
          cabiReply:
            'Y ya estás en la punta derecha: no hace falta volver al principio.',
        },
        {
          id: 'A1-b',
          label: 'Primero voy al principio y arranco de ahí.',
          isCorrect: false,
          cabiReply:
            'Funciona, pero caminás el doble. ¿No podés ir cambiando en el viaje?',
        },
        {
          id: 'A1-c',
          label: 'Cambiar los 2 por A.',
          isCorrect: false,
          cabiReply: 'Releé: ¿cuál se cambia?',
        },
      ],
      hints: [
        'mirá dónde está parado el cabezal.',
        'a la derecha ya no queda ningún número.',
      ],
      piece: 'estado que va a la izquierda, escribe A sobre cada 1 y deja los 2.',
      nextStepId: 'A2',
    },
    {
      id: 'A2',
      branchId: 'A',
      question: '¿Cómo sabés que ya revisaste toda la palabra?',
      options: [
        {
          id: 'A2-a',
          label: 'Cuando leo ƀ.',
          isCorrect: true,
          cabiReply: 'Ahí paro. Camino A listo.',
        },
        {
          id: 'A2-b',
          label: 'Cuando leo un 2.',
          isCorrect: false,
          cabiReply: 'En 2212* hay varios 2. Te frenarías antes.',
        },
        {
          id: 'A2-c',
          label: 'Cuando leo el *.',
          isCorrect: false,
          cabiReply: 'Ese quedó del otro lado.',
        },
      ],
      hints: [
        '¿qué hay antes del primer número?',
        'es una celda vacía.',
      ],
      piece: 'transición que para al leer ƀ.',
      tryCase: {
        input: '212*',
        expectedOutput: '2A2*',
        label: '212* → 2A2*',
      },
      nextStepId: 'B1',
    },
    {
      id: 'B1',
      branchId: 'B',
      question: 'Hacelo a mano con 121*: ¿qué tiene que quedar a la derecha del *?',
      options: [
        {
          id: 'B1-a',
          label: '112',
          isCorrect: true,
          cabiReply: 'Primero todos los 1 y después todos los 2.',
        },
        {
          id: 'B1-b',
          label: '121',
          isCorrect: false,
          cabiReply: 'Eso es copiar tal cual. Falta ordenar.',
        },
        {
          id: 'B1-c',
          label: '211',
          isCorrect: false,
          cabiReply: 'Ascendente es de menor a mayor.',
        },
      ],
      hints: [
        'ordená los números de w de menor a mayor.',
        'hay dos 1 y un 2.',
      ],
      piece: null,
      nextStepId: 'B2',
    },
    {
      id: 'B2',
      branchId: 'B',
      question: 'Solo ves una celda. ¿Cómo lográs que salgan ordenados?',
      options: [
        {
          id: 'B2-a',
          label:
            'Hago una pasada copiando todos los 1 y después otra copiando todos los 2.',
          isCorrect: true,
          cabiReply: 'Ordenaste sin comparar nada.',
        },
        {
          id: 'B2-b',
          label: 'Copio en el orden en que los voy leyendo.',
          isCorrect: false,
          cabiReply: 'Te queda 121 otra vez.',
        },
        {
          id: 'B2-c',
          label: 'Primero ordeno w y después copio.',
          isCorrect: false,
          cabiReply:
            'Se puede, pero es mucho más trabajo y perdés la palabra original.',
        },
      ],
      hints: [
        'solo hay dos números posibles.',
        '¿cuáles tienen que aparecer primero a la derecha?',
      ],
      piece: null,
      nextStepId: 'B3',
    },
    {
      id: 'B3',
      branchId: 'B',
      question: 'Vas a ir a buscar el primer 1. ¿Desde dónde empezás?',
      options: [
        {
          id: 'B3-a',
          label: 'Vuelvo a la izquierda hasta leer ƀ y avanzo una.',
          isCorrect: true,
          cabiReply: 'Ahora estás en el principio.',
        },
        {
          id: 'B3-b',
          label: 'Desde donde estoy, hacia la derecha.',
          isCorrect: false,
          cabiReply: 'Estás en el último número: te perderías los anteriores.',
        },
        {
          id: 'B3-c',
          label: 'Vuelvo hasta leer un 1.',
          isCorrect: false,
          cabiReply: '¿Y si hay varios? Buscá algo que solo esté en la punta.',
        },
      ],
      hints: [
        '¿qué marca el comienzo de la palabra?',
        'la primera celda vacía a la izquierda.',
      ],
      piece: 'estado que vuelve al principio.',
      nextStepId: 'B4',
    },
    {
      id: 'B4',
      branchId: 'B',
      question:
        'Encontraste un 1 y vas a ir a escribirlo a la derecha. ¿Cómo vas a saber después cuál ya copiaste?',
      options: [
        {
          id: 'B4-a',
          label: 'Lo cambio por una marca, por ejemplo X.',
          isCorrect: true,
          cabiReply: 'Esa marca es tu memoria en la cinta.',
        },
        {
          id: 'B4-b',
          label: 'Me acuerdo de la posición con un estado.',
          isCorrect: false,
          cabiReply: 'La palabra puede ser larguísima y los estados son finitos.',
        },
        {
          id: 'B4-c',
          label: 'Lo borro.',
          isCorrect: false,
          cabiReply: 'Perdés la palabra original, y tiene que quedar.',
        },
      ],
      hints: [
        'cuando vuelvas, todos los 1 se ven iguales.',
        'podés escribir un símbolo que no está en el alfabeto de entrada.',
      ],
      piece: 'símbolo auxiliar X.',
      nextStepId: 'B5',
    },
    {
      id: 'B5',
      branchId: 'B',
      question: 'Marcaste el 1. ¿Hasta dónde vas para escribir la copia?',
      options: [
        {
          id: 'B5-a',
          label: 'A la derecha, paso el * y lo ya copiado, hasta el primer ƀ.',
          isCorrect: true,
          cabiReply: 'Ahí escribís el 1.',
        },
        {
          id: 'B5-b',
          label: 'Justo después del *.',
          isCorrect: false,
          cabiReply: 'La primera vez sí. ¿Y la segunda? Pisarías lo anterior.',
        },
        {
          id: 'B5-c',
          label: 'Hasta el *.',
          isCorrect: false,
          cabiReply: 'Si escribís ahí, lo perdés.',
        },
      ],
      hints: [
        'cada copia va detrás de la anterior.',
        'buscá la primera celda vacía.',
      ],
      piece: 'estado que recuerda "estoy llevando un 1".',
      nextStepId: 'B6',
    },
    {
      id: 'B6',
      branchId: 'B',
      question: 'Ya escribiste. ¿Cómo volvés para buscar el siguiente 1?',
      options: [
        {
          id: 'B6-a',
          label: 'A la izquierda hasta la X y avanzo una.',
          isCorrect: true,
          cabiReply: 'Todo lo que está antes de esa X ya lo revisaste.',
        },
        {
          id: 'B6-b',
          label: 'A la izquierda hasta ƀ y arranco de nuevo.',
          isCorrect: true,
          cabiReply: 'También vale: las X se saltean. Caminás un poco más.',
        },
        {
          id: 'B6-c',
          label: 'A la izquierda hasta el primer 1.',
          isCorrect: false,
          cabiReply: 'Ese puede ser una copia que acabás de escribir.',
        },
      ],
      hints: [
        'dejaste una señal antes de irte.',
        'yendo a la izquierda, la primera X que aparece es la última que marcaste.',
      ],
      piece: 'estado que regresa hasta la marca.',
      nextStepId: 'B7',
    },
    {
      id: 'B7',
      branchId: 'B',
      question: 'Buscando otro 1 leés el *. ¿Qué significa?',
      options: [
        {
          id: 'B7-a',
          label: 'Que no quedan 1 sin copiar: ahora les toca a los 2.',
          isCorrect: true,
          cabiReply: 'Primera pasada lista.',
        },
        {
          id: 'B7-b',
          label: 'Que terminó la máquina.',
          isCorrect: false,
          cabiReply: 'Faltan los 2.',
        },
        {
          id: 'B7-c',
          label: 'Que me pasé y tengo que seguir a la derecha.',
          isCorrect: false,
          cabiReply: 'A la derecha están las copias, no la palabra.',
        },
      ],
      hints: [
        'el * separa la palabra de la copia.',
        '¿qué números no copiaste todavía?',
      ],
      piece: 'transición que pasa a la segunda pasada.',
      nextStepId: 'B8',
    },
    {
      id: 'B8',
      branchId: 'B',
      question: 'Para copiar los 2, ¿qué podés reusar?',
      options: [
        {
          id: 'B8-a',
          label:
            'La misma idea: volver al principio, marcar cada 2 con Y, escribir un 2 al final y regresar. Las X se saltean.',
          isCorrect: true,
          cabiReply: 'Mismo patrón, otra marca y otros estados.',
        },
        {
          id: 'B8-b',
          label: 'Los mismos estados que usé para los 1.',
          isCorrect: false,
          cabiReply: '¿Cómo sabrían si tienen que escribir un 1 o un 2?',
        },
        {
          id: 'B8-c',
          label: 'Uso X también para los 2.',
          isCorrect: false,
          cabiReply: 'Después no vas a saber qué número había debajo.',
        },
      ],
      hints: [
        'hiciste casi todo esto recién.',
        'la marca tiene que decirte qué número tapaste.',
      ],
      piece: 'símbolo auxiliar Y y los estados de la segunda pasada.',
      nextStepId: 'B9',
    },
    {
      id: 'B9',
      branchId: 'B',
      question: 'Buscando otro 2 leés el *. ¿Ya terminaste?',
      options: [
        {
          id: 'B9-a',
          label:
            'No: hay que volver a la izquierda cambiando X por 1 e Y por 2.',
          isCorrect: true,
          cabiReply: 'Dejás la casa como la encontraste.',
        },
        {
          id: 'B9-b',
          label: 'Sí, la copia ya está.',
          isCorrect: false,
          cabiReply: 'Mirá la palabra: quedó llena de X e Y.',
        },
        {
          id: 'B9-c',
          label: 'Borro las marcas.',
          isCorrect: false,
          cabiReply: 'Perderías la palabra original.',
        },
      ],
      hints: [
        'compará la cinta actual con la que te pide el ejemplo.',
        'cada marca sabe qué número era.',
      ],
      piece: 'estado que restaura y para al leer ƀ.',
      tryCase: {
        input: '121*',
        expectedOutput: '121*112',
        label: '121* → 121*112',
      },
      nextStepId: 'final',
    },
  ],
  finalScreen: {
    title: '¿Aguanta todos los casos?',
    cabiPrompt:
      'Antes de probar todo, pensá: ¿qué pasa si w no tiene ningún 2? ¿Y si tiene un solo número?',
    actionLabel: 'Probar todos los casos',
    reflectionTitle: 'Para que no sea de memoria',
    reflectionQuestions: [
      '¿Qué cambiarías si la copia fuera descendente?',
      '¿Y si hubiera tres números (1, 2 y 3)?',
      '¿Y si no hiciera falta conservar la palabra original?',
    ],
  },
};
