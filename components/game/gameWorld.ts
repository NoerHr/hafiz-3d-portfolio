import type { MutableRefObject } from "react";
import { projects } from "@/content/projects";

/**
 * Phase 3 — Project Plaza world constants.
 * Single source of truth shared by GameScene (3D) and GameCanvas (HUD/UI),
 * so positions, triggers and physics numbers can never drift apart.
 */

// ---- Plaza ----------------------------------------------------------------

export const PLAZA_RADIUS = 21; // m — soft circular boundary (clamp + push-back)
export const PLAZA_SIZE = 44; // 44×44 m plaza

// ---- Physics (kinematic arcade — NO physics engine, SPEC §7.4) -------------

export const ACCEL = 11.5; // m/s²
export const MAX_SPEED = 14; // m/s forward
export const MAX_REVERSE = 6; // m/s backward
export const DRAG = 0.6; // /s on forward speed
export const TURN_RATE = 2.15; // rad/s at full steer
export const GRIP_NORMAL = 9; // /s — sideways velocity killed
export const GRIP_BOOST = 3.1; // /s — drifty while boosting
export const BOOST_MULT = 1.4; // +40% top speed
export const BOOST_DURATION = 1.2; // s
export const BOOST_COOLDOWN = 3.0; // s
export const HOP_VELOCITY = 4.5; // m/s up
export const GRAVITY = 14; // m/s² down (parabola, no engine)
export const KART_RADIUS = 0.9; // m — collision circle

// ---- Start ------------------------------------------------------------------

export const START_POS = { x: 0, z: 17 }; // south end, facing north (-z)
export const START_HEADING = Math.PI; // forward = (sin φ, cos φ) → -z

// ---- Project stands ----------------------------------------------------------
// 5 stands on a ~14 m radius, spaced 72° apart, offset so none sits on the
// north gate path. Each stand opens the same case-study modal as the Works
// gallery. Trigger 2.2 m ; collision circle 1.1 m so the kart
// can always reach the trigger before touching the stand.

export const STAND_TRIGGER = 2.2;
export const STAND_COLLISION = 1.1;

export type Stand = {
  projectId: string;
  title: string;
  x: number;
  z: number;
};

const STAND_ANGLES = [0.35, 1.62, 2.88, 4.14, 5.4]; // rad; 3π/2 ≈ 4.71 is north (-z) — the gate gap, no stand within ~0.55 rad of it
const STAND_IDS = [
  "wrm-board",
  "task-management",
  "creatorkit-ai",
  "ai-comment-filter",
  "lost-found",
];

export const STANDS: Stand[] = STAND_ANGLES.map((a, i) => {
  const p = projects.find((pr) => pr.id === STAND_IDS[i]);
  return {
    projectId: STAND_IDS[i],
    title: p ? p.title : STAND_IDS[i],
    x: 14 * Math.cos(a),
    z: 14 * Math.sin(a),
  };
});

// ---- Checkpoints ------------------------------------------------------------
// 5 fixed spots, spread across the plaza, clear of the stands and the start.

export const CHECKPOINT_TRIGGER = 1.6;

export const CHECKPOINTS: { x: number; z: number }[] = [
  { x: -8, z: -6 },
  { x: 4, z: -12 },
  { x: -12, z: 8 },
  { x: 10, z: 10 },
  { x: 0, z: 2 },
];

// ---- Contact gate -------------------------------------------------------------
// North end (z = -20). Reaching it opens the chat/contact section.

export const GATE_POS = { x: 0, z: -20 };
export const GATE_TRIGGER = 3.0;
export const GATE_PILLAR_RADIUS = 0.7;

// ---- Race portal --------------------------------------------------------------
// East side of the plaza, clear of every stand and the gate path. Driving
// through it (or tapping the HUD chip) teleports to the race arena.

export const PORTAL_POS = { x: 17.5, z: -2 };
export const PORTAL_TRIGGER = 2.3;

// ---- Race arena ---------------------------------------------------------------
// Closed primitive track: a Catmull-Rom loop through hand-placed control
// points, sampled once here so scene physics, AI and HUD share one truth.

export const RACE_LAPS = 3;
export const TRACK_WIDTH = 10; // m, ribbon width; off-track beyond half
export const TRACK_SAMPLES = 160;
export const ARENA_RADIUS = 58; // soft outer clamp in race mode

const TRACK_CONTROL: [number, number][] = [
  [0, -38], [18, -34], [30, -22], [34, -6], [28, 8], [32, 22],
  [22, 34], [6, 38], [-12, 36], [-26, 28], [-34, 14], [-30, -2],
  [-36, -16], [-26, -30], [-12, -37],
];

export type TrackSample = {
  x: number;
  z: number;
  /** unit tangent (direction of travel) */
  tx: number;
  tz: number;
  /** unit normal, pointing to the driver's right */
  nx: number;
  nz: number;
  /** 0.55..1 — AI target-speed factor, slower into tight bends */
  speedFactor: number;
};

function catmull(
  p0: number, p1: number, p2: number, p3: number, u: number,
): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * u +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * u3
  );
}

