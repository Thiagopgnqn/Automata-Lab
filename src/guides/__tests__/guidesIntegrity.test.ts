import { describe, expect, it } from 'vitest';
import { ALL_GUIDES } from '../index';

describe('Integridad de datos de guías socráticas ("Cabi te pregunta")', () => {
  it('verifica que cada paso existe, es alcanzable desde el inicio, llega al final y tiene opción correcta', () => {
    expect(ALL_GUIDES.length).toBeGreaterThan(0);

    for (const guide of ALL_GUIDES) {
      const stepMap = new Map(guide.steps.map((step) => [step.id, step]));

      // IDs de paso únicos y firstStepId válido
      expect(stepMap.size).toBe(guide.steps.length);
      expect(stepMap.has(guide.firstStepId)).toBe(true);

      // Cada rama apunta a pasos existentes
      for (const branch of guide.branches) {
        expect(stepMap.has(branch.entryStepId)).toBe(true);
        expect(stepMap.has(branch.endStepId)).toBe(true);
      }

      // Cada paso tiene opciones válidas, al menos una correcta, respuestas no vacías y destino existente
      for (const step of guide.steps) {
        expect(step.question.trim().length).toBeGreaterThan(0);
        expect(step.options.length).toBeGreaterThanOrEqual(2);
        expect(step.hints.length).toBeGreaterThanOrEqual(1);

        const optionIds = new Set(step.options.map((opt) => opt.id));
        expect(optionIds.size).toBe(step.options.length);

        const correctCount = step.options.filter((opt) => opt.isCorrect).length;
        expect(correctCount).toBeGreaterThanOrEqual(1);

        for (const opt of step.options) {
          expect(opt.label.trim().length).toBeGreaterThan(0);
          expect(opt.cabiReply.trim().length).toBeGreaterThan(0);
        }

        for (const hint of step.hints) {
          expect(hint.trim().length).toBeGreaterThan(0);
        }

        const nextValid =
          step.nextStepId === 'final' || stepMap.has(step.nextStepId);
        expect(nextValid).toBe(true);
      }

      // Alcanzabilidad completa desde firstStepId (todos los pasos y el cierre 'final')
      const visited = new Set<string>();
      let reachedFinal = false;
      const queue: string[] = [guide.firstStepId];

      while (queue.length > 0) {
        const currId = queue.shift()!;
        if (currId === 'final') {
          reachedFinal = true;
          continue;
        }
        if (visited.has(currId)) {
          continue;
        }
        visited.add(currId);
        const step = stepMap.get(currId);
        expect(step).toBeDefined();
        if (step) {
          queue.push(step.nextStepId);
        }
      }

      expect(visited.size).toBe(guide.steps.length);
      expect(reachedFinal).toBe(true);
    }
  });
});
