import { describe, expect, it } from 'vitest';
import { compileTMProgram } from '../../engine/automata/tm/compiler';
import { runTMExerciseSuite } from '../../engine/automata/tm/simulator';
import type { TMBlockProgram } from '../../engine/automata/tm/types';
import { DEFAULT_TEST_STEP_LIMIT } from '../../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../../engine/core/types';
import { tmReplaceBaDeExercise } from '../../exercises/tm-replace-ba-de';
import {
  MACHINE_FILE_KIND,
  MACHINE_FILE_VERSION,
  MAX_MACHINE_FILE_BYTES,
  buildMachineFilename,
  createMachineExportPayload,
  parseAndValidateMachineImport,
  serializeMachineExport,
} from '../machineTransfer';

function createExercise1ReferenceProgramWithAux(): TMBlockProgram {
  return {
    inputAlphabet: [...tmReplaceBaDeExercise.sigma],
    auxiliarySymbols: ['X'],
    states: [
      {
        id: 'q0',
        name: 'q0',
        isInitial: true,
        isFinal: false,
        rules: [
          {
            id: 'r_q0_otros',
            readSymbols: ['A', 'C', 'E', 'F', 'G', 'H', 'I'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'r_q0_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_q0_d',
            readSymbols: ['D'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_D',
          },
          {
            id: 'r_q0_blank',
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
            id: 'r_qb_a',
            readSymbols: ['A'],
            write: { mode: 'fixed', symbol: 'G' },
            move: 'I',
            nextStateId: 'q_poner_F',
          },
          {
            id: 'r_qb_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_qb_d',
            readSymbols: ['D'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_D',
          },
          {
            id: 'r_qb_otros',
            readSymbols: ['C', 'E', 'F', 'G', 'H', 'I'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'r_qb_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'P',
            nextStateId: 'q_fin',
          },
        ],
      },
      {
        id: 'q_poner_F',
        name: 'q_poner_F',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_qf_b',
            readSymbols: ['B'],
            write: { mode: 'fixed', symbol: 'F' },
            move: 'D',
            nextStateId: 'q0',
          },
        ],
      },
      {
        id: 'q_vio_D',
        name: 'q_vio_D',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_qd_e',
            readSymbols: ['E'],
            write: { mode: 'fixed', symbol: 'I' },
            move: 'I',
            nextStateId: 'q_poner_H',
          },
          {
            id: 'r_qd_d',
            readSymbols: ['D'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_D',
          },
          {
            id: 'r_qd_b',
            readSymbols: ['B'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q_vio_B',
          },
          {
            id: 'r_qd_otros',
            readSymbols: ['A', 'C', 'F', 'G', 'H', 'I'],
            write: { mode: 'keep' },
            move: 'D',
            nextStateId: 'q0',
          },
          {
            id: 'r_qd_blank',
            readSymbols: [BLANK_SYMBOL],
            write: { mode: 'keep' },
            move: 'P',
            nextStateId: 'q_fin',
          },
        ],
      },
      {
        id: 'q_poner_H',
        name: 'q_poner_H',
        isInitial: false,
        isFinal: false,
        rules: [
          {
            id: 'r_qh_d',
            readSymbols: ['D'],
            write: { mode: 'fixed', symbol: 'H' },
            move: 'D',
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

describe('Exportar e importar máquinas (.json)', () => {
  it('hace ida y vuelta completa preservando ejercicio, auxiliares, posiciones y resultados de casos', () => {
    const program = createExercise1ReferenceProgramWithAux();
    const positions = {
      q0: { x: 120, y: 200 },
      q_vio_B: { x: 340, y: 120 },
      q_fin: { x: 640, y: 220 },
    };

    const exported = createMachineExportPayload({
      name: 'Solución Ej 1',
      exerciseId: tmReplaceBaDeExercise.id,
      program,
      nodePositions: positions,
    });
    expect(exported.kind).toBe(MACHINE_FILE_KIND);
    expect(exported.version).toBe(MACHINE_FILE_VERSION);
    expect(exported.auxiliarySymbols).toEqual(['X']);
    expect(buildMachineFilename(exported.name)).toBe('automata-lab-solucion-ej-1.json');

    const jsonText = serializeMachineExport(exported);
    const imported = parseAndValidateMachineImport(jsonText);
    expect(imported.ok).toBe(true);
    if (!imported.ok) {
      throw new Error(imported.error);
    }

    expect(imported.data.exerciseId).toBe(tmReplaceBaDeExercise.id);
    expect(imported.data.program.auxiliarySymbols).toEqual(['X']);
    expect(imported.data.nodePositions).toEqual(positions);

    const compiledOriginal = compileTMProgram(program);
    const compiledImported = compileTMProgram(imported.data.program);
    expect(compiledOriginal.compiled).not.toBeNull();
    expect(compiledImported.compiled).not.toBeNull();

    const suiteOriginal = runTMExerciseSuite(
      compiledOriginal.compiled!,
      tmReplaceBaDeExercise,
      DEFAULT_TEST_STEP_LIMIT,
    );
    const suiteImported = runTMExerciseSuite(
      compiledImported.compiled!,
      tmReplaceBaDeExercise,
      DEFAULT_TEST_STEP_LIMIT,
    );

    expect(suiteImported.allPassed).toBe(true);
    expect(suiteImported.passedCount).toBe(suiteOriginal.passedCount);
    expect(
      suiteImported.results.map((r) => r.formattedActualOutput),
    ).toEqual(suiteOriginal.results.map((r) => r.formattedActualOutput));
  });

  it('rechaza archivos inválidos, de otra versión, demasiado grandes o con datos corruptos', () => {
    const valid = createMachineExportPayload({
      name: 'Test',
      exerciseId: tmReplaceBaDeExercise.id,
      program: createExercise1ReferenceProgramWithAux(),
      nodePositions: {},
    });

    // 1. Demasiado grande
    const tooBig = parseAndValidateMachineImport(
      '{"a":1}',
      MAX_MACHINE_FILE_BYTES + 1,
    );
    expect(tooBig.ok).toBe(false);

    // 2. JSON malformado
    expect(parseAndValidateMachineImport('{no-es-json').ok).toBe(false);

    // 3. Otra versión
    const wrongVersion = parseAndValidateMachineImport(
      JSON.stringify({ ...valid, version: 99 }),
    );
    expect(wrongVersion.ok).toBe(false);
    if (!wrongVersion.ok) {
      expect(wrongVersion.error).toContain('versión');
    }

    // 4. Kind incorrecto
    expect(
      parseAndValidateMachineImport(JSON.stringify({ ...valid, kind: 'otro' })).ok,
    ).toBe(false);

    // 5. Ejercicio inexistente
    expect(
      parseAndValidateMachineImport(
        JSON.stringify({ ...valid, exerciseId: 'no-existe' }),
      ).ok,
    ).toBe(false);

    // 6. Movimiento inválido ('R' en vez de 'D')
    const badMove = structuredClone(valid);
    badMove.program.states[0].rules[0].move = 'R' as unknown as 'D';
    expect(parseAndValidateMachineImport(JSON.stringify(badMove)).ok).toBe(false);

    // 7. Destino inexistente
    const badTarget = structuredClone(valid);
    badTarget.program.states[0].rules[0].nextStateId = 'estado_fantasma';
    expect(parseAndValidateMachineImport(JSON.stringify(badTarget)).ok).toBe(
      false,
    );

    // 8. Símbolo fuera de Γ
    const badSymbol = structuredClone(valid);
    badSymbol.program.states[0].rules[0].readSymbols = ['Z'];
    expect(parseAndValidateMachineImport(JSON.stringify(badSymbol)).ok).toBe(
      false,
    );

    // 9. Sin estados
    const noStates = structuredClone(valid);
    noStates.program.states = [];
    expect(parseAndValidateMachineImport(JSON.stringify(noStates)).ok).toBe(
      false,
    );

    // 10. Coordenadas inválidas
    const badPos = {
      ...valid,
      nodePositions: { q0: { x: 'NaN', y: 10 } },
    };
    expect(parseAndValidateMachineImport(JSON.stringify(badPos)).ok).toBe(false);
  });
});
