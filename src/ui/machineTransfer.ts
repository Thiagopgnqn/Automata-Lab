import type {
  TMBlockProgram,
  TMRuleBlock,
  TMStateBlock,
  TMWriteAction,
} from '../engine/automata/tm/types';
import { BLANK_SYMBOL, type HeadMove } from '../engine/core/types';
import { TM_EXERCISES, TM_FREE_LAB_PRESET } from '../exercises';
import type { NodePositionsMap } from './hooks/useExerciseProgram';

export const MACHINE_FILE_KIND = 'automata-lab-machine';
export const MACHINE_FILE_VERSION = 1;
export const MAX_MACHINE_FILE_BYTES = 256 * 1024;
const MAX_STATES = 100;
const MAX_RULES_PER_STATE = 200;
const MAX_SYMBOLS = 64;

export interface MachineExportPayload {
  kind: typeof MACHINE_FILE_KIND;
  version: typeof MACHINE_FILE_VERSION;
  automatonType: 'tm';
  name: string;
  exerciseId: string;
  auxiliarySymbols: string[];
  program: TMBlockProgram;
  nodePositions: NodePositionsMap;
  exportedAt: string;
}

export type MachineImportParseResult =
  | {
      ok: true;
      data: {
        name: string;
        exerciseId: string;
        program: TMBlockProgram;
        nodePositions: NodePositionsMap;
      };
    }
  | {
      ok: false;
      error: string;
    };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidSingleSymbol(sym: unknown): sym is string {
  if (typeof sym !== 'string') {
    return false;
  }
  const chars = Array.from(sym);
  if (chars.length !== 1) {
    return false;
  }
  const ch = chars[0];
  return ch !== BLANK_SYMBOL && ch !== ';' && ch !== ',' && !/\s/.test(ch);
}

function isValidMove(move: unknown): move is HeadMove {
  return move === 'I' || move === 'D' || move === 'P';
}

function sanitizeSlug(raw: string): string {
  const ascii = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || 'maquina';
}

export function buildMachineFilename(name: string): string {
  return `automata-lab-${sanitizeSlug(name)}.json`;
}

/** Construye el paquete JSON versionado listo para compartir. */
export function createMachineExportPayload(options: {
  name: string;
  exerciseId: string;
  program: TMBlockProgram;
  nodePositions: NodePositionsMap;
}): MachineExportPayload {
  const trimmedName = options.name.trim() || 'Mi Máquina de Turing';
  const clonedProgram: TMBlockProgram = {
    inputAlphabet: [...options.program.inputAlphabet],
    auxiliarySymbols: [...options.program.auxiliarySymbols],
    states: options.program.states.map((state) => ({
      ...state,
      rules: state.rules.map((rule) => ({
        ...rule,
        readSymbols: [...rule.readSymbols],
        write:
          rule.write.mode === 'fixed'
            ? { mode: 'fixed', symbol: rule.write.symbol }
            : { mode: 'keep' },
      })),
    })),
  };

  const cleanPositions: NodePositionsMap = {};
  for (const [stateId, pos] of Object.entries(options.nodePositions)) {
    if (
      pos &&
      typeof pos.x === 'number' &&
      Number.isFinite(pos.x) &&
      typeof pos.y === 'number' &&
      Number.isFinite(pos.y)
    ) {
      cleanPositions[stateId] = { x: Math.round(pos.x), y: Math.round(pos.y) };
    }
  }

  return {
    kind: MACHINE_FILE_KIND,
    version: MACHINE_FILE_VERSION,
    automatonType: 'tm',
    name: trimmedName,
    exerciseId: options.exerciseId,
    auxiliarySymbols: [...clonedProgram.auxiliarySymbols],
    program: clonedProgram,
    nodePositions: cleanPositions,
    exportedAt: new Date().toISOString(),
  };
}

export function serializeMachineExport(payload: MachineExportPayload): string {
  return JSON.stringify(payload, null, 2);
}

