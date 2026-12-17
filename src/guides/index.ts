import { tmFinalCopiarOrdenarGuide } from './tm-final-copiar-ordenar';
import type { SocraticGuide } from './types';

export * from './types';
export { tmFinalCopiarOrdenarGuide } from './tm-final-copiar-ordenar';

/** Lista de guías socráticas registradas para reutilizar con cualquier ejercicio. */
export const ALL_GUIDES: SocraticGuide[] = [tmFinalCopiarOrdenarGuide];

const GUIDES_BY_EXERCISE_ID = new Map<string, SocraticGuide>(
  ALL_GUIDES.map((guide) => [guide.exerciseId, guide]),
);

/** Devuelve la guía socrática del ejercicio indicado, o null si todavía no tiene una. */
export function getGuideForExercise(exerciseId: string): SocraticGuide | null {
  return GUIDES_BY_EXERCISE_ID.get(exerciseId) ?? null;
}
