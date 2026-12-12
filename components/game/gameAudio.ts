/**
 * Project Plaza sounds. WebAudio oscillators only, no audio
 * files. Everything is created lazily after the first user gesture (PLAY),
 * so no AudioContext exists before the game starts.
 */

import { MUTE_KEY } from "@/components/game/gameWorld";

let ctx: AudioContext | null = null;
let muted =
  typeof window !== "undefined" &&
  window.localStorage.getItem(MUTE_KEY) === "1";

// Engine hum: one sawtooth through a lowpass, pitch follows speed.
let engineOsc: OscillatorNode | null = null;
let engineGain: GainNode | null = null;
let engineFilter: BiquadFilterNode | null = null;

export function isMuted(): boolean {
  return muted;
}

export function setMuted(m: boolean): void {
  muted = m;
  try {
    window.localStorage.setItem(MUTE_KEY, m ? "1" : "0");
  } catch {
    /* storage unavailable — mute just lives for this session */
  }
  if (m) stopEngine();
}

/** Create/resume the context. Call from a user gesture (PLAY tap). */
export function ensureAudio(): void {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
}

function tone(
  freq: number,
  freqEnd: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  when = 0,
): void {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
  }
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Engine hum on. Call once when the game starts. */
export function startEngine(): void {
  if (!ctx || muted || engineOsc) return;
  engineOsc = ctx.createOscillator();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 55;
  engineFilter = ctx.createBiquadFilter();
  engineFilter.type = "lowpass";
  engineFilter.frequency.value = 320;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0.0;
  engineOsc
    .connect(engineFilter)
    .connect(engineGain)
    .connect(ctx.destination);
  engineOsc.start();
}

/** norm = 0..1 (speed / max speed). Pitch + volume follow it. */
export function setEngineSpeed(norm: number): void {
  if (!ctx || !engineOsc || !engineGain || !engineFilter) return;
  const n = Math.max(0, Math.min(1, norm));
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + n * 115, t, 0.08);
  engineFilter.frequency.setTargetAtTime(320 + n * 900, t, 0.08);
  engineGain.gain.setTargetAtTime(muted ? 0 : 0.028 + n * 0.035, t, 0.1);
}

export function stopEngine(): void {
  if (engineOsc) {
    try {
      engineOsc.stop();
    } catch {
      /* already stopped */
    }
    engineOsc.disconnect();
    engineOsc = null;
    engineGain = null;
    engineFilter = null;
  }
}

/** Checkpoint pickup: bright two-note blip. */
export function blip(): void {
  tone(660, 660, 0.09, "sine", 0.16);
  tone(880, 880, 0.14, "sine", 0.16, 0.09);
}

/** Stand bump: low thud. */
export function thud(): void {
  tone(120, 45, 0.16, "sine", 0.22);
}

/** Boost: quick upward sweep. */
export function boostSound(): void {
  tone(200, 640, 0.28, "sawtooth", 0.1);
}

/** All 5 checkpoints: little chime arpeggio. */
export function chime(): void {
  tone(523, 523, 0.14, "sine", 0.16);
  tone(659, 659, 0.14, "sine", 0.16, 0.12);
  tone(784, 784, 0.22, "sine", 0.16, 0.24);
}

/** Contact gate: warm two-note welcome. */
export function gateSound(): void {
  tone(392, 392, 0.16, "sine", 0.16);
  tone(587, 587, 0.26, "sine", 0.16, 0.15);
}

/** Portal teleport: rising sweep with a shimmer tail. */
export function teleportSound(): void {
  tone(280, 1240, 0.42, "sine", 0.18);
  tone(560, 1860, 0.42, "triangle", 0.08, 0.05);
  tone(1240, 1240, 0.18, "sine", 0.1, 0.4);
}

/** Race countdown beep; the GO beep is higher and longer. */
export function countBeep(go: boolean): void {
  if (go) tone(880, 880, 0.45, "square", 0.1);
  else tone(440, 440, 0.16, "square", 0.09);
}

/** Race finish: little podium arpeggio. */
export function finishSound(): void {
  tone(523, 523, 0.16, "triangle", 0.16);
  tone(659, 659, 0.16, "triangle", 0.16, 0.14);
  tone(784, 784, 0.16, "triangle", 0.16, 0.28);
  tone(1046, 1046, 0.4, "triangle", 0.18, 0.42);
}