/**
 * Valida estrictamente un archivo `.json` antes de tocar cualquier estado de la app.
 * Devuelve un error claro en español rioplatense ante formato desconocido, versión incompatible,
 * archivo demasiado grande o datos corruptos.
 */
export function parseAndValidateMachineImport(
  rawText: string,
  byteSize?: number,
): MachineImportParseResult {
  const effectiveBytes =
    typeof byteSize === 'number'
      ? byteSize
      : new TextEncoder().encode(rawText).byteLength;

  if (effectiveBytes > MAX_MACHINE_FILE_BYTES) {
    return {
      ok: false,
      error:
        'El archivo es demasiado grande (máximo 256 KB). Revisá que sea una máquina exportada de Automata Lab.',
    };
  }

  if (rawText.trim().length === 0) {
    return {
      ok: false,
      error: 'El archivo está vacío.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'El archivo no contiene un JSON válido.',
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: 'El archivo no tiene la estructura esperada de una máquina.',
    };
  }

  if (parsed.kind !== MACHINE_FILE_KIND) {
    return {
      ok: false,
      error: 'Este archivo no corresponde a una máquina exportada desde Automata Lab.',
    };
  }

  if (parsed.version !== MACHINE_FILE_VERSION) {
    const versionText =
      parsed.version !== undefined ? ` (versión ${String(parsed.version)})` : '';
    return {
      ok: false,
      error: `Este archivo usa una versión incompatible${versionText}. Se esperaba formato v${MACHINE_FILE_VERSION}.`,
    };
  }

  if (parsed.automatonType !== 'tm') {
    return {
      ok: false,
      error: 'Por ahora solo se pueden importar Máquinas de Turing.',
    };
  }

  if (
    typeof parsed.name !== 'string' ||
    parsed.name.trim().length === 0 ||
    parsed.name.trim().length > 120
  ) {
    return {
      ok: false,
      error: 'Falta un nombre válido para la máquina en el archivo.',
    };
  }

  if (typeof parsed.exerciseId !== 'string') {
    return {
      ok: false,
      error: 'Falta el identificador del ejercicio en el archivo.',
    };
  }

  const knownExercise = TM_EXERCISES.find((ex) => ex.id === parsed.exerciseId);
  const isFreeLab = parsed.exerciseId === TM_FREE_LAB_PRESET.id;
  if (!knownExercise && !isFreeLab) {
    return {
      ok: false,
      error: `El ejercicio "${parsed.exerciseId}" no existe en esta versión de Automata Lab.`,
    };
  }

  if (!isPlainObject(parsed.program)) {
    return {
      ok: false,
      error: 'Falta el programa de bloques dentro del archivo.',
    };
  }

  const rawProgram = parsed.program;
  if (!Array.isArray(rawProgram.inputAlphabet)) {
    return {
      ok: false,
      error: 'El alfabeto Σ del archivo no es válido.',
    };
  }
  if (rawProgram.inputAlphabet.length > MAX_SYMBOLS) {
    return {
      ok: false,
      error: 'El alfabeto Σ supera el límite permitido.',
    };
  }

  const sigmaSet = new Set<string>();
  for (const sym of rawProgram.inputAlphabet) {
    if (!isValidSingleSymbol(sym)) {
      return {
        ok: false,
        error: 'El alfabeto Σ contiene símbolos inválidos.',
      };
    }
    if (sigmaSet.has(sym)) {
      return {
        ok: false,
        error: `El símbolo "${sym}" está repetido en Σ.`,
      };
    }
    sigmaSet.add(sym);
  }

  if (knownExercise) {
    const expectedSigma = knownExercise.sigma;
    const sameLength = rawProgram.inputAlphabet.length === expectedSigma.length;
    const sameSymbols = expectedSigma.every((s) => sigmaSet.has(s));
    if (!sameLength || !sameSymbols) {
      return {
        ok: false,
        error: `El alfabeto Σ del archivo no coincide con el de "${knownExercise.title}".`,
      };
    }
  }

  const topAux = Array.isArray(parsed.auxiliarySymbols)
    ? parsed.auxiliarySymbols
    : null;
  const progAux = Array.isArray(rawProgram.auxiliarySymbols)
    ? rawProgram.auxiliarySymbols
    : null;
  const rawAux = progAux ?? topAux;

  if (!rawAux || rawAux.length > MAX_SYMBOLS) {
    return {
      ok: false,
      error: 'La lista de símbolos auxiliares no es válida.',
    };
  }

  if (
    topAux &&
    progAux &&
    (topAux.length !== progAux.length ||
      topAux.some((sym, idx) => sym !== progAux[idx]))
  ) {
    return {
      ok: false,
      error: 'Los símbolos auxiliares del archivo no coinciden entre sí.',
    };
  }

  const auxSet = new Set<string>();
  for (const sym of rawAux) {
    if (!isValidSingleSymbol(sym)) {
      return {
        ok: false,
        error: 'Hay un símbolo auxiliar inválido en el archivo.',
      };
    }
    if (sigmaSet.has(sym)) {
      return {
        ok: false,
        error: `El símbolo auxiliar "${sym}" no puede repetirse en Σ.`,
      };
    }
    if (auxSet.has(sym)) {
      return {
        ok: false,
        error: `El símbolo auxiliar "${sym}" está duplicado.`,
      };
    }
    auxSet.add(sym);
  }

  if (
    knownExercise &&
    !knownExercise.allowAuxiliarySymbols &&
    auxSet.size > 0
  ) {
    return {
      ok: false,
      error: `El ejercicio "${knownExercise.title}" no habilita símbolos auxiliares.`,
    };
  }

  const gammaSet = new Set<string>([
    ...rawProgram.inputAlphabet,
    ...rawAux,
    BLANK_SYMBOL,
  ]);

  if (!Array.isArray(rawProgram.states) || rawProgram.states.length === 0) {
    return {
      ok: false,
      error: 'El programa no contiene ningún estado.',
    };
  }
  if (rawProgram.states.length > MAX_STATES) {
    return {
      ok: false,
      error: `El archivo supera el máximo de ${MAX_STATES} estados.`,
    };
  }

  const stateIdSet = new Set<string>();
  for (const rawState of rawProgram.states) {
    if (!isPlainObject(rawState) || typeof rawState.id !== 'string' || !rawState.id.trim()) {
      return {
        ok: false,
        error: 'Hay un estado sin identificador válido en el archivo.',
      };
    }
    if (stateIdSet.has(rawState.id)) {
      return {
        ok: false,
        error: `El identificador de estado "${rawState.id}" está repetido.`,
      };
    }
    stateIdSet.add(rawState.id);
  }

  const cleanStates: TMStateBlock[] = [];
  for (const rawState of rawProgram.states) {
    if (!isPlainObject(rawState)) {
      return { ok: false, error: 'Estado con formato inválido.' };
    }
    if (
      typeof rawState.name !== 'string' ||
      rawState.name.length > 60 ||
      typeof rawState.isInitial !== 'boolean' ||
      typeof rawState.isFinal !== 'boolean' ||
      !Array.isArray(rawState.rules)
    ) {
      return {
        ok: false,
        error: `El estado "${String(rawState.id)}" tiene propiedades faltantes o inválidas.`,
      };
    }
    if (rawState.rules.length > MAX_RULES_PER_STATE) {
      return {
        ok: false,
        error: `El estado "${rawState.name || rawState.id}" supera el máximo de reglas permitido.`,
      };
    }

    const seenRuleIds = new Set<string>();
    const cleanRules: TMRuleBlock[] = [];
    for (const rawRule of rawState.rules) {
      if (!isPlainObject(rawRule)) {
        return { ok: false, error: 'Regla con formato inválido.' };
      }
      if (typeof rawRule.id !== 'string' || !rawRule.id.trim()) {
        return { ok: false, error: 'Hay una regla sin identificador válido.' };
      }
      if (seenRuleIds.has(rawRule.id)) {
        return {
          ok: false,
          error: `Hay un ID de regla repetido en "${rawState.name || rawState.id}".`,
        };
      }
      seenRuleIds.add(rawRule.id);

      if (
        rawRule.readOthers !== undefined &&
        typeof rawRule.readOthers !== 'boolean'
      ) {
        return { ok: false, error: 'Propiedad readOthers inválida en una regla.' };
      }
      const readOthers = Boolean(rawRule.readOthers);

      if (!Array.isArray(rawRule.readSymbols)) {
        return { ok: false, error: 'Lista readSymbols inválida en una regla.' };
      }
      for (const sym of rawRule.readSymbols) {
        if (typeof sym !== 'string' || !gammaSet.has(sym)) {
          return {
            ok: false,
            error: `Una regla lee el símbolo "${String(sym)}", que no pertenece a Γ.`,
          };
        }
      }

      if (!isPlainObject(rawRule.write)) {
        return { ok: false, error: 'Acción de escritura inválida en una regla.' };
      }
      let cleanWrite: TMWriteAction;
      if (rawRule.write.mode === 'keep') {
        cleanWrite = { mode: 'keep' };
      } else if (
        rawRule.write.mode === 'fixed' &&
        typeof rawRule.write.symbol === 'string' &&
        gammaSet.has(rawRule.write.symbol)
      ) {
        cleanWrite = { mode: 'fixed', symbol: rawRule.write.symbol };
      } else {
        return {
          ok: false,
          error: 'El símbolo a escribir en una regla es inválido o no está en Γ.',
        };
      }

      if (!isValidMove(rawRule.move)) {
        return {
          ok: false,
          error: `Movimiento inválido "${String(rawRule.move)}" (solo se admite I, D o P).`,
        };
      }

      if (
        typeof rawRule.nextStateId !== 'string' ||
        !stateIdSet.has(rawRule.nextStateId)
      ) {
        return {
          ok: false,
          error: 'Una regla apunta a un estado destino inexistente.',
        };
      }

      cleanRules.push({
        id: rawRule.id,
        readSymbols: Array.from(new Set(rawRule.readSymbols as string[])),
        readOthers,
        write: cleanWrite,
        move: rawRule.move,
        nextStateId: rawRule.nextStateId,
      });
    }

    cleanStates.push({
      id: rawState.id as string,
      name: rawState.name,
      isInitial: rawState.isInitial,
      isFinal: rawState.isFinal,
      rules: cleanRules,
    });
  }

  const cleanPositions: NodePositionsMap = {};
  if (parsed.nodePositions !== undefined) {
    if (!isPlainObject(parsed.nodePositions)) {
      return {
        ok: false,
        error: 'Las posiciones del grafo tienen un formato inválido.',
      };
    }
    for (const [stateId, rawPos] of Object.entries(parsed.nodePositions)) {
      if (
        !isPlainObject(rawPos) ||
        typeof rawPos.x !== 'number' ||
        !Number.isFinite(rawPos.x) ||
        typeof rawPos.y !== 'number' ||
        !Number.isFinite(rawPos.y)
      ) {
        return {
          ok: false,
          error: `Coordenadas inválidas en la posición del estado "${stateId}".`,
        };
      }
      if (stateIdSet.has(stateId)) {
        cleanPositions[stateId] = {
          x: Math.round(rawPos.x),
          y: Math.round(rawPos.y),
        };
      }
    }
  }

  return {
    ok: true,
    data: {
      name: parsed.name.trim(),
      exerciseId: parsed.exerciseId,
      program: {
        inputAlphabet: [...(rawProgram.inputAlphabet as string[])],
        auxiliarySymbols: [...(rawAux as string[])],
        states: cleanStates,
      },
      nodePositions: cleanPositions,
    },
  };
}

/** Descarga un archivo `.json` con el programa completo para compartir. */
export function downloadMachineJson(payload: MachineExportPayload): void {
  const json = serializeMachineExport(payload);
  const blob = new Blob([json], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = buildMachineFilename(payload.name);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
