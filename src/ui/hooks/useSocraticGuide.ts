import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GuideOption, GuideStep, SocraticGuide } from '../../guides/types';

export const GUIDE_STORAGE_VERSION = 1;
const GUIDE_STORAGE_PREFIX = 'automata-lab:v1:guide:';
const RESET_UNDO_MS = 7000;

export type GuideBranchStatus = 'pending' | 'active' | 'done';

export interface GuideBranchProgress {
  id: string;
  shortLabel: string;
  status: GuideBranchStatus;
}

export interface UnlockedPieceItem {
  stepId: string;
  piece: string;
}

interface StoredGuideProgress {
  version: number;
  currentStepId: string;
  completedStepIds: string[];
  selectedOptionByStep: Record<string, string>;
  revealedHintsByStep: Record<string, number>;
  optionOrderByStep: Record<string, string[]>;
}

function getGuideStorageKey(exerciseId: string): string {
  return `${GUIDE_STORAGE_PREFIX}${exerciseId}`;
}

function shuffleIds(ids: string[]): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function buildAllShuffledOrders(guide: SocraticGuide): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const step of guide.steps) {
    map[step.id] = shuffleIds(step.options.map((opt) => opt.id));
  }
  return map;
}

function createFreshProgress(guide: SocraticGuide): StoredGuideProgress {
  return {
    version: GUIDE_STORAGE_VERSION,
    currentStepId: guide.firstStepId,
    completedStepIds: [],
    selectedOptionByStep: {},
    revealedHintsByStep: {},
    optionOrderByStep: buildAllShuffledOrders(guide),
  };
}

function normalizeProgress(
  raw: unknown,
  guide: SocraticGuide,
): StoredGuideProgress {
  const stepMap = new Map(guide.steps.map((s) => [s.id, s]));
  const fresh = createFreshProgress(guide);
  if (!raw || typeof raw !== 'object') {
    return fresh;
  }
  const candidate = raw as Partial<StoredGuideProgress>;
  if (candidate.version !== GUIDE_STORAGE_VERSION) {
    return fresh;
  }

  const currentStepId =
    typeof candidate.currentStepId === 'string' &&
    (candidate.currentStepId === 'final' || stepMap.has(candidate.currentStepId))
      ? candidate.currentStepId
      : guide.firstStepId;

  const completedStepIds = Array.isArray(candidate.completedStepIds)
    ? Array.from(
        new Set(
          candidate.completedStepIds.filter(
            (id): id is string => typeof id === 'string' && stepMap.has(id),
          ),
        ),
      )
    : [];

  const selectedOptionByStep: Record<string, string> = {};
  if (
    candidate.selectedOptionByStep &&
    typeof candidate.selectedOptionByStep === 'object'
  ) {
    for (const [stepId, optionId] of Object.entries(
      candidate.selectedOptionByStep,
    )) {
      const step = stepMap.get(stepId);
      if (
        step &&
        typeof optionId === 'string' &&
        step.options.some((opt) => opt.id === optionId)
      ) {
        selectedOptionByStep[stepId] = optionId;
      }
    }
  }

  const revealedHintsByStep: Record<string, number> = {};
  if (
    candidate.revealedHintsByStep &&
    typeof candidate.revealedHintsByStep === 'object'
  ) {
    for (const [stepId, count] of Object.entries(
      candidate.revealedHintsByStep,
    )) {
      const step = stepMap.get(stepId);
      if (step && typeof count === 'number' && Number.isFinite(count)) {
        revealedHintsByStep[stepId] = Math.min(
          step.hints.length,
          Math.max(0, Math.floor(count)),
        );
      }
    }
  }

  const optionOrderByStep: Record<string, string[]> = {};
  for (const step of guide.steps) {
    const validIds = step.options.map((o) => o.id);
    const savedOrder = candidate.optionOrderByStep?.[step.id];
    const hasExactIds =
      Array.isArray(savedOrder) &&
      savedOrder.length === validIds.length &&
      validIds.every((id) => savedOrder.includes(id));
    optionOrderByStep[step.id] = hasExactIds
      ? [...savedOrder]
      : fresh.optionOrderByStep[step.id];
  }

  return {
    version: GUIDE_STORAGE_VERSION,
    currentStepId,
    completedStepIds,
    selectedOptionByStep,
    revealedHintsByStep,
    optionOrderByStep,
  };
}

function loadGuideProgress(guide: SocraticGuide): StoredGuideProgress {
  if (typeof window === 'undefined') {
    return createFreshProgress(guide);
  }
  try {
    const raw = window.localStorage.getItem(getGuideStorageKey(guide.exerciseId));
    if (!raw) {
      return createFreshProgress(guide);
    }
    return normalizeProgress(JSON.parse(raw), guide);
  } catch {
    return createFreshProgress(guide);
  }
}

