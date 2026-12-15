import { BLANK_SYMBOL } from '../../core/types';
import type { CompiledTM, TMFormalDefinition, TMFormalDeltaRow } from './types';

/**
 * Construye la definición formal completa `MT = (Q, Σ, Γ, δ, q0, F, ƀ)`
 * a partir de una Máquina de Turing ya compilada.
 */
export function buildTMFormalDefinition(compiled: CompiledTM): TMFormalDefinition {
  const stateNameById = new Map(compiled.Q.map((state) => [state.id, state.name]));
  const stateOrder = new Map(compiled.Q.map((state, idx) => [state.id, idx]));

  const Q = compiled.Q.map((state) => state.name);
  const q0 = stateNameById.get(compiled.q0) ?? compiled.q0;
  const F = compiled.F.map((id) => stateNameById.get(id) ?? id);

  const delta: TMFormalDeltaRow[] = Object.values(compiled.delta)
    .sort((a, b) => {
      const orderDiff =
        (stateOrder.get(a.fromStateId) ?? 0) -
        (stateOrder.get(b.fromStateId) ?? 0);
      if (orderDiff !== 0) {
        return orderDiff;
      }
      return a.readSymbol.localeCompare(b.readSymbol);
    })
    .map((transition) => {
      const fromState = stateNameById.get(transition.fromStateId) ?? transition.fromStateId;
      const toState = stateNameById.get(transition.toStateId) ?? transition.toStateId;
      return {
        fromState,
        readSymbol: transition.readSymbol,
        toState,
        writeSymbol: transition.writeSymbol,
        move: transition.move,
        label: transition.label,
        equation: `δ(${fromState}, ${transition.readSymbol}) = (${toState}, ${transition.writeSymbol}, ${transition.move})`,
      };
    });

  const tupleHeader = 'MT = (Q, Σ, Γ, δ, q0, F, ƀ)' as const;
  const formattedLines = [
    tupleHeader,
    `Q = {${Q.join(', ')}}`,
    `Σ = {${compiled.sigma.join(', ')}}`,
    `Γ = {${compiled.gamma.join(', ')}}`,
    `q0 = ${q0}`,
    `F = {${F.join(', ')}}`,
    `ƀ = ${BLANK_SYMBOL}`,
    'δ:',
    ...delta.map((row) => `  ${row.equation}  [${row.label}]`),
  ];

  return {
    tupleHeader,
    Q,
    sigma: [...compiled.sigma],
    gamma: [...compiled.gamma],
    q0,
    F,
    blank: BLANK_SYMBOL,
    delta,
    formattedText: formattedLines.join('\n'),
  };
}
