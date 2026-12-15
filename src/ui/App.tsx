import { useCallback, useMemo, useState } from 'react';
import { getMuted, toggleMuted } from '../audio/soundEngine';
import { BLANK_SYMBOL } from '../engine/core/types';
import {
  TM_EXERCISES,
  TM_FREE_LAB_PRESET,
  tmReplaceBaDeExercise,
} from '../exercises';
import styles from './App.module.css';
import { ExerciseSidebar } from './components/ExerciseSidebar/ExerciseSidebar';
import { TapeStage } from './components/TapeStage/TapeStage';
import { TopBanner } from './components/TopBanner/TopBanner';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useTMSimulation } from './hooks/useTMSimulation';
import { getProvisionalProgramForExercise } from './provisionalProgram';

export function App() {
  const [selectedId, setSelectedId] = useState<string>(tmReplaceBaDeExercise.id);
  const [muted, setMuted] = useState<boolean>(() => getMuted());

  const program = useMemo(
    () => getProvisionalProgramForExercise(selectedId),
    [selectedId],
  );

  const simulation = useTMSimulation(
    program,
    tmReplaceBaDeExercise.defaultTapeInput,
  );

  const handleToggleMute = useCallback(() => {
    setMuted(toggleMuted());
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

  const sigma = simulation.compiled?.sigma ?? program.inputAlphabet;
  const gamma = simulation.compiled?.gamma ?? [...sigma, BLANK_SYMBOL];

  return (
    <div className={styles.shell}>
      <TopBanner muted={muted} onToggleMute={handleToggleMute} />

      <div className={styles.workspace}>
        <ExerciseSidebar
          exercises={TM_EXERCISES}
          freeLabPreset={TM_FREE_LAB_PRESET}
          selectedId={selectedId}
          sigma={sigma}
          gamma={gamma}
          activeTapeInput={simulation.tapeInput}
          onSelectExercise={handleSelectExercise}
          onLoadTestCase={handleLoadTestCase}
        />

        <main className={styles.mainColumn}>
          <TapeStage
            session={simulation.session}
            snapshot={simulation.snapshot}
            currentStateName={simulation.currentStateName}
            tapeInput={simulation.tapeInput}
            formattedOutput={simulation.formattedOutput}
            isPlaying={simulation.isPlaying}
            speed={simulation.speed}
            lastWritePulse={simulation.lastWritePulse}
            onSpeedChange={simulation.setSpeed}
            onStepForward={simulation.stepForward}
            onStepBackward={simulation.stepBackward}
            onTogglePlay={simulation.togglePlay}
            onReset={simulation.reset}
            onExtendLimit={simulation.extendLimit}
          />

          <p className={styles.footnote}>
            MT de muestra cargada · en el Hito 3 armás tus propios bloques ·
            movimientos I / D / P · blanco {BLANK_SYMBOL}
          </p>
        </main>
      </div>
    </div>
  );
}

export default App;
