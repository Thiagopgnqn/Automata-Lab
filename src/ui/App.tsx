import { useCallback, useEffect, useMemo, useState } from 'react';
import { getMuted, toggleMuted } from '../audio/soundEngine';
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
import { MascotSheet } from './components/Mascot/MascotSheet';
import { TapeStage } from './components/TapeStage/TapeStage';
import { TopBanner } from './components/TopBanner/TopBanner';
import { useExerciseProgram } from './hooks/useExerciseProgram';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { getCabiSpeaks, setCabiSpeaks } from './hooks/useMascotMood';
import { useTMSimulation } from './hooks/useTMSimulation';
import { buildStateColorMap } from './stateColors';

function getSigmaForExercise(exerciseId: string): string[] {
  if (exerciseId === TM_FREE_LAB_PRESET.id) {
    return TM_FREE_LAB_PRESET.createInitialProgram().inputAlphabet;
  }
  return getTMExerciseById(exerciseId).sigma;
}

export function App() {
  const [selectedId, setSelectedId] = useState<string>(tmReplaceBaDeExercise.id);
  const [muted, setMuted] = useState<boolean>(() => getMuted());
  const [cabiSpeaks, setCabiSpeaksState] = useState<boolean>(() =>
    getCabiSpeaks(),
  );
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

  const exerciseSigma = useMemo(
    () => getSigmaForExercise(selectedId),
    [selectedId],
  );

  const editor = useExerciseProgram(selectedId, exerciseSigma);

  const simulation = useTMSimulation(
    editor.compiled,
    tmReplaceBaDeExercise.defaultTapeInput,
  );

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
      simulation.reset(defaultInput);
    },
    [simulation],
  );

  const handleLoadTestCase = useCallback(
    (input: string) => {
      simulation.reset(input);
    },
    [simulation],
  );

  useKeyboardShortcuts({
    onTogglePlay: simulation.togglePlay,
    onStepForward: simulation.stepForward,
    onStepBackward: simulation.stepBackward,
    onReset: () => simulation.reset(),
    onToggleMute: handleToggleMute,
  });

  if (isMascotSheet) {
    return <MascotSheet />;
  }

  const sigma = editor.compiled?.sigma ?? editor.program.inputAlphabet;
  const gamma =
    editor.compiled?.gamma ?? [
      ...editor.program.inputAlphabet.filter((s) => s !== BLANK_SYMBOL),
      BLANK_SYMBOL,
    ];

  const activeStateId = simulation.snapshot?.stateId ?? null;
  const activeRuleBlockId =
    simulation.snapshot?.lastAppliedTransition?.sourceRuleBlockId ?? null;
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
      />

      <div className={styles.workspace}>
        <ExerciseSidebar
          exercises={TM_EXERCISES}
          freeLabPreset={TM_FREE_LAB_PRESET}
          selectedId={selectedId}
          sigma={sigma}
          gamma={gamma}
          stateNames={stateNames}
          activeTapeInput={simulation.tapeInput}
          onSelectExercise={handleSelectExercise}
          onLoadTestCase={handleLoadTestCase}
        />

        <main className={styles.mainColumn}>
          <TapeStage
            session={simulation.session}
            snapshot={simulation.snapshot}
            currentStateName={simulation.currentStateName}
            currentStateColor={currentStateColor}
            stateNames={stateNames}
            isCompiled={Boolean(editor.compiled)}
            compileIssues={editor.issues}
            tapeInput={simulation.tapeInput}
            formattedOutput={simulation.formattedOutput}
            isPlaying={simulation.isPlaying}
            speed={simulation.speed}
            lastWritePulse={simulation.lastWritePulse}
            cabiSpeaks={cabiSpeaks}
            onSpeedChange={simulation.setSpeed}
            onStepForward={simulation.stepForward}
            onStepBackward={simulation.stepBackward}
            onTogglePlay={simulation.togglePlay}
            onReset={simulation.reset}
            onExtendLimit={simulation.extendLimit}
          />

          <BlockEditor
            program={editor.program}
            issues={editor.issues}
            stateColors={stateColors}
            activeStateId={activeStateId}
            activeRuleBlockId={activeRuleBlockId}
            undoNotice={editor.undoNotice}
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
            onDismissUndo={editor.dismissUndo}
          />
        </main>
      </div>
    </div>
  );
}

export default App;
