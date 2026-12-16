import { describe, expect, it } from 'vitest';
import { compileTMProgram } from '../../engine/automata/tm/compiler';
import type { TMBlockProgram } from '../../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../../engine/core/types';
import { tmReplaceBaDeExercise } from '../../exercises/tm-replace-ba-de';
import { buildStandaloneGraphSvg } from '../components/FormalAndGraph/exportGraph';
import { buildPositionedGraph } from '../components/FormalAndGraph/graphLayout';
import { buildStateColorMap } from '../stateColors';

function createSampleProgram(): TMBlockProgram {
  return {
    inputAlphabet: [...tmReplaceBaDeExercise.sigma],
    auxiliarySymbols: [],
    states: [
      {
        id: 'q0',
        name: 'q0',
        isInitial: true,
        isFinal: false,
        rules: [
          {
            id: 'r_loop',
            readSymbols: ['A', 'C'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'r_to_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_done',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'P',
            nextStateId: 'q_fin',
          },
        ],
      },
      {
        id: 'q_vio_B',
        name: 'q_vio_B',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_back',
            readSymbols: ['A'],
            write: { mode: 'fixed', symbol: 'G' },
            move: 'I',
            nextStateId: 'q0',
          },
        ],
      },
      {
        id: 'q_fin',
        name: 'q_fin',
        isInitial: false,
        isFinal: true,
        rules: [],
      },
    ],
  };
}

describe('Exportación de grafo SVG autocontenido', () => {
  it('genera SVG con estilos inline explícitos, sin clases CSS Modules ni variables CSS', () => {
    const program = createSampleProgram();
    const { compiled, issues } = compileTMProgram(program);
    const positioned = buildPositionedGraph({
      program,
      compiled,
      issues,
      nodePositions: {},
      compactLabels: true,
    });
    const colors = buildStateColorMap(program.states);

    const { svg, width, height } = buildStandaloneGraphSvg(positioned, colors);

    expect(width).toBeGreaterThanOrEqual(320);
    expect(height).toBeGreaterThanOrEqual(220);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('fill="#FFFDF8"');
    expect(svg).toContain('id="tm-arrow"');
    expect(svg).toContain('fill="none" stroke="#1F1E1C"');
    expect(svg).toContain('marker-end="url(#tm-arrow)"');
    expect(svg).toContain("font-family=\"'JetBrains Mono'");
    expect(svg).toContain('q0');
    expect(svg).toContain('q_vio_B');
    expect(svg).toContain('q_fin');
    expect(svg).toContain('A,C;=,D');

    // No depende de CSS Modules, variables CSS ni paths invisibles edgeHit.
    expect(svg).not.toContain('var(--');
    expect(svg).not.toContain('class="');
    expect(svg).not.toContain('edgeHit');
  });
});
