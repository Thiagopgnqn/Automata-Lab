import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  getMuted,
  playAccept,
  playRejectOrLimit,
  toggleMuted,
} from '../audio/soundEngine';
import { runTMExerciseSuite } from '../engine/automata/tm/simulator';
import {
  DEFAULT_TEST_STEP_LIMIT,
  type TMExerciseSuiteResult,
} from '../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../engine/core/types';
import {
  TM_EXERCISES,
  TM_FREE_LAB_PRESET,
  getTMExerciseById,
  tmReplaceBaDeExercise,
} from '../exercises';
import styles from './App.module.css';
import { BlockEditor } from './components/BlockEditor/BlockEditor';
import { ExerciseSidebar } from './components/ExerciseSidebar/ExerciseSidebar';
import { FirstVisitTour } from './components/FirstVisitTour/FirstVisitTour';
import {
  hasSeenFirstVisitTour,
  markFirstVisitTourSeen,
} from './components/FirstVisitTour/tourStorage';
import { FormalAndGraph } from './components/FormalAndGraph/FormalAndGraph';
import { TapeStage } from './components/TapeStage/TapeStage';
import { TopBanner } from './components/TopBanner/TopBanner';
import { useExerciseProgram } from './hooks/useExerciseProgram';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import {
  getCabiSpeaks,
  setCabiSpeaks,
  type EvaluationFeedback,
} from './hooks/useMascotMood';
import { useTMSimulation } from './hooks/useTMSimulation';
import { buildStateColorMap } from './stateColors';

type WorkspaceTab = 'blocks' | 'graph';

// Hoja de expresiones exclusiva de desarrollo; en producción no se importa ni se empaqueta.
const DevMascotSheet = import.meta.env.DEV
  ? lazy(() =>
      import('./components/Mascot/MascotSheet').then((mod) => ({
        default: mod.MascotSheet,
      })),
    )
  : null;

function getSigmaForExercise(exerciseId: string): string[] {
  if (exerciseId === TM_FREE_LAB_PRESET.id) {
    return TM_FREE_LAB_PRESET.createInitialProgram().inputAlphabet;
  }
  return getTMExerciseById(exerciseId).sigma;
}

