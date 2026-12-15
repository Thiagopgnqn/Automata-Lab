/**
 * Motor de audio sintetizado en tiempo real con Web Audio API.
 * Sin archivos de audio externos (.mp3, .wav, .ogg).
 * Se inicializa únicamente tras el primer gesto de quien usa la app.
 */

const MUTE_STORAGE_KEY = 'automata-lab:muted';

let audioContext: AudioContext | null = null;
let cachedMuted: boolean | null = null;

function readStoredMute(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Devuelve si el audio está silenciado (persistido en localStorage). */
export function getMuted(): boolean {
  if (cachedMuted === null) {
    cachedMuted = readStoredMute();
  }
  return cachedMuted;
}

/** Guarda el estado de silencio en memoria y en localStorage. */
export function setMuted(muted: boolean): void {
  cachedMuted = muted;
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
  } catch {
    // Si localStorage no está disponible, mantenemos el estado en memoria.
  }
}

/** Alterna entre silenciado y activo y devuelve el nuevo estado. */
export function toggleMuted(): boolean {
  const next = !getMuted();
  setMuted(next);
  return next;
}

function ensureContext(): AudioContext | null {
  if (getMuted() || typeof window === 'undefined') {
    return null;
  }

  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) {
    return null;
  }

  if (!audioContext) {
    try {
      audioContext = new AudioCtx();
    } catch {
      return null;
    }
  }

  if (audioContext.state === 'suspended') {
    void audioContext.resume().catch(() => {
      // El navegador todavía espera un gesto directo; no rompemos la UI.
    });
  }

  return audioContext.state === 'running' || audioContext.state === 'suspended'
    ? audioContext
    : null;
}

function playTone(options: {
  type: OscillatorType;
  startFreq: number;
  endFreq: number;
  durationSec: number;
  peakGain: number;
  delaySec?: number;
}): void {
  const ctx = ensureContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime + (options.delaySec ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = options.type;
  osc.frequency.setValueAtTime(options.startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(
    Math.max(40, options.endFreq),
    now + options.durationSec,
  );

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(options.peakGain, now + 0.007);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + options.durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + options.durationSec + 0.015);
}

/** Tick mecánico breve acompañando el rebote del cabezal. */
export function playHeadMove(): void {
  playTone({
    type: 'triangle',
    startFreq: 560,
    endFreq: 340,
    durationSec: 0.038,
    peakGain: 0.065,
  });
}

/** Clic + pop de ficha girando al escribir un símbolo nuevo en la celda. */
export function playCellWrite(): void {
  playTone({
    type: 'sine',
    startFreq: 420,
    endFreq: 260,
    durationSec: 0.03,
    peakGain: 0.055,
  });
  playTone({
    type: 'triangle',
    startFreq: 660,
    endFreq: 980,
    durationSec: 0.065,
    peakGain: 0.085,
    delaySec: 0.025,
  });
}

/** Sonido suave descendente al retroceder un paso en el historial. */
export function playStepBack(): void {
  playTone({
    type: 'sine',
    startFreq: 440,
    endFreq: 260,
    durationSec: 0.05,
    peakGain: 0.06,
  });
}

/** Arpegio ascendente cálido sincronizado con la ola de victoria en la cinta. */
export function playAccept(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, index) => {
    playTone({
      type: 'triangle',
      startFreq: freq,
      endFreq: freq,
      durationSec: 0.16,
      peakGain: 0.085,
      delaySec: index * 0.055,
    });
  });
}

/** Doble golpe grave suave acompañando la sacudida de rechazo o pausa. */
export function playRejectOrLimit(): void {
  playTone({
    type: 'triangle',
    startFreq: 210,
    endFreq: 165,
    durationSec: 0.09,
    peakGain: 0.085,
  });
  playTone({
    type: 'triangle',
    startFreq: 175,
    endFreq: 130,
    durationSec: 0.13,
    peakGain: 0.09,
    delaySec: 0.085,
  });
}
