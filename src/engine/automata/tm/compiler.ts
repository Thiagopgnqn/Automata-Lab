import { BLANK_SYMBOL } from '../../core/types';
import type { CompileResult, HeadMove, ValidationIssue } from '../../core/types';
import type {
  CompiledTM,
  TMBlockProgram,
  TMCompiledTransition,
  TMRuleBlock,
} from './types';

const VALID_MOVES: ReadonlySet<HeadMove> = new Set(['I', 'D', 'P']);

/** Formatea una transición de MT según la notación obligatoria "leído; escrito, movimiento". */
export function formatTransitionLabel(
  readSymbol: string,
  writeSymbol: string,
  move: HeadMove,
): string {
  return `${readSymbol};${writeSymbol},${move}`;
}

/** Construye la clave única de transición determinista para δ(estado, símbolo). */
export function makeTransitionKey(stateId: string, readSymbol: string): string {
  return `${stateId}::${readSymbol}`;
}

function isValidTapeSymbol(symbol: string): boolean {
  const chars = Array.from(symbol);
  if (chars.length !== 1) {
    return false;
  }
  const ch = chars[0];
  return ch !== ';' && ch !== ',' && !/\s/.test(ch);
}

function pushUniqueSymbol(target: string[], symbol: string): void {
  if (!target.includes(symbol)) {
    target.push(symbol);
  }
}

function validateRuleCommon(
  rule: TMRuleBlock,
  stateId: string,
  stateLabel: string,
  stateById: Map<string, unknown>,
  issues: ValidationIssue[],
): void {
  if (!stateById.has(rule.nextStateId)) {
    issues.push({
      code: 'invalid_target_state',
      severity: 'error',
      stateId,
      ruleId: rule.id,
      message: `Una regla de "${stateLabel}" apunta a un estado destino que ya no existe.`,
    });
  }

  if (!VALID_MOVES.has(rule.move)) {
    issues.push({
      code: 'invalid_move',
      severity: 'error',
      stateId,
      ruleId: rule.id,
      message: `Movimiento inválido en "${stateLabel}": usá I, D o P.`,
    });
  }

  if (rule.write.mode === 'fixed' && !isValidTapeSymbol(rule.write.symbol)) {
    issues.push({
      code: 'invalid_symbol',
      severity: 'error',
      stateId,
      ruleId: rule.id,
      message: `El símbolo de escritura "${rule.write.symbol}" en "${stateLabel}" no es válido.`,
    });
  }
}

/**
 * Valida la estructura y el determinismo de un programa armado en bloques
 * y lo compila a su representación formal `MT = (Q, Σ, Γ, δ, q0, F, ƀ)`.
 */
