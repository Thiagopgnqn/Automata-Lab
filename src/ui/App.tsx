import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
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
import { getGuideForExercise } from '../guides';
import styles from './App.module.css';
import { BlockEditor } from './components/BlockEditor/BlockEditor';
import { ExercisePicker } from './components/ExercisePicker/ExercisePicker';
import { ExerciseSidebar } from './components/ExerciseSidebar/ExerciseSidebar';
import { FirstVisitTour } from './components/FirstVisitTour/FirstVisitTour';
import {
  hasSeenFirstVisitTour,
  markFirstVisitTourSeen,
} from './components/FirstVisitTour/tourStorage';
import { FormalAndGraph } from './components/FormalAndGraph/FormalAndGraph';
import {
  IconClose,
  IconDownload,
  IconHelp,
  IconUndo,
  IconUpload,
} from './components/Icons';
import { SocraticGuidePanel } from './components/SocraticGuide/SocraticGuidePanel';
import { TapeStage } from './components/TapeStage/TapeStage';
import { TopBanner } from './components/TopBanner/TopBanner';
import {
  type EditorSnapshot,
  loadStoredEditorState,
  saveStoredEditorState,
  useExerciseProgram,
} from './hooks/useExerciseProgram';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import {
  getCabiSpeaks,
  setCabiSpeaks,
  type EvaluationFeedback,
} from './hooks/useMascotMood';
import { useSocraticGuide } from './hooks/useSocraticGuide';
import { useTMSimulation } from './hooks/useTMSimulation';
import {
  MAX_MACHINE_FILE_BYTES,
  createMachineExportPayload,
  downloadMachineJson,
  parseAndValidateMachineImport,
} from './machineTransfer';
import { buildStateColorMap } from './stateColors';

type WorkspaceTab = 'blocks' | 'graph';

interface CrossExerciseUndoState {
  previousExerciseId: string;
  previousTapeInput: string;
  targetExerciseId: string;
  previousTargetSnapshot: EditorSnapshot;
  message: string;
}

function getDefaultTapeInput(exerciseId: string): string {
  if (exerciseId === TM_FREE_LAB_PRESET.id) {
    return TM_FREE_LAB_PRESET.defaultTapeInput;
  }
  return getTMExerciseById(exerciseId).defaultTapeInput;
}