function saveGuideProgress(
  exerciseId: string,
  progress: StoredGuideProgress,
): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(
      getGuideStorageKey(exerciseId),
      JSON.stringify(progress),
    );
  } catch {
    // Si localStorage falla, mantenemos el progreso en memoria sin bloquear la app.
  }
}

export interface UseSocraticGuideResult {
  currentStepId: string;
  currentStep: GuideStep | null;
  currentStepIndex: number;
  totalSteps: number;
  isFinalScreen: boolean;
  orderedOptions: GuideOption[];
  selectedOption: GuideOption | null;
  triedWrongOptionIds: string[];
  isCurrentStepCompleted: boolean;
  revealedHints: string[];
  hasMoreHints: boolean;
  unlockedPieces: UnlockedPieceItem[];
  totalPieceCount: number;
  completedCount: number;
  branchProgress: GuideBranchProgress[];
  canGoPrev: boolean;
  canUndoReset: boolean;
  selectOption: (optionId: string) => void;
  revealNextHint: () => void;
  goNext: () => void;
  goPrev: () => void;
  resetGuide: () => void;
  undoResetGuide: () => void;
}

/**
 * Administra el recorrido socrático "Cabi te pregunta" para el ejercicio activo,
 * con persistencia en localStorage, mezcla de opciones, pistas progresivas y deshacer reinicio.
 */
