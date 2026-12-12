"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  ACCEL,
  AI_RIVALS,
  ARENA_RADIUS,
  BOOST_COOLDOWN,
  BOOST_DURATION,
  BOOST_MULT,
  DRAG,
  GATE_PILLAR_RADIUS,
  GATE_POS,
  GATE_TRIGGER,
  GRAVITY,
  GRIP_BOOST,
  GRIP_NORMAL,
  HOP_VELOCITY,
  KART_RADIUS,
  MAX_REVERSE,
  MAX_SPEED,
  PLAZA_RADIUS,
  PORTAL_POS,
  PORTAL_TRIGGER,
  RACE_LAPS,
  RETURN_PORTAL_POS,
  SAMPLE_SPACING,
  STANDS,
  STAND_COLLISION,
  STAND_TRIGGER,
  START_HEADING,
  START_POS,
  TRACK,
  TRACK_SAMPLES,
  TRACK_WIDTH,
  TURN_RATE,
  CHECKPOINTS,
  CHECKPOINT_TRIGGER,
  trackPointAt,
  type CommandRef,
  type GameInputRef,
  type HudRef,
} from "@/components/game/gameWorld";
import { projects, type Project } from "@/content/projects";
import {
  blip,
  boostSound,
  chime,
  countBeep,
  finishSound,
  gateSound,
  setEngineSpeed,
  startEngine,
  stopEngine,
  teleportSound,
  thud,
} from "@/components/game/gameAudio";

const PAPER = "#f3efe4";
const PINE_DEEP = "#102f2a";
const GROUND = "#dfe4d5";
const ACCENT = "#c85024";
const PINE = "#17453d";
const INK = "#17201d";
const SAGE = "#9fc7b8";
const ASPHALT = "#26322d";

/* ------------------------------------------------------------------ */
/* Canvas textures                                                     */
/* ------------------------------------------------------------------ */

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * One stand panel (512x768): card on top, post below, transparent around
 * it, so a stand is a single plane mesh (draw-call budget).
 */
function makeStandTexture(project: Project, index: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 768);

  ctx.fillStyle = PINE;
  ctx.fillRect(232, 500, 48, 268);

  roundRect(ctx, 24, 24, 464, 500, 28);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(23,32,29,0.22)";
  ctx.stroke();

  ctx.save();
  roundRect(ctx, 24, 24, 464, 500, 28);
  ctx.clip();
  ctx.fillStyle = ACCENT;
  ctx.fillRect(24, 24, 464, 12);
  ctx.restore();

  ctx.fillStyle = ACCENT;
  ctx.font = "700 40px Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(String(index + 1).padStart(2, "0"), 464, 92);
  ctx.font = "700 22px Arial, sans-serif";
  ctx.textAlign = "left";
  const pill = project.linkKind === "repo" ? "REPO" : "LIVE";
  const pillW = ctx.measureText(pill).width + 32;
  roundRect(ctx, 48, 56, pillW, 40, 4);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = ACCENT;
  ctx.textAlign = "center";
  ctx.fillText(pill, 48 + pillW / 2, 84);

  ctx.fillStyle = INK;
  ctx.font = "700 46px Arial, sans-serif";
  ctx.textAlign = "left";
  const lines = wrapText(ctx, project.title, 416).slice(0, 3);
  let y = 190;
  for (const line of lines) {
    ctx.fillText(line, 48, y);
    y += 56;
  }

  ctx.fillStyle = ACCENT;
  ctx.font = "700 28px Arial, sans-serif";
  ctx.fillText("Visit to open case study", 48, 480);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeGateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = ACCENT;
  ctx.font = "900 64px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CONTACT ↓", 256, 84);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Portal sign: solid paper plate so the destination reads at speed. */
