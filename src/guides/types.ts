export interface GuideOption {
  id: string;
  label: string;
  isCorrect: boolean;
  cabiReply: string;
}

export interface GuideBranchInfo {
  id: string;
  title: string;
  shortLabel: string;
  entryStepId: string;
  endStepId: string;
}

export interface GuideTryCase {
  input: string;
  expectedOutput: string;
  label: string;
}

export interface GuideStep {
  id: string;
  branchId?: string;
  question: string;
  options: GuideOption[];
  hints: string[];
  /** Texto exacto de la pieza desbloqueada, o null cuando el paso no suma pieza. */
  piece: string | null;
  tryCase?: GuideTryCase;
  nextStepId: string;
  branchIntroNote?: string;
}

export interface GuideFinalScreen {
  title: string;
  cabiPrompt: string;
  actionLabel: string;
  reflectionTitle: string;
  reflectionQuestions: string[];
}

export interface SocraticGuide {
  exerciseId: string;
  title: string;
  introNote: string;
  firstStepId: string;
  branches: GuideBranchInfo[];
  steps: GuideStep[];
  finalScreen: GuideFinalScreen;
}