export function compileTMProgram(program: TMBlockProgram): CompileResult<CompiledTM> {
  const issues: ValidationIssue[] = [];

  if (program.states.length === 0) {
    issues.push({
      code: 'empty_states',
      severity: 'error',
      message: 'Agregá al menos un bloque de estado antes de ejecutar la máquina.',
    });
    return { compiled: null, issues };
  }

  const stateById = new Map<string, (typeof program.states)[number]>();
  const seenNames = new Map<string, string>();
  const initialStates = program.states.filter((state) => state.isInitial);

  for (const state of program.states) {
    stateById.set(state.id, state);
    const trimmedName = state.name.trim();

    if (trimmedName.length === 0) {
      issues.push({
        code: 'empty_state_name',
        severity: 'error',
        stateId: state.id,
        message: 'Hay un bloque de estado sin nombre. Ponele un identificador como q0.',
      });
    } else {
      const existingId = seenNames.get(trimmedName);
      if (existingId) {
        issues.push({
          code: 'duplicate_state_name',
          severity: 'error',
          stateId: state.id,
          message: `El nombre de estado "${trimmedName}" está repetido. Usá un nombre distinto para cada estado.`,
        });
      } else {
        seenNames.set(trimmedName, state.id);
      }
    }
  }

  if (initialStates.length === 0) {
    issues.push({
      code: 'missing_initial_state',
      severity: 'error',
      message: 'Marcá exactamente un estado como inicial (q0).',
    });
  } else if (initialStates.length > 1) {
    issues.push({
      code: 'multiple_initial_states',
      severity: 'error',
      message: `Marcaste ${initialStates.length} estados iniciales. Una MT determinista tiene un único q0.`,
    });
  }

  const finalStates = program.states.filter((state) => state.isFinal);
  if (finalStates.length === 0) {
    issues.push({
      code: 'no_final_states',
      severity: 'warning',
      message: 'Todavía no marcaste ningún estado final (∈ F): si la máquina frena, va a rechazar.',
    });
  }

  const sigma: string[] = [];
  for (const rawSymbol of program.inputAlphabet) {
    const symbol = rawSymbol.trim();
    if (symbol.length === 0 || symbol === BLANK_SYMBOL) {
      continue;
    }
    if (!isValidTapeSymbol(symbol)) {
      issues.push({
        code: 'invalid_symbol',
        severity: 'error',
        message: `El símbolo "${rawSymbol}" en Σ no es válido: usá un solo carácter sin espacios, ";" ni ",".`,
      });
      continue;
    }
    pushUniqueSymbol(sigma, symbol);
  }

  const gamma: string[] = [...sigma];
  for (const rawAux of program.auxiliarySymbols) {
    const symbol = rawAux.trim();
    if (symbol.length === 0 || symbol === BLANK_SYMBOL) {
      continue;
    }
    if (!isValidTapeSymbol(symbol)) {
      issues.push({
        code: 'invalid_symbol',
        severity: 'error',
        message: `El símbolo auxiliar "${rawAux}" no es válido: usá un solo carácter sin espacios, ";" ni ",".`,
      });
      continue;
    }
    pushUniqueSymbol(gamma, symbol);
  }

  // Recolectamos previamente todos los símbolos válidos de lectura/escritura
  // para que "todos los demás símbolos" conozca el Γ completo antes de expandir.
  for (const state of program.states) {
    for (const rule of state.rules) {
      if (!rule.readOthers) {
        for (const readSymbol of rule.readSymbols) {
          if (isValidTapeSymbol(readSymbol)) {
            pushUniqueSymbol(gamma, readSymbol);
          }
        }
      }
      if (rule.write.mode === 'fixed' && isValidTapeSymbol(rule.write.symbol)) {
        pushUniqueSymbol(gamma, rule.write.symbol);
      }
    }
  }
  pushUniqueSymbol(gamma, BLANK_SYMBOL);

  const delta: Record<string, TMCompiledTransition> = {};

  for (const state of program.states) {
    const stateLabel = state.name.trim() || state.id;
    const seenReadSymbolsInState = new Set<string>();
    const explicitRules = state.rules.filter((rule) => !rule.readOthers);
    const othersRules = state.rules.filter((rule) => Boolean(rule.readOthers));

    for (const rule of explicitRules) {
      if (rule.readSymbols.length === 0) {
        issues.push({
          code: 'empty_read_symbols',
          severity: 'error',
          stateId: state.id,
          ruleId: rule.id,
          message: `En "${stateLabel}", una regla no tiene símbolos de lectura seleccionados.`,
        });
        continue;
      }

      validateRuleCommon(rule, state.id, stateLabel, stateById, issues);

      for (const readSymbol of rule.readSymbols) {
        if (!isValidTapeSymbol(readSymbol)) {
          issues.push({
            code: 'invalid_symbol',
            severity: 'error',
            stateId: state.id,
            ruleId: rule.id,
            message: `El símbolo de lectura "${readSymbol}" en "${stateLabel}" no es válido.`,
          });
          continue;
        }

        if (seenReadSymbolsInState.has(readSymbol)) {
          issues.push({
            code: 'non_deterministic_rule',
            severity: 'error',
            stateId: state.id,
            ruleId: rule.id,
            message: `Regla repetida en "${stateLabel}": ya definiste qué hacer cuando leés "${readSymbol}". En una MT determinista cada símbolo leído puede aparecer una sola vez por estado.`,
          });
          continue;
        }
        seenReadSymbolsInState.add(readSymbol);

        const writeSymbol =
          rule.write.mode === 'keep' ? readSymbol : rule.write.symbol;

        const key = makeTransitionKey(state.id, readSymbol);
        delta[key] = {
          transitionKey: key,
          fromStateId: state.id,
          readSymbol,
          writeSymbol,
          move: rule.move,
          toStateId: rule.nextStateId,
          label: formatTransitionLabel(readSymbol, writeSymbol, rule.move),
          sourceRuleBlockId: rule.id,
        };
      }
    }

    if (othersRules.length > 1) {
      for (const duplicateOthers of othersRules.slice(1)) {
        issues.push({
          code: 'non_deterministic_rule',
          severity: 'error',
          stateId: state.id,
          ruleId: duplicateOthers.id,
          message: `En "${stateLabel}" pusiste más de una regla "todos los demás". Dejá una sola para mantener el determinismo.`,
        });
      }
    }

    if (othersRules.length >= 1) {
      const othersRule = othersRules[0];
      validateRuleCommon(othersRule, state.id, stateLabel, stateById, issues);

      const uncoveredSymbols = gamma.filter(
        (symbol) => !seenReadSymbolsInState.has(symbol),
      );

      if (uncoveredSymbols.length === 0) {
        issues.push({
          code: 'empty_others_rule',
          severity: 'warning',
          stateId: state.id,
          ruleId: othersRule.id,
          message: `En "${stateLabel}", la regla "todos los demás" no cubre ningún símbolo porque ya definiste todos los de Γ.`,
        });
      } else {
        for (const readSymbol of uncoveredSymbols) {
          seenReadSymbolsInState.add(readSymbol);
          const writeSymbol =
            othersRule.write.mode === 'keep'
              ? readSymbol
              : othersRule.write.symbol;

          const key = makeTransitionKey(state.id, readSymbol);
          delta[key] = {
            transitionKey: key,
            fromStateId: state.id,
            readSymbol,
            writeSymbol,
            move: othersRule.move,
            toStateId: othersRule.nextStateId,
            label: formatTransitionLabel(readSymbol, writeSymbol, othersRule.move),
            sourceRuleBlockId: othersRule.id,
          };
        }
      }
    }
  }

  const hasErrors = issues.some((issue) => issue.severity === 'error');
  if (hasErrors) {
    return { compiled: null, issues };
  }

  const compiled: CompiledTM = {
    Q: program.states.map((state) => ({
      id: state.id,
      name: state.name.trim(),
    })),
    sigma,
    gamma,
    blank: BLANK_SYMBOL,
    q0: initialStates[0].id,
    F: finalStates.map((state) => state.id),
    delta,
  };

  return { compiled, issues };
}
