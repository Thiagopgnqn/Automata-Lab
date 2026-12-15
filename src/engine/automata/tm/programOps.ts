import type { HeadMove } from '../../core/types';
import type { TMBlockProgram, TMRuleBlock, TMStateBlock } from './types';

function makeNextStateName(states: TMStateBlock[]): string {
  const existing = new Set(states.map((state) => state.name.trim()));
  let index = 0;
  while (existing.has(`q${index}`)) {
    index += 1;
  }
  return `q${index}`;
}

function makeEntityId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Agrega un nuevo estado al programa en bloques de forma pura e inmutable.
 * Si no se pasa nombre, genera el siguiente `q0`, `q1`, ... libre.
 */
export function addTMState(
  program: TMBlockProgram,
  options?: { id?: string; name?: string; isInitial?: boolean; isFinal?: boolean },
): { program: TMBlockProgram; createdState: TMStateBlock } {
  const id = options?.id ?? makeEntityId('q');
  const name = options?.name?.trim() || makeNextStateName(program.states);
  const shouldBeInitial =
    options?.isInitial !== undefined
      ? options.isInitial
      : program.states.length === 0;

  const createdState: TMStateBlock = {
    id,
    name,
    isInitial: shouldBeInitial,
    isFinal: options?.isFinal ?? false,
    rules: [],
  };

  const baseStates = shouldBeInitial
    ? program.states.map((st) => ({ ...st, isInitial: false }))
    : program.states;

  return {
    program: {
      ...program,
      states: [...baseStates, createdState],
    },
    createdState,
  };
}

/**
 * Quita un estado del programa por ID.
 * Las reglas de otros estados que apunten a él conservan su `nextStateId` para que
 * el compilador pueda señalar destino inexistente hasta que el alumno lo corrija o deshaga.
 */
export function removeTMState(
  program: TMBlockProgram,
  stateId: string,
): TMBlockProgram {
  if (!program.states.some((state) => state.id === stateId)) {
    return program;
  }
  return {
    ...program,
    states: program.states.filter((state) => state.id !== stateId),
  };
}

/**
 * Renombra un estado en el programa manteniendo intactos los IDs de destino
 * de todas las reglas (y si hubiera referencias legacy por nombre, también las actualiza).
 */
export function renameTMState(
  program: TMBlockProgram,
  stateId: string,
  newName: string,
): TMBlockProgram {
  const target = program.states.find((state) => state.id === stateId);
  if (!target) {
    return program;
  }
  const previousName = target.name;

  return {
    ...program,
    states: program.states.map((state) => ({
      ...state,
      name: state.id === stateId ? newName : state.name,
      rules: state.rules.map((rule) =>
        rule.nextStateId === stateId ||
        (previousName && rule.nextStateId === previousName)
          ? { ...rule, nextStateId: stateId }
          : rule,
      ),
    })),
  };
}

/** Marca o desmarca un estado como inicial (`q0`), asegurando único inicial cuando se activa. */
export function setTMInitialState(
  program: TMBlockProgram,
  stateId: string,
  isInitial: boolean,
): TMBlockProgram {
  if (!program.states.some((state) => state.id === stateId)) {
    return program;
  }
  return {
    ...program,
    states: program.states.map((state) => {
      if (state.id === stateId) {
        return { ...state, isInitial };
      }
      return isInitial ? { ...state, isInitial: false } : state;
    }),
  };
}

/** Marca o desmarca un estado como final (`∈ F`). */
export function setTMFinalState(
  program: TMBlockProgram,
  stateId: string,
  isFinal: boolean,
): TMBlockProgram {
  if (!program.states.some((state) => state.id === stateId)) {
    return program;
  }
  return {
    ...program,
    states: program.states.map((state) =>
      state.id === stateId ? { ...state, isFinal } : state,
    ),
  };
}