export function useSocraticGuide(
  guide: SocraticGuide | null,
): UseSocraticGuideResult | null {
  const [progress, setProgress] = useState<StoredGuideProgress | null>(() =>
    guide ? loadGuideProgress(guide) : null,
  );
  const [wrongAttemptsByStep, setWrongAttemptsByStep] = useState<
    Record<string, string[]>
  >({});
  const [resetUndoBackup, setResetUndoBackup] =
    useState<StoredGuideProgress | null>(null);

  const prevExerciseIdRef = useRef<string | null>(guide?.exerciseId ?? null);

  useEffect(() => {
    const nextId = guide?.exerciseId ?? null;
    if (prevExerciseIdRef.current !== nextId) {
      prevExerciseIdRef.current = nextId;
      setProgress(guide ? loadGuideProgress(guide) : null);
      setWrongAttemptsByStep({});
      setResetUndoBackup(null);
    }
  }, [guide]);

  useEffect(() => {
    if (guide && progress) {
      saveGuideProgress(guide.exerciseId, progress);
    }
  }, [guide, progress]);

  useEffect(() => {
    if (!resetUndoBackup) {
      return;
    }
    const timer = window.setTimeout(() => {
      setResetUndoBackup(null);
    }, RESET_UNDO_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [resetUndoBackup]);

  const selectOption = useCallback(
    (optionId: string) => {
      if (!guide) {
        return;
      }
      setProgress((prev) => {
        if (!prev) {
          return prev;
        }
        const step = guide.steps.find((s) => s.id === prev.currentStepId);
        if (!step) {
          return prev;
        }
        const chosen = step.options.find((opt) => opt.id === optionId);
        if (!chosen) {
          return prev;
        }

        if (!chosen.isCorrect) {
          setWrongAttemptsByStep((curr) => {
            const existing = curr[step.id] ?? [];
            if (existing.includes(optionId)) {
              return curr;
            }
            return { ...curr, [step.id]: [...existing, optionId] };
          });
        }

        const nextCompleted =
          chosen.isCorrect && !prev.completedStepIds.includes(step.id)
            ? [...prev.completedStepIds, step.id]
            : prev.completedStepIds;

        return {
          ...prev,
          completedStepIds: nextCompleted,
          selectedOptionByStep: {
            ...prev.selectedOptionByStep,
            [step.id]: optionId,
          },
        };
      });
    },
    [guide],
  );

  const revealNextHint = useCallback(() => {
    if (!guide) {
      return;
    }
    setProgress((prev) => {
      if (!prev) {
        return prev;
      }
      const step = guide.steps.find((s) => s.id === prev.currentStepId);
      if (!step) {
        return prev;
      }
      const currCount = prev.revealedHintsByStep[step.id] ?? 0;
      if (currCount >= step.hints.length) {
        return prev;
      }
      return {
        ...prev,
        revealedHintsByStep: {
          ...prev.revealedHintsByStep,
          [step.id]: currCount + 1,
        },
      };
    });
  }, [guide]);

  const goNext = useCallback(() => {
    if (!guide) {
      return;
    }
    setProgress((prev) => {
      if (!prev) {
        return prev;
      }
      const step = guide.steps.find((s) => s.id === prev.currentStepId);
      if (!step || !prev.completedStepIds.includes(step.id)) {
        return prev;
      }
      return {
        ...prev,
        currentStepId: step.nextStepId,
      };
    });
  }, [guide]);

  const goPrev = useCallback(() => {
    if (!guide) {
      return;
    }
    setProgress((prev) => {
      if (!prev) {
        return prev;
      }
      if (prev.currentStepId === 'final') {
        const lastStep = guide.steps[guide.steps.length - 1];
        return lastStep
          ? { ...prev, currentStepId: lastStep.id }
          : prev;
      }
      const prevStep = guide.steps.find(
        (step) => step.nextStepId === prev.currentStepId,
      );
      return prevStep ? { ...prev, currentStepId: prevStep.id } : prev;
    });
  }, [guide]);

  const resetGuide = useCallback(() => {
    if (!guide) {
      return;
    }
    setProgress((prev) => {
      if (prev) {
        setResetUndoBackup(prev);
      }
      return createFreshProgress(guide);
    });
    setWrongAttemptsByStep({});
  }, [guide]);

  const undoResetGuide = useCallback(() => {
    if (!resetUndoBackup) {
      return;
    }
    setProgress(resetUndoBackup);
    setResetUndoBackup(null);
  }, [resetUndoBackup]);

  return useMemo(() => {
    if (!guide || !progress) {
      return null;
    }

    const isFinalScreen = progress.currentStepId === 'final';
    const currentStepIndex = isFinalScreen
      ? guide.steps.length
      : guide.steps.findIndex((s) => s.id === progress.currentStepId);
    const currentStep =
      !isFinalScreen && currentStepIndex >= 0
        ? guide.steps[currentStepIndex]
        : null;

    const orderedOptions: GuideOption[] = currentStep
      ? (progress.optionOrderByStep[currentStep.id] ?? [])
          .map((optId) => currentStep.options.find((opt) => opt.id === optId))
          .filter((opt): opt is GuideOption => Boolean(opt))
      : [];

    const selectedId = currentStep
      ? progress.selectedOptionByStep[currentStep.id]
      : undefined;
    const selectedOption =
      currentStep && selectedId
        ? currentStep.options.find((opt) => opt.id === selectedId) ?? null
        : null;

    const triedWrongOptionIds = currentStep
      ? wrongAttemptsByStep[currentStep.id] ?? []
      : [];

    const isCurrentStepCompleted = currentStep
      ? progress.completedStepIds.includes(currentStep.id)
      : false;

    const revealedCount = currentStep
      ? progress.revealedHintsByStep[currentStep.id] ?? 0
      : 0;
    const revealedHints = currentStep
      ? currentStep.hints.slice(0, revealedCount)
      : [];
    const hasMoreHints = currentStep
      ? revealedCount < currentStep.hints.length
      : false;

    const unlockedPieces: UnlockedPieceItem[] = [];
    for (const step of guide.steps) {
      if (step.piece && progress.completedStepIds.includes(step.id)) {
        unlockedPieces.push({ stepId: step.id, piece: step.piece });
      }
    }

    const totalPieceCount = guide.steps.filter((s) => s.piece !== null).length;

    const branchProgress: GuideBranchProgress[] = guide.branches.map(
      (branch) => {
        const branchStepIds = guide.steps
          .filter((s) => s.branchId === branch.id)
          .map((s) => s.id);
        const allDone =
          branchStepIds.length > 0 &&
          branchStepIds.every((id) => progress.completedStepIds.includes(id));

        if (allDone && currentStep?.branchId !== branch.id) {
          return {
            id: branch.id,
            shortLabel: branch.shortLabel,
            status: 'done',
          };
        }
        if (currentStep?.branchId === branch.id) {
          return {
            id: branch.id,
            shortLabel: branch.shortLabel,
            status: 'active',
          };
        }
        return {
          id: branch.id,
          shortLabel: branch.shortLabel,
          status: 'pending',
        };
      },
    );

    const canGoPrev =
      isFinalScreen ||
      guide.steps.some((step) => step.nextStepId === progress.currentStepId);

    return {
      currentStepId: progress.currentStepId,
      currentStep,
      currentStepIndex,
      totalSteps: guide.steps.length,
      isFinalScreen,
      orderedOptions,
      selectedOption,
      triedWrongOptionIds,
      isCurrentStepCompleted,
      revealedHints,
      hasMoreHints,
      unlockedPieces,
      totalPieceCount,
      completedCount: progress.completedStepIds.length,
      branchProgress,
      canGoPrev,
      canUndoReset: Boolean(resetUndoBackup),
      selectOption,
      revealNextHint,
      goNext,
      goPrev,
      resetGuide,
      undoResetGuide,
    };
  }, [
    guide,
    progress,
    wrongAttemptsByStep,
    resetUndoBackup,
    selectOption,
    revealNextHint,
    goNext,
    goPrev,
    resetGuide,
    undoResetGuide,
  ]);
}
