import { describe, expect, it } from 'vitest';
import { compileTMProgram } from '../../engine/automata/tm/compiler';
import { runTMExerciseSuite } from '../../engine/automata/tm/simulator';
import { DEFAULT_TEST_STEP_LIMIT } from '../../engine/automata/tm/types';
import { tmDemoBinaryIncExercise } from '../../exercises/tm-demo-binary-inc';
import {
  createMachineExportPayload,
  parseAndValidateMachineImport,
  serializeMachineExport,
} from '../machineTransfer';

describe('Máquina de prueba lista para ejecutar (Sumar 1 en binario)', () => {
  it('compila limpio y aprueba los 5 casos de prueba desde el arranque', () => {
    expect(tmDemoBinaryIncExercise.initialProgram).toBeDefined();
    const program = tmDemoBinaryIncExercise.initialProgram!();

    const { compiled, issues } = compileTMProgram(program);
    expect(compiled).not.toBeNull();
    expect(issues).toEqual([]);

    const suite = runTMExerciseSuite(
      compiled!,
      tmDemoBinaryIncExercise,
      DEFAULT_TEST_STEP_LIMIT,
    );
    expect(suite.allPassed).toBe(true);
    expect(suite.passedCount).toBe(5);
    expect(suite.totalCount).toBe(5);
  });

  it('soporta exportar e importar en .json conservando su funcionamiento', () => {
    const program = tmDemoBinaryIncExercise.initialProgram!();
    const payload = createMachineExportPayload({
      name: tmDemoBinaryIncExercise.title,
      exerciseId: tmDemoBinaryIncExercise.id,
      program,
      nodePositions: { q_buscar: { x: 100, y: 120 } },
    });

    const parsed = parseAndValidateMachineImport(serializeMachineExport(payload));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      throw new Error(parsed.error);
    }
    expect(parsed.data.exerciseId).toBe(tmDemoBinaryIncExercise.id);
    expect(parsed.data.program.states).toHaveLength(3);
  });
});