/** Agrega una regla al estado origen `stateId`. */
export function addTMRule(
  program: TMBlockProgram,
  stateId: string,
  rule: Omit<TMRuleBlock, 'id'> & { id?: string },
): { program: TMBlockProgram; createdRule: TMRuleBlock | null } {
  if (!program.states.some((state) => state.id === stateId)) {
    return { program, createdRule: null };
  }
  const createdRule: TMRuleBlock = {
    ...rule,
    id: rule.id ?? makeEntityId('regla'),
  };

  return {
    program: {
      ...program,
      states: program.states.map((state) =>
        state.id === stateId
          ? { ...state, rules: [...state.rules, createdRule] }
          : state,
      ),
    },
    createdRule,
  };
}

/** Actualiza una regla existente dentro de `stateId`. */
export function updateTMRule(
  program: TMBlockProgram,
  stateId: string,
  ruleId: string,
  updater: (rule: TMRuleBlock) => TMRuleBlock,
): TMBlockProgram {
  return {
    ...program,
    states: program.states.map((state) =>
      state.id === stateId
        ? {
            ...state,
            rules: state.rules.map((rule) =>
              rule.id === ruleId ? updater(rule) : rule,
            ),
          }
        : state,
    ),
  };
}

/** Borra una regla dentro de `stateId`. */
export function removeTMRule(
  program: TMBlockProgram,
  stateId: string,
  ruleId: string,
): TMBlockProgram {
  return {
    ...program,
    states: program.states.map((state) =>
      state.id === stateId
        ? {
            ...state,
            rules: state.rules.filter((rule) => rule.id !== ruleId),
          }
        : state,
    ),
  };
}

/** Borra todas las reglas de `fromStateId` que apunten a `toStateId`. */
export function removeTMRulesBetween(
  program: TMBlockProgram,
  fromStateId: string,
  toStateId: string,
): TMBlockProgram {
  return {
    ...program,
    states: program.states.map((state) =>
      state.id === fromStateId
        ? {
            ...state,
            rules: state.rules.filter((rule) => rule.nextStateId !== toStateId),
          }
        : state,
    ),
  };
}

/**
 * Agrupa etiquetas de transición de una misma arista con igual `(acción de escritura, movimiento)`.
 * Ejemplo: `['A;A,D', 'C;C,D', 'F;F,D']` → `['A,C,F;=,D']`.
 * Si escribe un símbolo fijo distinto al leído: `['A;F,D', 'C;F,D']` → `['A,C;F,D']`.
 */
export function compactEdgeLabels(labels: string[]): string[] {
  interface ParsedTransition {
    raw: string;
    read: string;
    write: string;
    move: HeadMove;
    isKeep: boolean;
  }

  const groups = new Map<string, ParsedTransition[]>();
  const orderedKeys: string[] = [];

  for (const raw of labels) {
    const semiIdx = raw.indexOf(';');
    const commaIdx = raw.lastIndexOf(',');
    if (semiIdx <= 0 || commaIdx <= semiIdx + 1) {
      const passthroughKey = `raw:${raw}`;
      if (!groups.has(passthroughKey)) {
        orderedKeys.push(passthroughKey);
        groups.set(passthroughKey, []);
      }
      groups.get(passthroughKey)!.push({
        raw,
        read: raw,
        write: '',
        move: 'P',
        isKeep: false,
      });
      continue;
    }

    const read = raw.slice(0, semiIdx);
    const write = raw.slice(semiIdx + 1, commaIdx);
    const move = raw.slice(commaIdx + 1) as HeadMove;
    const isKeep = read === write;
    const groupKey = isKeep ? `keep::${move}` : `fixed:${write}::${move}`;

    if (!groups.has(groupKey)) {
      orderedKeys.push(groupKey);
      groups.set(groupKey, []);
    }
    groups.get(groupKey)!.push({ raw, read, write, move, isKeep });
  }

  const result: string[] = [];
  for (const key of orderedKeys) {
    const items = groups.get(key)!;
    if (key.startsWith('raw:') || items.length === 1) {
      items.forEach((item) => result.push(item.raw));
      continue;
    }
    const reads = items.map((item) => item.read).join(',');
    const first = items[0];
    if (first.isKeep) {
      result.push(`${reads};=,${first.move}`);
    } else {
      result.push(`${reads};${first.write},${first.move}`);
    }
  }

  return result;
}
