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
};

export type GameInputRef = MutableRefObject<GameInput>;
export type HudRef = MutableRefObject<HudState>;

/** localStorage keys — best time + mute only, no server . */
export const BEST_KEY = "hafiz-3d-portfolio:project-plaza-best";
export const MUTE_KEY = "hafiz-3d-portfolio:game-muted";

export function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return m > 0
    ? `${m}:${sec.toFixed(1).padStart(4, "0")}`
    : `${sec.toFixed(1)}s`;
}