function getInitialProgramForExercise(exerciseId: string) {
  if (exerciseId === TM_FREE_LAB_PRESET.id) {
    return undefined;
  }
  return getTMExerciseById(exerciseId).initialProgram;
}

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
  const [graphFitSignal, setGraphFitSignal] = useState<number>(0);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [crossImportUndo, setCrossImportUndo] =
    useState<CrossExerciseUndoState | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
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

  const activeGuide = useMemo(
    () => getGuideForExercise(selectedId),
    [selectedId],
  );
  const guideState = useSocraticGuide(activeGuide);

  useEffect(() => {
    if (!activeGuide) {
      setGuideOpen(false);
    }
  }, [activeGuide]);

  const editor = useExerciseProgram(
    selectedId,
    exerciseSigma,
    selectedExercise?.initialProgram,
  );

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
      setImportError(null);
      setCrossImportUndo(null);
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

  const handleExportMachine = useCallback(() => {
    setImportError(null);
    const machineTitle = selectedExercise
      ? selectedExercise.title
      : TM_FREE_LAB_PRESET.title;
    const payload = createMachineExportPayload({
      name: machineTitle,
      exerciseId: selectedId,
      program: editor.program,
      nodePositions: editor.nodePositions,
    });
    downloadMachineJson(payload);
  }, [editor.nodePositions, editor.program, selectedExercise, selectedId]);

  const handleImportFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) {
        return;
      }
      if (file.size > MAX_MACHINE_FILE_BYTES) {
        setImportError(
          'El archivo es demasiado grande (máximo 256 KB). Revisá que sea una máquina exportada de Automata Lab.',
        );
        return;
      }

      try {
        const text = await file.text();
        const result = parseAndValidateMachineImport(text, file.size);
        if (!result.ok) {
          setImportError(result.error);
          return;
        }

        setImportError(null);
        setSuiteResult(null);
        setEvaluationFeedback(null);

        const targetId = result.data.exerciseId;
        if (targetId === selectedId) {
          setCrossImportUndo(null);
          editor.importProgramSnapshot(
            {
              program: result.data.program,
              nodePositions: result.data.nodePositions,
            },
            `Importaste "${result.data.name}".`,
          );
          simulation.reset(simulation.tapeInput);
          setGraphFitSignal((prev) => prev + 1);
          return;
        }

        const targetSigma = getSigmaForExercise(targetId);
        const previousTargetSnapshot = loadStoredEditorState(
          targetId,
          targetSigma,
          getInitialProgramForExercise(targetId),
        );
        saveStoredEditorState(
          targetId,
          result.data.program,
          result.data.nodePositions,
        );

        const targetTitle =
          targetId === TM_FREE_LAB_PRESET.id
            ? TM_FREE_LAB_PRESET.title
            : getTMExerciseById(targetId).title;

        setCrossImportUndo({
          previousExerciseId: selectedId,
          previousTapeInput: simulation.tapeInput,
          targetExerciseId: targetId,
          previousTargetSnapshot,
          message: `Importaste "${result.data.name}" y abriste ${targetTitle}.`,
        });
        setSelectedId(targetId);
        simulation.reset(getDefaultTapeInput(targetId));
        setGraphFitSignal((prev) => prev + 1);
      } catch {
        setImportError(
          'No pudimos leer el archivo seleccionado. Probá exportarlo de nuevo.',
        );
      }
    },
    [editor, selectedId, simulation],
  );

  const handleUndoCrossImport = useCallback(() => {
    if (!crossImportUndo) {
      return;
    }
    saveStoredEditorState(
      crossImportUndo.targetExerciseId,
      crossImportUndo.previousTargetSnapshot.program,
      crossImportUndo.previousTargetSnapshot.nodePositions,
    );
    setSelectedId(crossImportUndo.previousExerciseId);
    simulation.reset(crossImportUndo.previousTapeInput);
    setCrossImportUndo(null);
  }, [crossImportUndo, simulation]);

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

      <ExercisePicker
        exercises={TM_EXERCISES}
        freeLabPreset={TM_FREE_LAB_PRESET}
        selectedId={selectedId}
        onSelectExercise={handleSelectExercise}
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

          <div className={styles.viewsToolbar}>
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

            <div className={styles.transferBar}>
              {activeGuide && guideState && (
                <button
                  type="button"
                  className={`${styles.guideToggleBtn} ${
                    guideOpen ? styles.guideToggleBtnActive : ''
                  }`}
                  aria-expanded={guideOpen}
                  aria-pressed={guideOpen}
                  onClick={() => setGuideOpen((open) => !open)}
                >
                  <IconHelp width={16} height={16} />
                  <span>
                    {guideState.completedCount > 0 && !guideState.isFinalScreen
                      ? `Cabi te pregunta (${guideState.completedCount}/${guideState.totalSteps})`
                      : guideState.isFinalScreen
                        ? 'Cabi te pregunta (Cierre)'
                        : 'Cabi te pregunta'}
                  </span>
                </button>
              )}

              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                className={styles.hiddenFileInput}
                aria-label="Seleccionar archivo JSON de máquina"
                onChange={(event) => {
                  void handleImportFileChange(event);
                }}
              />
              <button
                type="button"
                className={styles.transferBtn}
                onClick={handleExportMachine}
              >
                <IconDownload width={16} height={16} />
                <span>Exportar máquina</span>
              </button>
              <button
                type="button"
                className={styles.transferBtn}
                onClick={() => {
                  setImportError(null);
                  importInputRef.current?.click();
                }}
              >
                <IconUpload width={16} height={16} />
                <span>Importar máquina</span>
              </button>
            </div>
          </div>

          {importError && (
            <div className={styles.importErrorBanner} role="alert">
              <span>{importError}</span>
              <button
                type="button"
                className={styles.bannerCloseBtn}
                aria-label="Cerrar error de importación"
                onClick={() => setImportError(null)}
              >
                <IconClose width={15} height={15} />
              </button>
            </div>
          )}

          {crossImportUndo && (
            <div className={styles.crossUndoBanner} role="status" aria-live="polite">
              <span>{crossImportUndo.message}</span>
              <div className={styles.crossUndoActions}>
                <button
                  type="button"
                  className={styles.crossUndoBtn}
                  onClick={handleUndoCrossImport}
                >
                  <IconUndo width={15} height={15} />
                  <span>Deshacer</span>
                </button>
                <button
                  type="button"
                  className={styles.bannerCloseBtnDark}
                  aria-label="Cerrar aviso"
                  onClick={() => setCrossImportUndo(null)}
                >
                  <IconClose width={15} height={15} />
                </button>
              </div>
            </div>
          )}

          <div
            className={`${styles.editorWithGuide} ${
              guideOpen && activeGuide && guideState
                ? styles.editorWithGuideOpen
                : ''
            }`}
          >
            <div className={styles.editorMainPane}>
              {activeTab === 'blocks' ? (
                <BlockEditor
                  program={editor.program}
                  issues={editor.issues}
                  stateColors={stateColors}
                  activeStateId={activeStateId}
                  activeRuleBlockId={activeRuleBlockId}
                  allowAuxiliarySymbols={
                    isFreeLab || Boolean(selectedExercise?.allowAuxiliarySymbols)
                  }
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
                  onAddAuxSymbol={editor.addAuxiliarySymbol}
                  onRemoveAuxSymbol={editor.removeAuxiliarySymbol}
                  resetButtonLabel={
                    selectedExercise?.initialProgram
                      ? 'Restaurar ejemplo'
                      : 'Empezar de cero'
                  }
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
                  graphFitSignal={graphFitSignal}
                  allowAuxiliarySymbols={
                    isFreeLab || Boolean(selectedExercise?.allowAuxiliarySymbols)
                  }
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
                  onAddAuxSymbol={editor.addAuxiliarySymbol}
                  onRemoveAuxSymbol={editor.removeAuxiliarySymbol}
                  onUndo={editor.undo}
                  onRedo={editor.redo}
                  onDismissUndo={editor.dismissUndo}
                />
              )}
            </div>

            {guideOpen && activeGuide && guideState && selectedExercise && (
              <div className={styles.guideSidePane}>
                <SocraticGuidePanel
                  guide={activeGuide}
                  guideState={guideState}
                  exerciseStatement={selectedExercise.statement}
                  stateNames={stateNames}
                  isCompiled={Boolean(editor.compiled)}
                  suiteResult={suiteResult}
                  onClose={() => setGuideOpen(false)}
                  onLoadTapeInput={handleLoadTestCase}
                  onRunSuite={handleRunSuite}
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