export function App() {
  const [selectedId, setSelectedId] = useState<string>(tmReplaceBaDeExercise.id);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('blocks');
  const [muted, setMuted] = useState<boolean>(() => getMuted());
  const [cabiSpeaks, setCabiSpeaksState] = useState<boolean>(() =>
    getCabiSpeaks(),
  );
  const [tourOpen, setTourOpen] = useState<boolean>(
    () => !hasSeenFirstVisitTour(),
  );
  const [tourTriggerCount, setTourTriggerCount] = useState<number>(0);
  const [suiteResult, setSuiteResult] = useState<TMExerciseSuiteResult | null>(
    null,
  );
  const [evaluationFeedback, setEvaluationFeedback] =
    useState<EvaluationFeedback | null>(null);
  const [isMascotSheet, setIsMascotSheet] = useState<boolean>(
    () =>
      import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      window.location.hash === '#mascota',
  );

  useEffect(() => {
    if (!import.meta.env.DEV) {
      return;
    }
    const syncHash = () => {
      setIsMascotSheet(window.location.hash === '#mascota');
    };
    window.addEventListener('hashchange', syncHash);
    return () => {
      window.removeEventListener('hashchange', syncHash);
    };
  }, []);

  const isFreeLab = selectedId === TM_FREE_LAB_PRESET.id;
  const selectedExercise = useMemo(
    () => TM_EXERCISES.find((item) => item.id === selectedId) ?? null,
    [selectedId],
  );

  const exerciseSigma = useMemo(
    () => getSigmaForExercise(selectedId),
    [selectedId],
  );

  const editor = useExerciseProgram(selectedId, exerciseSigma);

  const simulation = useTMSimulation(
    editor.compiled,
    tmReplaceBaDeExercise.defaultTapeInput,
  );

  useEffect(() => {
    setSuiteResult(null);
    setEvaluationFeedback(null);
  }, [selectedId, editor.compiled]);

  const stateColors = useMemo(
    () => buildStateColorMap(editor.program.states),
    [editor.program.states],
  );

  const stateNames = useMemo(
    () =>
      editor.program.states.map((s) => s.name.trim()).filter(Boolean),
    [editor.program.states],
  );

  const handleToggleMute = useCallback(() => {
    setMuted(toggleMuted());
  }, []);

  const handleToggleCabiSpeaks = useCallback(() => {
    setCabiSpeaksState((prev) => {
      const next = !prev;
      setCabiSpeaks(next);
      return next;
    });
  }, []);

  const handleSelectExercise = useCallback(
    (nextId: string) => {
      setSelectedId(nextId);
      const found = TM_EXERCISES.find((item) => item.id === nextId);
      const defaultInput = found
        ? found.defaultTapeInput
        : TM_FREE_LAB_PRESET.defaultTapeInput;
      setEvaluationFeedback(null);
      simulation.reset(defaultInput);
    },
    [simulation],
  );

  const handleLoadTestCase = useCallback(
    (input: string) => {
      setEvaluationFeedback(null);
      simulation.reset(input);
    },
    [simulation],
  );

  const handleRunSuite = useCallback(() => {
    if (!editor.compiled || !selectedExercise) {
      return;
    }
    const result = runTMExerciseSuite(
      editor.compiled,
      selectedExercise,
      DEFAULT_TEST_STEP_LIMIT,
    );
    setSuiteResult(result);
    setEvaluationFeedback({
      allPassed: result.allPassed,
      passedCount: result.passedCount,
      totalCount: result.totalCount,
    });
    if (result.allPassed) {
      playAccept();
    } else {
      playRejectOrLimit();
    }
  }, [editor.compiled, selectedExercise]);

  const handleStepForward = useCallback(() => {
    setEvaluationFeedback(null);
    simulation.stepForward();
  }, [simulation]);

  const handleStepBackward = useCallback(() => {
    setEvaluationFeedback(null);
    simulation.stepBackward();
  }, [simulation]);

  const handleTogglePlay = useCallback(() => {
    setEvaluationFeedback(null);
    simulation.togglePlay();
  }, [simulation]);

  const handleReset = useCallback(
    (nextInput?: string) => {
      setEvaluationFeedback(null);
      simulation.reset(nextInput);
    },
    [simulation],
  );

  const handleDismissTour = useCallback(() => {
    markFirstVisitTourSeen();
    setTourOpen(false);
  }, []);

  const handleReopenTour = useCallback(() => {
    setTourOpen(true);
    setTourTriggerCount((count) => count + 1);
  }, []);

  useKeyboardShortcuts({
    onTogglePlay: handleTogglePlay,
    onStepForward: handleStepForward,
    onStepBackward: handleStepBackward,
    onReset: () => handleReset(),
    onToggleMute: handleToggleMute,
  });

  if (import.meta.env.DEV && isMascotSheet && DevMascotSheet) {
    return (
      <Suspense fallback={null}>
        <DevMascotSheet />
      </Suspense>
    );
  }

  const sigma = editor.compiled?.sigma ?? editor.program.inputAlphabet;
  const gamma =
    editor.compiled?.gamma ??
    Array.from(
      new Set([
        ...editor.program.inputAlphabet.filter((s) => s !== BLANK_SYMBOL),
        ...editor.program.auxiliarySymbols.filter((s) => s !== BLANK_SYMBOL),
        BLANK_SYMBOL,
      ]),
    );

  const activeStateId = simulation.snapshot?.stateId ?? null;
  const activeTransition = simulation.snapshot?.lastAppliedTransition ?? null;
  const activeRuleBlockId = activeTransition?.sourceRuleBlockId ?? null;
  const currentStateColor = activeStateId
    ? stateColors[activeStateId]
    : stateColors[editor.program.states[0]?.id ?? ''];

  return (
    <div className={styles.shell}>
      <TopBanner
        muted={muted}
        onToggleMute={handleToggleMute}
        cabiSpeaks={cabiSpeaks}
        onToggleCabiSpeaks={handleToggleCabiSpeaks}
        onOpenTour={handleReopenTour}
      />

      <div className={styles.workspace}>
        <ExerciseSidebar
          exercises={TM_EXERCISES}
          freeLabPreset={TM_FREE_LAB_PRESET}
          selectedId={selectedId}
          isFreeLab={isFreeLab}
          allowAuxiliarySymbols={
            isFreeLab || Boolean(selectedExercise?.allowAuxiliarySymbols)
          }
          sigma={sigma}
          auxiliarySymbols={editor.program.auxiliarySymbols}
          gamma={gamma}
          stateNames={stateNames}
          activeTapeInput={simulation.tapeInput}
          isCompiled={Boolean(editor.compiled)}
          suiteResult={suiteResult}
          undoNotice={editor.undoNotice}
          onSelectExercise={handleSelectExercise}
          onLoadTestCase={handleLoadTestCase}
          onRunSuite={handleRunSuite}
          onAddAuxSymbol={editor.addAuxiliarySymbol}
          onRemoveAuxSymbol={editor.removeAuxiliarySymbol}
          onAddInputSymbol={editor.addInputSymbol}
          onRemoveInputSymbol={editor.removeInputSymbol}
          onUndo={editor.undo}
          onOpenGraphTab={() => setActiveTab('graph')}
        />

        <main className={styles.mainColumn}>
          <FirstVisitTour
            open={tourOpen}
            reopenSignal={tourTriggerCount}
            onDismiss={handleDismissTour}
          />
          <TapeStage
            session={simulation.session}
            snapshot={simulation.snapshot}
            currentStateName={simulation.currentStateName}
            currentStateColor={currentStateColor}
            stateNames={stateNames}
            isCompiled={Boolean(editor.compiled)}
            compileIssues={editor.issues}
            evaluationFeedback={evaluationFeedback}
            tapeInput={simulation.tapeInput}
            formattedOutput={simulation.formattedOutput}
            isPlaying={simulation.isPlaying}
            speed={simulation.speed}
            lastWritePulse={simulation.lastWritePulse}
            cabiSpeaks={cabiSpeaks}
            onSpeedChange={simulation.setSpeed}
            onStepForward={handleStepForward}
            onStepBackward={handleStepBackward}
            onTogglePlay={handleTogglePlay}
            onReset={handleReset}
            onExtendLimit={simulation.extendLimit}
          />

          <div
            className={styles.tabsBar}
            role="tablist"
            aria-label="Vistas del autómata"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'blocks'}
              className={`${styles.tabBtn} ${
                activeTab === 'blocks' ? styles.tabActive : ''
              }`}
              onClick={() => setActiveTab('blocks')}
            >
              1. Bloques
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'graph'}
              className={`${styles.tabBtn} ${
                activeTab === 'graph' ? styles.tabActive : ''
              }`}
              onClick={() => setActiveTab('graph')}
            >
              2. Grafo y MT formal
            </button>
          </div>

          {activeTab === 'blocks' ? (
            <BlockEditor
              program={editor.program}
              issues={editor.issues}
              stateColors={stateColors}
              activeStateId={activeStateId}
              activeRuleBlockId={activeRuleBlockId}
              undoNotice={editor.undoNotice}
              canUndo={editor.canUndo}
              canRedo={editor.canRedo}
              onAddState={editor.addState}
              onUpdateStateName={editor.updateStateName}
              onToggleInitial={editor.toggleInitialState}
              onToggleFinal={editor.toggleFinalState}
              onDeleteState={editor.deleteState}
              onAddRule={editor.addRule}
              onUpdateRule={editor.updateRule}
              onDeleteRule={editor.deleteRule}
              onResetEmpty={editor.resetProgramToEmpty}
              onUndo={editor.undo}
              onRedo={editor.redo}
              onDismissUndo={editor.dismissUndo}
            />
          ) : (
            <FormalAndGraph
              program={editor.program}
              compiled={editor.compiled}
              issues={editor.issues}
              nodePositions={editor.nodePositions}
              stateColors={stateColors}
              activeStateId={activeStateId}
              activeTransition={activeTransition}
              undoNotice={editor.undoNotice}
              canUndo={editor.canUndo}
              canRedo={editor.canRedo}
              onAddStateAtPosition={editor.addStateAtPosition}
              onUpdateStateName={editor.updateStateName}
              onToggleInitial={editor.toggleInitialState}
              onToggleFinal={editor.toggleFinalState}
              onDeleteState={editor.deleteState}
              onAddCustomRule={editor.addCustomRule}
              onUpdateRule={editor.updateRule}
              onDeleteRule={editor.deleteRule}
              onDeleteEdgeRules={editor.deleteEdgeRules}
              onSetNodePosition={editor.setNodePosition}
              onClearNodePositions={editor.clearNodePositions}
              onUndo={editor.undo}
              onRedo={editor.redo}
              onDismissUndo={editor.dismissUndo}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