function makePortalTexture(text: string, plate: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 128);
  roundRect(ctx, 16, 16, 480, 96, 18);
  ctx.fillStyle = plate;
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.font = "900 58px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeCheckerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const cell = 32;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? PAPER : INK;
      ctx.fillRect(c * cell, r * cell, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Physics state (mutable, lives outside React renders)                */
/* ------------------------------------------------------------------ */

type KartState = {
  x: number;
  z: number;
  heading: number;
  vx: number;
  vz: number;
  y: number;
  vy: number;
  boostUntil: number;
  cooldownUntil: number;
  started: boolean;
  startTime: number;
  collected: boolean[];
  checkpoints: number;
  allCheckpointsAt: number | null;
  insideStand: boolean[];
  gateInside: boolean;
  gateTriggered: boolean;
  lastThud: number;
  steerSmooth: number;
  throttleSmooth: number;
  camHeading: number;
  collectedAt: number[];
};

function freshKart(
  x = START_POS.x,
  z = START_POS.z,
  heading = START_HEADING,
): KartState {
  return {
    x,
    z,
    heading,
    vx: 0,
    vz: 0,
    y: 0,
    vy: 0,
    boostUntil: -1,
    cooldownUntil: 0,
    started: false,
    startTime: 0,
    collected: CHECKPOINTS.map(() => false),
    checkpoints: 0,
    allCheckpointsAt: null,
    insideStand: STANDS.map(() => false),
    gateInside: false,
    gateTriggered: false,
    lastThud: -1,
    steerSmooth: 0,
    throttleSmooth: 0,
    camHeading: heading,
    collectedAt: CHECKPOINTS.map(() => -1),
  };
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

/** Screen-relative bearing: 0 = ahead, positive = target to the right. */
function screenBearing(k: KartState, tx: number, tz: number): number {
  const desired = Math.atan2(tx - k.x, tz - k.z);
  let rel = desired - k.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  return -rel; // heading grows toward screen-left, flip for display
}

/**
 * Shared kinematic arcade driving for plaza and race. One code path, so
 * the verified steering sign can never differ between modes.
 * LEFT/RIGHT: forward = (sin h, cos h). At start h=PI the kart faces -z
 * with the camera behind it looking -z, so screen-right is +x.
 * Increasing h rotates forward toward -x (screen LEFT), so steering
 * right (+1) must DECREASE heading.
 */
function driveKart(
  k: KartState,
  inp: { throttle: number; steer: number; hop: boolean; boost: boolean },
  t: number,
  dtc: number,
  locked: boolean,
  offTrack: boolean,
): { vf: number; spd: number; boosting: boolean; steer: number; throttle: number } {
  if (inp.hop && k.y === 0 && !locked) k.vy = HOP_VELOCITY;
  inp.hop = false;

  if (inp.boost && t >= k.cooldownUntil && !locked) {
    k.boostUntil = t + BOOST_DURATION;
    k.cooldownUntil = t + BOOST_COOLDOWN;
    boostSound();
  }
  inp.boost = false;
  const boosting = t < k.boostUntil;

  const steerTarget = locked ? 0 : clamp(inp.steer, -1, 1);
  const throttleTarget = locked ? 0 : clamp(inp.throttle, -1, 1);
  k.steerSmooth += (steerTarget - k.steerSmooth) * (1 - Math.exp(-11 * dtc));
  k.throttleSmooth +=
    (throttleTarget - k.throttleSmooth) * (1 - Math.exp(-7 * dtc));
  const throttle = k.throttleSmooth;
  const steer = k.steerSmooth;

  let fx = Math.sin(k.heading);
  let fz = Math.cos(k.heading);
  let sx = Math.cos(k.heading);
  let sz = -Math.sin(k.heading);
  let vf = k.vx * fx + k.vz * fz;
  let vs = k.vx * sx + k.vz * sz;

  vf += throttle * ACCEL * dtc;
  vf *= Math.exp(-DRAG * dtc);
  if (offTrack) vf *= Math.exp(-1.7 * dtc); // grass slows the kart
  const maxF = offTrack
    ? 7.5
    : boosting
      ? MAX_SPEED * BOOST_MULT
      : MAX_SPEED;
  vf = clamp(vf, -MAX_REVERSE, maxF);

  const spd = Math.abs(vf);
  let turn = -steer * TURN_RATE * clamp(spd / 7, 0, 1) * dtc;
  if (vf < -0.5) turn = -turn; // reversing flips steering, like a car
  if (spd > 12) turn *= 1 - Math.min(0.35, ((spd - 12) / 14) * 0.35);
  k.heading += turn;

  const grip = boosting ? GRIP_BOOST : GRIP_NORMAL;
  vs *= Math.exp(-grip * dtc);

  fx = Math.sin(k.heading);
  fz = Math.cos(k.heading);
  sx = Math.cos(k.heading);
  sz = -Math.sin(k.heading);
  k.vx = fx * vf + sx * vs;
  k.vz = fz * vf + sz * vs;
  k.x += k.vx * dtc;
  k.z += k.vz * dtc;

  if (k.y > 0 || k.vy !== 0) {
    k.y += k.vy * dtc;
    k.vy -= GRAVITY * dtc;
    if (k.y <= 0) {
      k.y = 0;
      k.vy = 0;
    }
  }
  return { vf, spd, boosting, steer, throttle };
}

/* ------------------------------------------------------------------ */
/* Race state                                                          */
/* ------------------------------------------------------------------ */

type AiState = {
  /** progress in samples along the centerline */
  s: number;
  speed: number;
  lat: number;
  finished: boolean;
};

type RaceState = {
  phase: "countdown" | "racing" | "finished";
  countdownEnd: number;
  lastCount: number;
  goUntil: number;
  startAt: number;
  finishTime: number | null;
  finalPosition: number | null;
  playerProgress: number;
  lastIndex: number;
  lap: number;
  ai: AiState[];
};

const GRID: { s: number; lat: number }[] = [
  { s: -4, lat: 2.2 },
  { s: -16, lat: 2.2 },
  { s: -22, lat: -2.2 },
];
const PLAYER_GRID = { s: -10, lat: -2.2 };

function freshRace(t: number): RaceState {
  return {
    phase: "countdown",
    countdownEnd: t + 3.2,
    lastCount: 4,
    goUntil: 0,
    startAt: 0,
    finishTime: null,
    finalPosition: null,
    playerProgress: PLAYER_GRID.s,
    lastIndex:
      ((Math.round(PLAYER_GRID.s) % TRACK_SAMPLES) + TRACK_SAMPLES) %
      TRACK_SAMPLES,
    lap: 1,
    ai: AI_RIVALS.map((r, i) => ({
      s: GRID[i].s,
      speed: 0,
      lat: GRID[i].lat,
      finished: false,
    })),
  };
}

/** Ribbon geometry along the centerline between two lateral offsets. */
function ribbonGeometry(latA: number, latB: number, y: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= TRACK_SAMPLES; i++) {
    const s = TRACK[i % TRACK_SAMPLES];
    pos.push(s.x + s.nx * latA, y, s.z + s.nz * latA);
    pos.push(s.x + s.nx * latB, y, s.z + s.nz * latB);
    if (i < TRACK_SAMPLES) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------------------------------------------ */
/* Kart mesh (player + AI share the primitive build)                   */
/* ------------------------------------------------------------------ */

function KartMesh({
  color,
  wheelRefs,
  flameRef,
}: {
  color: string;
  wheelRefs?: React.MutableRefObject<(THREE.Group | null)[]>;
  flameRef?: React.MutableRefObject<THREE.Mesh | null>;
}) {
  return (
    <>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[1.3, 0.5, 2.1]} />
        <meshStandardMaterial color={color} roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.45, 1.1]}>
        <boxGeometry args={[1.1, 0.3, 0.25]} />
        <meshStandardMaterial color={PAPER} roughness={0.6} metalness={0.05} />
      </mesh>
      {flameRef && (
        <mesh
          ref={flameRef}
          position={[0, 0.5, -1.45]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[0.001, 0.001, 0.001]}
          visible={false}
        >
          <coneGeometry args={[0.34, 1.15, 12]} />
          <meshBasicMaterial color="#f0a37f" transparent opacity={0.9} />
        </mesh>
      )}
      <mesh position={[0, 0.95, -0.25]}>
        <boxGeometry args={[0.8, 0.45, 0.9]} />
        <meshStandardMaterial color={PINE} roughness={0.4} metalness={0.1} />
      </mesh>
      {[
        [-0.72, 0.34, 0.75],
        [0.72, 0.34, 0.75],
        [-0.72, 0.34, -0.75],
        [0.72, 0.34, -0.75],
      ].map((pos, i) => (
        <group
          key={i}
          ref={(el) => {
            if (wheelRefs) wheelRefs.current[i] = el;
          }}
          position={pos as [number, number, number]}
        >
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.34, 0.34, 0.24, 14]} />
            <meshStandardMaterial color={PINE_DEEP} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Teleport portal: ring + inner ring + disc + sign + ground ring. */
function PortalMesh({
  pos,
  faceAngle,
  texture,
  ringColor,
  innerRef,
  particlesRef,
}: {
  pos: { x: number; z: number };
  faceAngle: number;
  texture: THREE.Texture;
  ringColor: string;
  innerRef?: React.MutableRefObject<THREE.Mesh | null>;
  particlesRef?: React.MutableRefObject<THREE.Points | null>;
}) {
  const particleGeo = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const r = 1.55 + (i % 5) * 0.14;
      pts.push(Math.cos(a) * r, Math.sin(a) * r, 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return geo;
  }, []);
  useEffect(() => () => particleGeo.dispose(), [particleGeo]);

  return (
    <group position={[pos.x, 0, pos.z]} rotation={[0, faceAngle, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[2.0, 2.3, 40]} />
        <meshBasicMaterial color={ringColor} transparent opacity={0.8} />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <torusGeometry args={[2.05, 0.17, 12, 44]} />
        <meshBasicMaterial color={ringColor} />
      </mesh>
      <mesh ref={innerRef} position={[0, 2.2, 0]}>
        <torusGeometry args={[1.62, 0.07, 10, 40]} />
        <meshBasicMaterial color={SAGE} />
      </mesh>
      <mesh position={[0, 2.2, -0.05]}>
        <circleGeometry args={[1.95, 40]} />
        <meshBasicMaterial
          color={SAGE}
          transparent
          opacity={0.28}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <points ref={particlesRef} geometry={particleGeo} position={[0, 2.2, 0.1]}>
        <pointsMaterial color={PAPER} size={0.13} transparent opacity={0.9} />
      </points>
      <mesh position={[0, 4.85, 0]}>
        <planeGeometry args={[4.4, 1.1]} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

function GameWorld({
  input,
  hud,
  command,
  active,
  gateArmed,
  lang,
  onStand,
  onCheckpoint,
  onAllCheckpoints,
  onGate,
  onTeleport,
  onLap,
  onRaceFinish,
}: {
  input: GameInputRef;
  hud: HudRef;
  command: CommandRef;
  active: boolean;
  gateArmed: React.MutableRefObject<boolean>;
  lang: string;
  onStand: (projectId: string) => void;
  onCheckpoint: (index: number, total: number) => void;
  onAllCheckpoints: (elapsed: number) => void;
  onGate: () => void;
  onTeleport: (mode: "plaza" | "race") => void;
  onLap: (lap: number) => void;
  onRaceFinish: (position: number, time: number) => void;
}) {
  const plazaKart = useRef<KartState>(freshKart());
  const raceKart = useRef<KartState>(freshKart());
  const race = useRef<RaceState>(freshRace(0));
  const mode = useRef<"plaza" | "race">("plaza");
  const [modeView, setModeView] = useState<"plaza" | "race">("plaza");
  const portalInside = useRef(false);
  const returnInside = useRef(false);
  const snapCam = useRef(true);

  const kartGroup = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const shadowRef = useRef<THREE.Mesh>(null);
  const checkpointRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const flameRef = useRef<THREE.Mesh>(null);
  const standRefs = useRef<(THREE.Group | null)[]>([]);
  const portalInnerRef = useRef<THREE.Mesh>(null);
  const portalParticlesRef = useRef<THREE.Points>(null);
  const returnInnerRef = useRef<THREE.Mesh>(null);
  const aiGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const aiWheelRefs = useRef<(THREE.Group | null)[][]>([[], [], []]);
  const aiShadowRefs = useRef<(THREE.Mesh | null)[]>([]);
  const reducedMotion = useRef(
    typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const standTextures = useMemo(
    () =>
      STANDS.map((s, i) => {
        const p =
          projects.find((pr) => pr.id === s.projectId) ?? projects[0];
        return makeStandTexture(p, i);
      }),
    [],
  );
  const gateTexture = useMemo(() => makeGateTexture(), []);
  const racePortalTexture = useMemo(
    () =>
      makePortalTexture(
        lang === "id" ? "BALAPAN →" : "RACE →",
        ACCENT,
      ),
    [lang],
  );
  const plazaPortalTexture = useMemo(
    () => makePortalTexture("← PLAZA", PINE),
    [],
  );
  const checkerTexture = useMemo(() => makeCheckerTexture(), []);

  const trackGeo = useMemo(
    () => ribbonGeometry(-TRACK_WIDTH / 2, TRACK_WIDTH / 2, 0.02),
    [],
  );
  const edgeGeoA = useMemo(
    () => ribbonGeometry(TRACK_WIDTH / 2, TRACK_WIDTH / 2 + 0.45, 0.03),
    [],
  );
  const edgeGeoB = useMemo(
    () => ribbonGeometry(-TRACK_WIDTH / 2 - 0.45, -TRACK_WIDTH / 2, 0.03),
    [],
  );

  /* Deterministic infield/outfield trees, clear of the racing line.
     Instanced: two draw calls for the whole forest. */
  const treePositions = useMemo(() => {
    const out: { x: number; z: number; s: number }[] = [];
    let seed = 42;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let i = 0; i < 90 && out.length < 34; i++) {
      const a = rand() * Math.PI * 2;
      const r = 6 + rand() * 48;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      let clear = true;
      for (let j = 0; j < TRACK_SAMPLES; j += 4) {
        if (Math.hypot(TRACK[j].x - x, TRACK[j].z - z) < 9.5) {
          clear = false;
          break;
        }
      }
      if (clear && Math.hypot(RETURN_PORTAL_POS.x - x, RETURN_PORTAL_POS.z - z) > 5) {
        out.push({ x, z, s: 0.8 + rand() * 0.9 });
      }
    }
    return out;
  }, []);
  const treeConeRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunkRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    treePositions.forEach((tp, i) => {
      pos.set(tp.x, 1.9 * tp.s, tp.z);
      scl.set(tp.s, tp.s, tp.s);
      m.compose(pos, q, scl);
      treeConeRef.current?.setMatrixAt(i, m);
      pos.set(tp.x, 0.5 * tp.s, tp.z);
      m.compose(pos, q, scl);
      treeTrunkRef.current?.setMatrixAt(i, m);
    });
    if (treeConeRef.current) treeConeRef.current.instanceMatrix.needsUpdate = true;
    if (treeTrunkRef.current) treeTrunkRef.current.instanceMatrix.needsUpdate = true;
  }, [treePositions, modeView]);

  useEffect(
    () => () => {
      standTextures.forEach((t) => t.dispose());
      gateTexture.dispose();
      racePortalTexture.dispose();
      plazaPortalTexture.dispose();
      checkerTexture.dispose();
      trackGeo.dispose();
      edgeGeoA.dispose();
      edgeGeoB.dispose();
    },
    [
      standTextures,
      gateTexture,
      racePortalTexture,
      plazaPortalTexture,
      checkerTexture,
      trackGeo,
      edgeGeoA,
      edgeGeoB,
    ],
  );

  useEffect(() => {
    if (active) startEngine();
    else {
      stopEngine();
      setEngineSpeed(0);
    }
    return () => stopEngine();
  }, [active]);

  /* --- mode transitions ------------------------------------------------- */

  const setupRaceGrid = (t: number) => {
    const p = trackPointAt(PLAYER_GRID.s, PLAYER_GRID.lat);
    raceKart.current = freshKart(p.x, p.z, p.heading);
    race.current = freshRace(t);
    snapCam.current = true;
  };

  const enterRace = (t: number) => {
    setupRaceGrid(t);
    mode.current = "race";
    setModeView("race");
    returnInside.current = true;
    teleportSound();
    onTeleport("race");
  };

  const exitRace = () => {
    mode.current = "plaza";
    setModeView("plaza");
    portalInside.current = true; // do not bounce straight back in
    snapCam.current = true;
    teleportSound();
    onTeleport("plaza");
  };

  useFrame((state, dt) => {
    if (!active) return;
    const dtc = Math.min(dt, 0.05);
    const t = state.clock.elapsedTime;
    const inp = input.current;
    const cmd = command.current;

    if (cmd.enterRace) {
      cmd.enterRace = false;
      if (mode.current === "plaza") enterRace(t);
    }
    if (cmd.exitRace) {
      cmd.exitRace = false;
      if (mode.current === "race") exitRace();
    }
    if (cmd.restartRace) {
      cmd.restartRace = false;
      if (mode.current === "race") setupRaceGrid(t);
    }

    const inRace = mode.current === "race";
    const k = inRace ? raceKart.current : plazaKart.current;
    const r = race.current;

    // --- respawn ---------------------------------------------------------
    if (inp.respawn) {
      inp.respawn = false;
      if (inRace) {
        const p = trackPointAt(r.playerProgress, 0);
        k.x = p.x;
        k.z = p.z;
        k.heading = p.heading;
      } else {
        k.x = START_POS.x;
        k.z = START_POS.z;
        k.heading = START_HEADING;
        k.insideStand = k.insideStand.map(() => false);
        k.gateInside = false;
      }
      k.vx = 0;
      k.vz = 0;
      k.y = 0;
      k.vy = 0;
      snapCam.current = true;
    }

    // --- race phase clock --------------------------------------------------
    let countdown = 0;
    if (inRace && r.phase === "countdown") {
      const remain = r.countdownEnd - t;
      countdown = Math.max(0, Math.ceil(remain));
      if (countdown >= 1 && countdown < r.lastCount) {
        r.lastCount = countdown;
        countBeep(false);
      }
      if (remain <= 0) {
        r.phase = "racing";
        r.startAt = t;
        r.goUntil = t + 0.9;
        countBeep(true);
      }
    }
    const locked = inRace && r.phase === "countdown";

    // Off-track check needs the nearest centerline sample (race only).
    let nearestDist = 0;
    if (inRace) {
      let best = Infinity;
      let bestIdx = r.lastIndex;
      for (let o = -24; o <= 24; o++) {
        const idx =
          ((r.lastIndex + o) % TRACK_SAMPLES + TRACK_SAMPLES) % TRACK_SAMPLES;
        const d = Math.hypot(TRACK[idx].x - k.x, TRACK[idx].z - k.z);
        if (d < best) {
          best = d;
          bestIdx = idx;
        }
      }
      nearestDist = best;
      let delta = bestIdx - r.lastIndex;
      if (delta > TRACK_SAMPLES / 2) delta -= TRACK_SAMPLES;
      if (delta < -TRACK_SAMPLES / 2) delta += TRACK_SAMPLES;
      r.playerProgress += delta;
      r.lastIndex = bestIdx;
    }
    const offTrack = inRace && nearestDist > TRACK_WIDTH / 2;

    const { vf, spd, boosting, steer, throttle } = driveKart(
      k,
      inp,
      t,
      dtc,
      locked,
      offTrack,
    );

    if (!inRace && !k.started && throttle !== 0) {
      k.started = true;
      k.startTime = t;
    }

    const collide = (cx: number, cz: number, rad: number) => {
      const dx = k.x - cx;
      const dz = k.z - cz;
      const d = Math.hypot(dx, dz);
      const min = rad + KART_RADIUS;
      if (d < min && d > 0.0001) {
        const nx = dx / d;
        const nz = dz / d;
        k.x = cx + nx * min;
        k.z = cz + nz * min;
        const vn = k.vx * nx + k.vz * nz;
        if (vn < 0) {
          k.vx -= nx * vn;
          k.vz -= nz * vn;
          if (-vn > 3 && t - k.lastThud > 0.4) {
            k.lastThud = t;
            thud();
          }
        }
      }
    };

    let raceTime = 0;
    let position = 1;

    if (!inRace) {
      // --- plaza collisions, boundary, triggers -------------------------
      for (const s of STANDS) collide(s.x, s.z, STAND_COLLISION);
      collide(GATE_POS.x - 3, GATE_POS.z, GATE_PILLAR_RADIUS);
      collide(GATE_POS.x + 3, GATE_POS.z, GATE_PILLAR_RADIUS);

      const rr = Math.hypot(k.x, k.z);
      if (rr > PLAZA_RADIUS) {
        const nx = k.x / rr;
        const nz = k.z / rr;
        k.x = nx * PLAZA_RADIUS;
        k.z = nz * PLAZA_RADIUS;
        const vn = k.vx * nx + k.vz * nz;
        if (vn > 0) {
          k.vx -= nx * vn;
          k.vz -= nz * vn;
        }
      }

      for (let i = 0; i < STANDS.length; i++) {
        const s = STANDS[i];
        const near = Math.hypot(k.x - s.x, k.z - s.z) < STAND_TRIGGER;
        if (near && !k.insideStand[i]) {
          k.insideStand[i] = true;
          onStand(s.projectId);
        } else if (!near) {
          k.insideStand[i] = false;
        }
      }

      for (let i = 0; i < CHECKPOINTS.length; i++) {
        if (k.collected[i]) continue;
        const w = CHECKPOINTS[i];
        if (Math.hypot(k.x - w.x, k.z - w.z) < CHECKPOINT_TRIGGER) {
          k.collected[i] = true;
          k.collectedAt[i] = t;
          k.checkpoints += 1;
          blip();
          onCheckpoint(i, k.checkpoints);
          if (
            k.checkpoints === CHECKPOINTS.length &&
            k.allCheckpointsAt === null
          ) {
            const elapsed = k.started ? t - k.startTime : 0;
            k.allCheckpointsAt = elapsed;
            chime();
            onAllCheckpoints(elapsed);
          }
        }
      }

      const gateDist = Math.hypot(k.x - GATE_POS.x, k.z - GATE_POS.z);
      const gateNear = gateDist < GATE_TRIGGER;
      if (gateNear && !k.gateInside) {
        k.gateInside = true;
        if (gateArmed.current && !k.gateTriggered) {
          k.gateTriggered = true;
          gateSound();
          onGate();
        }
      } else if (!gateNear) {
        k.gateInside = false;
        k.gateTriggered = false;
      }

      // --- race portal: drive through to teleport -----------------------
      const portalDist = Math.hypot(k.x - PORTAL_POS.x, k.z - PORTAL_POS.z);
      if (portalDist < PORTAL_TRIGGER && !portalInside.current) {
        portalInside.current = true;
        enterRace(t);
        return; // next frame runs the race; avoid mixing HUD writes
      }
      if (portalDist > PORTAL_TRIGGER + 1.5) portalInside.current = false;
    } else {
      // --- race: boundary, AI, laps, finish ------------------------------
      const rr = Math.hypot(k.x, k.z);
      if (rr > ARENA_RADIUS) {
        const nx = k.x / rr;
        const nz = k.z / rr;
        k.x = nx * ARENA_RADIUS;
        k.z = nz * ARENA_RADIUS;
        const vn = k.vx * nx + k.vz * nz;
        if (vn > 0) {
          k.vx -= nx * vn;
          k.vz -= nz * vn;
        }
      }

      raceTime =
        r.phase === "countdown"
          ? 0
          : r.finishTime !== null
            ? r.finishTime
            : t - r.startAt;

      // AI rivals follow the centerline with a personal lateral offset.
      for (let i = 0; i < r.ai.length; i++) {
        const ai = r.ai[i];
        const rival = AI_RIVALS[i];
        if (r.phase !== "countdown") {
          const aheadIdx =
            ((Math.floor(ai.s) + 7) % TRACK_SAMPLES + TRACK_SAMPLES) %
            TRACK_SAMPLES;
          const curve = TRACK[aheadIdx].speedFactor;
          // Very subtle rubber-banding: at most +-4%, never a teleport.
          const gapM = (r.playerProgress - ai.s) * SAMPLE_SPACING;
          const band = 1 + clamp(gapM * 0.0006, -0.04, 0.04);
          const target =
            rival.speed * curve * band * (ai.finished ? 0.55 : 1);
          ai.speed += clamp(target - ai.speed, -9 * dtc, 6.5 * dtc);
          ai.s += (ai.speed * dtc) / SAMPLE_SPACING;
          ai.lat =
            GRID[i].lat + Math.sin(t * 0.35 + i * 2.1) * 0.8;
          if (!ai.finished && ai.s >= RACE_LAPS * TRACK_SAMPLES) {
            ai.finished = true;
          }
        }
        const p = trackPointAt(ai.s, ai.lat);
        const grp = aiGroupRefs.current[i];
        if (grp) {
          grp.position.set(p.x, 0, p.z);
          grp.rotation.y = p.heading;
          grp.rotation.z =
            Math.sin(t * 2 + i) * 0.02 * Math.min(1, ai.speed / 12);
        }
        const wheels = aiWheelRefs.current[i];
        if (wheels) {
          for (const w of wheels) {
            if (w) w.rotation.x += (ai.speed * dtc) / 0.34;
          }
        }
        const sh = aiShadowRefs.current[i];
        if (sh) sh.position.set(p.x, 0.02, p.z);
        // Player bumps an AI kart: circle push, same as plaza stands.
        collide(p.x, p.z, KART_RADIUS);
      }

      position =
        1 + r.ai.filter((ai) => ai.s > r.playerProgress).length;

      const newLap = clamp(
        Math.floor(Math.max(0, r.playerProgress) / TRACK_SAMPLES) + 1,
        1,
        RACE_LAPS,
      );
      if (newLap > r.lap && r.phase === "racing") {
        r.lap = newLap;
        blip();
        onLap(newLap);
      }

      if (
        r.phase === "racing" &&
        r.playerProgress >= RACE_LAPS * TRACK_SAMPLES
      ) {
        r.phase = "finished";
        r.finishTime = t - r.startAt;
        raceTime = r.finishTime;
        r.finalPosition = position;
        finishSound();
        onRaceFinish(position, r.finishTime);
      }

      // Return portal: drive in to teleport back to the plaza.
      const retDist = Math.hypot(
        k.x - RETURN_PORTAL_POS.x,
        k.z - RETURN_PORTAL_POS.z,
      );
      if (retDist < PORTAL_TRIGGER && !returnInside.current) {
        returnInside.current = true;
        exitRace();
        return;
      }
      if (retDist > PORTAL_TRIGGER + 1.5) returnInside.current = false;
    }

    // --- HUD ---------------------------------------------------------------
    const pk = plazaKart.current;
    const elapsed = pk.started ? t - pk.startTime : 0;
    let bearing = 0;
    const bearingToGate = pk.checkpoints >= CHECKPOINTS.length;
    {
      let tx = GATE_POS.x;
      let tz = GATE_POS.z;
      if (!bearingToGate) {
        let bestD = Infinity;
        for (let i = 0; i < CHECKPOINTS.length; i++) {
          if (pk.collected[i]) continue;
          const d = Math.hypot(
            CHECKPOINTS[i].x - pk.x,
            CHECKPOINTS[i].z - pk.z,
          );
          if (d < bestD) {
            bestD = d;
            tx = CHECKPOINTS[i].x;
            tz = CHECKPOINTS[i].z;
          }
        }
      }
      bearing = screenBearing(pk, tx, tz);
    }
    const trackAhead = trackPointAt(r.playerProgress + 14, 0);
    hud.current = {
      speedKmh: Math.round(Math.hypot(k.vx, k.vz) * 3.6),
      checkpoints: pk.checkpoints,
      time: elapsed,
      best: hud.current.best,
      boosting,
      boostReady: t >= k.cooldownUntil,
      started: pk.started,
      bearing,
      bearingToGate,
      mode: mode.current,
      portalBearing: screenBearing(pk, PORTAL_POS.x, PORTAL_POS.z),
      racePhase: inRace ? r.phase : null,
      countdown:
        inRace && r.phase === "racing" && t < r.goUntil ? 0 : countdown,
      lap: r.lap,
      position,
      raceTime,
      raceBest: hud.current.raceBest,
      finalPosition: r.finalPosition,
      trackBearing: inRace ? screenBearing(k, trackAhead.x, trackAhead.z) : 0,
    };
    setEngineSpeed(Math.min(1, Math.hypot(k.vx, k.vz) / MAX_SPEED));

    // --- player kart visuals -------------------------------------------------
    const g = kartGroup.current;
    if (g) {
      g.position.set(k.x, k.y, k.z);
      g.rotation.y = k.heading;
      const targetTilt = steer * clamp(spd / 14, 0, 1) * 0.09;
      g.rotation.z += (targetTilt - g.rotation.z) * (1 - Math.exp(-8 * dtc));
      const targetPitch = -throttle * clamp(spd / 14, 0, 1) * 0.045;
      g.rotation.x += (targetPitch - g.rotation.x) * (1 - Math.exp(-6 * dtc));
    }
    wheelRefs.current.forEach((w, wi) => {
      if (!w) return;
      w.rotation.x += (vf * dtc) / 0.34;
      if (wi < 2) {
        const targetYaw = -steer * 0.45;
        w.rotation.y += (targetYaw - w.rotation.y) * (1 - Math.exp(-12 * dtc));
      }
    });
    const flame = flameRef.current;
    if (flame) {
      const target = boosting ? 1 : 0;
      const ns =
        flame.scale.x + (target - flame.scale.x) * (1 - Math.exp(-10 * dtc));
      flame.scale.set(ns, ns, Math.max(0.001, ns));
      flame.visible = ns > 0.03;
    }
    const sh = shadowRef.current;
    if (sh) {
      sh.position.set(k.x, 0.02, k.z);
      const s = Math.max(0.55, 1 - k.y * 0.1);
      sh.scale.setScalar(s);
      const m = sh.material as THREE.MeshBasicMaterial;
      m.opacity = Math.max(0.12, 0.35 - k.y * 0.06);
    }

    // Portal idle motion: slow inner ring + particles. Purpose: the
    // portal must read as "active doorway" from across the plaza.
    // Reduced motion keeps it perfectly still.
    if (!reducedMotion.current) {
      if (portalInnerRef.current) portalInnerRef.current.rotation.z += dtc * 0.7;
      if (returnInnerRef.current) returnInnerRef.current.rotation.z -= dtc * 0.7;
      if (portalParticlesRef.current)
        portalParticlesRef.current.rotation.z -= dtc * 0.45;
    }

    if (!inRace) {
      for (let i = 0; i < CHECKPOINTS.length; i++) {
        const mesh = checkpointRefs.current[i];
        if (!mesh) continue;
        const ring = ringRefs.current[i];
        if (pk.collected[i]) {
          const age = t - pk.collectedAt[i];
          const pop =
            age < 0.09
              ? 1 + (age / 0.09) * 0.6
              : Math.max(0, 1.6 - (age - 0.09) * 7);
          mesh.scale.setScalar(pop);
          mesh.visible = pop > 0;
          mesh.rotation.y += dtc * 9;
          if (ring) {
            const rp = Math.min(1, age / 0.55);
            ring.visible = rp < 1;
            ring.scale.setScalar(0.4 + rp * 2.6);
            (ring.material as THREE.MeshBasicMaterial).opacity =
              0.85 * (1 - rp);
          }
          continue;
        }
        if (ring) ring.visible = false;
        if (!reducedMotion.current) {
          mesh.rotation.y += dtc * 0.5;
          mesh.position.y = 1.1 + Math.sin(t * 1.5 + i * 1.3) * 0.15;
        }
      }
      for (let i = 0; i < STANDS.length; i++) {
        const grp = standRefs.current[i];
        if (!grp) continue;
        const near = pk.insideStand[i];
        const target = near ? 1.06 : 1;
        const ns =
          grp.scale.x + (target - grp.scale.x) * (1 - Math.exp(-8 * dtc));
        grp.scale.setScalar(ns);
      }
    }

    // --- chase camera ---------------------------------------------------------
    let dh = k.heading - k.camHeading;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    k.camHeading += dh * (1 - Math.exp(-3.2 * dtc));
    const cfx = Math.sin(k.camHeading);
    const cfz = Math.cos(k.camHeading);
    const fx = Math.sin(k.heading);
    const fz = Math.cos(k.heading);
    const cam = state.camera as THREE.PerspectiveCamera;
    const back = 8.5 + Math.min(1.2, spd * 0.05);
    const desired = new THREE.Vector3(k.x - cfx * back, 4.2, k.z - cfz * back);
    if (snapCam.current) {
      snapCam.current = false;
      k.camHeading = k.heading;
      cam.position.copy(desired);
    } else {
      cam.position.lerp(desired, 1 - Math.exp(-5 * dtc));
    }
    cam.lookAt(k.x + fx * 4.5, 1, k.z + fz * 4.5);
    const targetFov = boosting ? 61 : 55;
    if (Math.abs(cam.fov - targetFov) > 0.05) {
      cam.fov += (targetFov - cam.fov) * (1 - Math.exp(-4 * dtc));
      cam.updateProjectionMatrix();
    }
  });

  const startLine = trackPointAt(0, 0);
  const portalFace = Math.atan2(-PORTAL_POS.x, -PORTAL_POS.z);
  const returnFace = Math.atan2(
    startLine.x - RETURN_PORTAL_POS.x,
    startLine.z - RETURN_PORTAL_POS.z,
  );

  return (
    <>
      <color attach="background" args={[PINE_DEEP]} />
      <fog
        attach="fog"
        args={modeView === "race" ? [PINE_DEEP, 42, 115] : [PINE_DEEP, 26, 62]}
      />
      <hemisphereLight args={[SAGE, PINE_DEEP, 0.55]} />
      <directionalLight position={[10, 18, 6]} intensity={1.15} />

      {/* Player kart, built from primitives */}
      <mesh
        ref={shadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[START_POS.x, 0.02, START_POS.z]}
      >
        <circleGeometry args={[1.15, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.35} />
      </mesh>
      <group
        ref={kartGroup}
        position={[START_POS.x, 0, START_POS.z]}
        rotation={[0, START_HEADING, 0]}
      >
        <KartMesh color={ACCENT} wheelRefs={wheelRefs} flameRef={flameRef} />
      </group>

      {modeView === "plaza" && (
        <group>
          {/* Plaza floor and boundary ring */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <circleGeometry args={[22.5, 48]} />
            <meshStandardMaterial color={GROUND} roughness={1} metalness={0} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <ringGeometry args={[20.9, 21.3, 64]} />
            <meshBasicMaterial color={ACCENT} transparent opacity={0.85} />
          </mesh>

          {STANDS.map((s) => (
            <mesh
              key={`ring-${s.projectId}`}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[s.x, 0.03, s.z]}
            >
              <ringGeometry args={[1.7, 1.9, 40]} />
              <meshBasicMaterial color={PINE} transparent opacity={0.5} />
            </mesh>
          ))}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[2.6, 2.85, 48]} />
            <meshBasicMaterial color={PINE} transparent opacity={0.35} />
          </mesh>

          {STANDS.map((s, i) => (
            <group
              key={s.projectId}
              ref={(el) => {
                standRefs.current[i] = el;
              }}
              position={[s.x, 1.65, s.z]}
              rotation={[0, -Math.atan2(s.z, s.x) - Math.PI / 2, 0]}
            >
              <mesh>
                <planeGeometry args={[2.2, 3.3]} />
                <meshBasicMaterial
                  map={standTextures[i]}
                  transparent
                  alphaTest={0.05}
                />
              </mesh>
              <mesh position={[0, 0, -0.012]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[2.2, 3.3]} />
                <meshBasicMaterial
                  map={standTextures[i]}
                  transparent
                  alphaTest={0.05}
                />
              </mesh>
            </group>
          ))}

          {CHECKPOINTS.map((w, i) => (
            <group key={i}>
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[w.x, 0.03, w.z]}
              >
                <ringGeometry args={[0.95, 1.15, 32]} />
                <meshBasicMaterial color={ACCENT} transparent opacity={0.55} />
              </mesh>
              <mesh
                ref={(el) => {
                  ringRefs.current[i] = el;
                }}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[w.x, 0.05, w.z]}
                visible={false}
              >
                <ringGeometry args={[0.9, 1.05, 32]} />
                <meshBasicMaterial color={ACCENT} transparent opacity={0} />
              </mesh>
              <mesh
                ref={(el) => {
                  checkpointRefs.current[i] = el;
                }}
                position={[w.x, 1.1, w.z]}
              >
                <octahedronGeometry args={[0.72, 0]} />
                <meshBasicMaterial color={ACCENT} />
              </mesh>
            </group>
          ))}

          {/* Contact gate, north end */}
          <group position={[GATE_POS.x, 0, GATE_POS.z]}>
            <mesh position={[-3, 1.7, 0]}>
              <boxGeometry args={[0.5, 3.4, 0.5]} />
              <meshBasicMaterial color={ACCENT} />
            </mesh>
            <mesh position={[3, 1.7, 0]}>
              <boxGeometry args={[0.5, 3.4, 0.5]} />
              <meshBasicMaterial color={ACCENT} />
            </mesh>
            <mesh position={[0, 3.55, 0]}>
              <boxGeometry args={[6.5, 0.5, 0.5]} />
              <meshBasicMaterial color={ACCENT} />
            </mesh>
            <mesh position={[0, 2.6, 0.35]}>
              <planeGeometry args={[5, 1.25]} />
              <meshBasicMaterial
                map={gateTexture}
                transparent
                alphaTest={0.05}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>

          {/* Race portal, east side: drive through to teleport */}
          <PortalMesh
            pos={PORTAL_POS}
            faceAngle={portalFace}
            texture={racePortalTexture}
            ringColor={ACCENT}
            innerRef={portalInnerRef}
            particlesRef={portalParticlesRef}
          />
        </group>
      )}

      {modeView === "race" && (
        <group>
          {/* Arena ground, track ribbon and edges */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
            <circleGeometry args={[62, 56]} />
            <meshStandardMaterial color="#aebfa0" roughness={1} metalness={0} />
          </mesh>
          <mesh geometry={trackGeo}>
            <meshStandardMaterial color={ASPHALT} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={edgeGeoA}>
            <meshBasicMaterial color={PAPER} transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={edgeGeoB}>
            <meshBasicMaterial color={ACCENT} transparent opacity={0.9} side={THREE.DoubleSide} />
          </mesh>

          {/* Start/finish checker line */}
          <mesh
            rotation={[-Math.PI / 2, 0, -startLine.heading]}
            position={[startLine.x, 0.04, startLine.z]}
          >
            <planeGeometry args={[TRACK_WIDTH, 1.6]} />
            <meshBasicMaterial map={checkerTexture} />
          </mesh>

          {/* Corner cones every 10 samples, alternating sides */}
          {Array.from({ length: 16 }, (_, i) => {
            const p = trackPointAt(i * 10, i % 2 === 0 ? 5.9 : -5.9);
            return (
              <mesh key={i} position={[p.x, 0.45, p.z]}>
                <coneGeometry args={[0.42, 0.9, 10]} />
                <meshBasicMaterial color={i % 2 === 0 ? ACCENT : PAPER} />
              </mesh>
            );
          })}

          {/* Instanced trees */}
          <instancedMesh
            ref={treeConeRef}
            args={[undefined, undefined, treePositions.length]}
          >
            <coneGeometry args={[1.6, 3.8, 8]} />
            <meshStandardMaterial color={PINE_DEEP} roughness={1} />
          </instancedMesh>
          <instancedMesh
            ref={treeTrunkRef}
            args={[undefined, undefined, treePositions.length]}
          >
            <cylinderGeometry args={[0.22, 0.3, 1.1, 6]} />
            <meshStandardMaterial color={INK} roughness={1} />
          </instancedMesh>

          {/* AI rivals + blob shadows */}
          {AI_RIVALS.map((rival, i) => {
            const p = trackPointAt(GRID[i].s, GRID[i].lat);
            return (
              <group key={i}>
                <mesh
                  ref={(el) => {
                    aiShadowRefs.current[i] = el;
                  }}
                  rotation={[-Math.PI / 2, 0, 0]}
                  position={[p.x, 0.02, p.z]}
                >
                  <circleGeometry args={[1.15, 24]} />
                  <meshBasicMaterial color="#000000" transparent opacity={0.3} />
                </mesh>
                <group
                  ref={(el) => {
                    aiGroupRefs.current[i] = el;
                  }}
                  position={[p.x, 0, p.z]}
                  rotation={[0, p.heading, 0]}
                >
                  <KartMesh
                    color={rival.color}
                    wheelRefs={{
                      current: aiWheelRefs.current[i],
                    } as React.MutableRefObject<(THREE.Group | null)[]>}
                  />
                </group>
              </group>
            );
          })}

          {/* Return portal infield: drive in to go back to the plaza */}
          <PortalMesh
            pos={RETURN_PORTAL_POS}
            faceAngle={returnFace}
            texture={plazaPortalTexture}
            ringColor={SAGE}
            innerRef={returnInnerRef}
          />
        </group>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Canvas wrapper                                                      */
/* ------------------------------------------------------------------ */

export default function GameScene({
  input,
  hud,
  command,
  active,
  gateArmed,
  lang,
  onStand,
  onCheckpoint,
  onAllCheckpoints,
  onGate,
  onTeleport,
  onLap,
  onRaceFinish,
}: {
  input: GameInputRef;
  hud: HudRef;
  command: CommandRef;
  active: boolean;
  gateArmed: React.MutableRefObject<boolean>;
  lang: string;
  onStand: (projectId: string) => void;
  onCheckpoint: (index: number, total: number) => void;
  onAllCheckpoints: (elapsed: number) => void;
  onGate: () => void;
  onTeleport: (mode: "plaza" | "race") => void;
  onLap: (lap: number) => void;
  onRaceFinish: (position: number, time: number) => void;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 4.2, START_POS.z + 8.5], fov: 55 }}
      gl={{ antialias: true }}
      frameloop={active ? "always" : "never"}
      aria-hidden
    >
      <GameWorld
        input={input}
        hud={hud}
        command={command}
        active={active}
        gateArmed={gateArmed}
        lang={lang}
        onStand={onStand}
        onCheckpoint={onCheckpoint}
        onAllCheckpoints={onAllCheckpoints}
        onGate={onGate}
        onTeleport={onTeleport}
        onLap={onLap}
        onRaceFinish={onRaceFinish}
      />
    </Canvas>
  );
}