function buildTrack(): TrackSample[] {
  const pts: { x: number; z: number }[] = [];
  const n = TRACK_CONTROL.length;
  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const f = (i / TRACK_SAMPLES) * n;
    const seg = Math.floor(f) % n;
    const u = f - Math.floor(f);
    const c = (k: number) => TRACK_CONTROL[(seg + k + n) % n];
    pts.push({
      x: catmull(c(-1)[0], c(0)[0], c(1)[0], c(2)[0], u),
      z: catmull(c(-1)[1], c(0)[1], c(1)[1], c(2)[1], u),
    });
  }
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + TRACK_SAMPLES) % TRACK_SAMPLES];
    const next = pts[(i + 1) % TRACK_SAMPLES];
    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len;
    tz /= len;
    // Curvature from heading change across a short window ahead.
    const ahead = pts[(i + 8) % TRACK_SAMPLES];
    const behind = pts[(i - 8 + TRACK_SAMPLES) % TRACK_SAMPLES];
    const h1 = Math.atan2(p.x - behind.x, p.z - behind.z);
    const h2 = Math.atan2(ahead.x - p.x, ahead.z - p.z);
    let dh = Math.abs(h2 - h1);
    if (dh > Math.PI) dh = Math.PI * 2 - dh;
    const speedFactor = Math.max(0.55, Math.min(1, 1 - dh * 0.55));
    // Driver's right when facing (tx, tz) with forward=(sin h, cos h):
    // right = (cos h, -sin h) and (tx, tz) = (sin h, cos h) → (tz, -tx).
    return { x: p.x, z: p.z, tx, tz, nx: tz, nz: -tx, speedFactor };
  });
}

export const TRACK: TrackSample[] = buildTrack();

export const TRACK_LENGTH = TRACK.reduce((sum, s, i) => {
  const next = TRACK[(i + 1) % TRACK_SAMPLES];
  return sum + Math.hypot(next.x - s.x, next.z - s.z);
}, 0);

/** Meters per sample along the centerline. */
export const SAMPLE_SPACING = TRACK_LENGTH / TRACK_SAMPLES;

/** Point on the track at fractional sample `s`, offset `lat` m to the right. */
export function trackPointAt(
  s: number,
  lat: number,
): { x: number; z: number; heading: number } {
  const wrapped = ((s % TRACK_SAMPLES) + TRACK_SAMPLES) % TRACK_SAMPLES;
  const i = Math.floor(wrapped);
  const j = (i + 1) % TRACK_SAMPLES;
  const u = wrapped - i;
  const a = TRACK[i];
  const b = TRACK[j];
  const x = a.x + (b.x - a.x) * u + (a.nx + (b.nx - a.nx) * u) * lat;
  const z = a.z + (b.z - a.z) * u + (a.nz + (b.nz - a.nz) * u) * lat;
  const tx = a.tx + (b.tx - a.tx) * u;
  const tz = a.tz + (b.tz - a.tz) * u;
  return { x, z, heading: Math.atan2(tx, tz) };
}

/** Return portal sits infield near the start line, off the racing line. */
export const RETURN_PORTAL_POS = (() => {
  const p = trackPointAt(6, -13);
  return { x: p.x, z: p.z };
})();

/** AI rivals: base top speed m/s and preferred lateral offset m. */
export const AI_RIVALS = [
  { speed: 12.6, lat: 2.2, color: "#17453d" },
  { speed: 12.1, lat: -2.4, color: "#9fc7b8" },
  { speed: 11.6, lat: 0.4, color: "#f3efe4" },
];

// ---- Input / HUD shared refs (GameCanvas ⇄ GameScene) ------------------------

export type GameInput = {
  /** -1 = brake/reverse, +1 = full throttle */
  throttle: number;
  /** -1 = left, +1 = right */
  steer: number;
  /** edge-triggered: consumed by the scene loop */
  hop: boolean;
  boost: boolean;
  respawn: boolean;
};

export type HudState = {
  speedKmh: number;
  checkpoints: number;
  /** seconds since first movement; 0 = not started */
  time: number;
  best: number | null;
  boosting: boolean;
  boostReady: boolean;
  started: boolean;
  /** radians, screen-relative bearing to next checkpoint (0 = ahead) */
  bearing: number;
  /** true when all checkpoints collected: bearing points to gate */
  bearingToGate: boolean;
  mode: "plaza" | "race";
  /** radians, screen-relative bearing to the race portal (plaza) */
  portalBearing: number;
  racePhase: "countdown" | "racing" | "finished" | null;
  /** 3..1 during countdown, 0 = GO flash */
  countdown: number;
  lap: number;
  /** live position 1..4 */
  position: number;
  raceTime: number;
  raceBest: number | null;
  finalPosition: number | null;
  /** radians, bearing to the track point ahead (race compass) */
  trackBearing: number;
};

/** Edge-triggered commands from HUD buttons, consumed by the scene loop. */
export type GameCommand = {
  enterRace: boolean;
  exitRace: boolean;
  restartRace: boolean;
};

export type GameInputRef = MutableRefObject<GameInput>;
export type HudRef = MutableRefObject<HudState>;
export type CommandRef = MutableRefObject<GameCommand>;

/** localStorage keys — best times + mute only, no server . */
export const BEST_KEY = "hafiz-3d-portfolio:project-plaza-best";
export const RACE_BEST_KEY = "hafiz-3d-portfolio:plaza-race-best";
export const MUTE_KEY = "hafiz-3d-portfolio:game-muted";

export function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return m > 0
    ? `${m}:${sec.toFixed(1).padStart(4, "0")}`
    : `${sec.toFixed(1)}s`;
}
