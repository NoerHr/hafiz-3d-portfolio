"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  ACCEL,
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
  STANDS,
  STAND_COLLISION,
  STAND_TRIGGER,
  START_HEADING,
  START_POS,
  TURN_RATE,
  WEBS,
  WEB_TRIGGER,
  type GameInputRef,
  type HudRef,
} from "@/components/game/gameWorld";
import { projects, type Project } from "@/content/projects";
import {
  blip,
  boostSound,
  chime,
  gateSound,
  setEngineSpeed,
  startEngine,
  stopEngine,
  thud,
} from "@/components/game/gameAudio";

const NAVY_CARD = "#12294a";
const NAVY_DEEP = "#0a1829";
const GROUND = "#14304e";
const AMBER = "#f59e0b";
const RED = "#c8102e";
const OFFWHITE = "#f9f7f2";
const MUTED = "#9fb0c3";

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
 * One stand panel (512×768): card on top, post below, transparent around
 * it — so a stand is a single plane mesh (draw-call budget, SPEC §11).
 */
function makeStandTexture(project: Project, index: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 768);

  // Post (bottom) — dark, so the panel reads as a stand, not a floating card
  ctx.fillStyle = "#0d1f38";
  ctx.fillRect(232, 500, 48, 268);

  // Panel body
  roundRect(ctx, 24, 24, 464, 500, 28);
  ctx.fillStyle = NAVY_CARD;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.stroke();

  // Amber top strip
  ctx.save();
  roundRect(ctx, 24, 24, 464, 500, 28);
  ctx.clip();
  ctx.fillStyle = AMBER;
  ctx.fillRect(24, 24, 464, 12);
  ctx.restore();

  // Index + REPO/LIVE pill
  ctx.fillStyle = AMBER;
  ctx.font = "700 40px Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(String(index + 1).padStart(2, "0"), 464, 92);
  ctx.font = "700 22px Arial, sans-serif";
  ctx.textAlign = "left";
  const pill = project.linkKind === "repo" ? "REPO" : "LIVE";
  const pillW = ctx.measureText(pill).width + 32;
  roundRect(ctx, 48, 56, pillW, 40, 20);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.textAlign = "center";
  ctx.fillText(pill, 48 + pillW / 2, 84);

  // Title (max 3 lines)
  ctx.fillStyle = OFFWHITE;
  ctx.font = "700 46px Arial, sans-serif";
  ctx.textAlign = "left";
  const lines = wrapText(ctx, project.title, 416).slice(0, 3);
  let y = 190;
  for (const line of lines) {
    ctx.fillText(line, 48, y);
    y += 56;
  }

  // Footer
  ctx.fillStyle = AMBER;
  ctx.font = "700 28px Arial, sans-serif";
  ctx.fillText("Bump me → case study", 48, 480);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Spider web: concentric arcs + radial lines, drawn once, reused ×5. */
function makeWebTexture(): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, s, s);
  ctx.strokeStyle = "rgba(249,247,242,0.95)";
  ctx.lineWidth = 3;
  const cx = s / 2;
  const cy = s / 2;
  const spokes = 8;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
    ctx.stroke();
  }
  for (let r = 24; r <= 120; r += 24) {
    ctx.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const rr = r * (1 + 0.08 * Math.sin(a * 3));
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = AMBER;
  ctx.font = "900 64px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CONTACT ↓", 256, 84);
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
  webs: number;
  allWebsAt: number | null;
  insideStand: boolean[];
  gateInside: boolean;
  gateTriggered: boolean;
  lastThud: number;
};

function freshKart(): KartState {
  return {
    x: START_POS.x,
    z: START_POS.z,
    heading: START_HEADING,
    vx: 0,
    vz: 0,
    y: 0,
    vy: 0,
    boostUntil: -1,
    cooldownUntil: 0,
    started: false,
    startTime: 0,
    collected: WEBS.map(() => false),
    webs: 0,
    allWebsAt: null,
    insideStand: STANDS.map(() => false),
    gateInside: false,
    gateTriggered: false,
    lastThud: -1,
  };
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

function GameWorld({
  input,
  hud,
  active,
  gateArmed,
  onStand,
  onWeb,
  onAllWebs,
  onGate,
}: {
  input: GameInputRef;
  hud: HudRef;
  active: boolean;
  gateArmed: React.MutableRefObject<boolean>;
  onStand: (projectId: string) => void;
  onWeb: (index: number, total: number) => void;
  onAllWebs: (elapsed: number) => void;
  onGate: () => void;
}) {
  const kart = useRef<KartState>(freshKart());
  const kartGroup = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const shadowRef = useRef<THREE.Mesh>(null);
  const webRefs = useRef<(THREE.Mesh | null)[]>([]);
  const standRefs = useRef<(THREE.Group | null)[]>([]);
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
  const webTexture = useMemo(() => makeWebTexture(), []);
  const gateTexture = useMemo(() => makeGateTexture(), []);

  useEffect(
    () => () => {
      standTextures.forEach((t) => t.dispose());
      webTexture.dispose();
      gateTexture.dispose();
    },
    [standTextures, webTexture, gateTexture],
  );

  // Engine hum follows the active state; always stop on unmount.
  useEffect(() => {
    if (active) startEngine();
    else {
      stopEngine();
      setEngineSpeed(0);
    }
    return () => stopEngine();
  }, [active]);

  useFrame((state, dt) => {
    if (!active) return;
    const dtc = Math.min(dt, 0.05);
    const t = state.clock.elapsedTime;
    const k = kart.current;
    const inp = input.current;

    // --- consume edge-triggered inputs ---------------------------------
    if (inp.respawn) {
      inp.respawn = false;
      const fresh = freshKart();
      // Keep collected webs + timer on respawn — only the kart resets.
      k.x = fresh.x;
      k.z = fresh.z;
      k.heading = fresh.heading;
      k.vx = 0;
      k.vz = 0;
      k.y = 0;
      k.vy = 0;
      k.insideStand = k.insideStand.map(() => false);
      k.gateInside = false;
    }
    if (inp.hop && k.y === 0) {
      k.vy = HOP_VELOCITY;
    }
    inp.hop = false;

    // --- boost -----------------------------------------------------------
    if (inp.boost && t >= k.cooldownUntil) {
      k.boostUntil = t + BOOST_DURATION;
      k.cooldownUntil = t + BOOST_COOLDOWN;
      boostSound();
    }
    inp.boost = false;
    const boosting = t < k.boostUntil;

    const throttle = clamp(inp.throttle, -1, 1);
    const steer = clamp(inp.steer, -1, 1);

    if (!k.started && throttle !== 0) {
      k.started = true;
      k.startTime = t;
    }

    // --- kinematic arcade physics (SPEC §7.4) ---------------------------
    // Forward/side decomposition of velocity.
    let fx = Math.sin(k.heading);
    let fz = Math.cos(k.heading);
    let sx = Math.cos(k.heading);
    let sz = -Math.sin(k.heading);
    let vf = k.vx * fx + k.vz * fz;
    let vs = k.vx * sx + k.vz * sz;

    vf += throttle * ACCEL * dtc;
    vf *= Math.exp(-DRAG * dtc);
    const maxF = boosting ? MAX_SPEED * BOOST_MULT : MAX_SPEED;
    vf = clamp(vf, -MAX_REVERSE, maxF);

    const spd = Math.abs(vf);
    let turn = steer * TURN_RATE * clamp(spd / 8, 0, 1) * dtc;
    if (vf < -0.5) turn = -turn; // reversing flips steering
    if (spd > 12) turn *= 1 - Math.min(0.35, ((spd - 12) / 14) * 0.35);
    k.heading += turn;

    // Grip: sideways velocity dies fast (slowly while boosting → drift).
    const grip = boosting ? GRIP_BOOST : GRIP_NORMAL;
    vs *= Math.exp(-grip * dtc);

    // Recompose with the NEW heading so turning doesn't leak velocity.
    fx = Math.sin(k.heading);
    fz = Math.cos(k.heading);
    sx = Math.cos(k.heading);
    sz = -Math.sin(k.heading);
    k.vx = fx * vf + sx * vs;
    k.vz = fz * vf + sz * vs;

    k.x += k.vx * dtc;
    k.z += k.vz * dtc;

    // Hop: plain parabola, no engine.
    if (k.y > 0 || k.vy !== 0) {
      k.y += k.vy * dtc;
      k.vy -= GRAVITY * dtc;
      if (k.y <= 0) {
        k.y = 0;
        k.vy = 0;
      }
    }

    // --- collisions: circle vs circle (stands + gate pillars) ----------
    const collide = (cx: number, cz: number, r: number) => {
      const dx = k.x - cx;
      const dz = k.z - cz;
      const d = Math.hypot(dx, dz);
      const min = r + KART_RADIUS;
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
    for (const s of STANDS) collide(s.x, s.z, STAND_COLLISION);
    collide(GATE_POS.x - 3, GATE_POS.z, GATE_PILLAR_RADIUS);
    collide(GATE_POS.x + 3, GATE_POS.z, GATE_PILLAR_RADIUS);

    // --- soft circular boundary (radius 21 m) ---------------------------
    const r = Math.hypot(k.x, k.z);
    if (r > PLAZA_RADIUS) {
      const nx = k.x / r;
      const nz = k.z / r;
      k.x = nx * PLAZA_RADIUS;
      k.z = nz * PLAZA_RADIUS;
      const vn = k.vx * nx + k.vz * nz;
      if (vn > 0) {
        k.vx -= nx * vn;
        k.vz -= nz * vn;
      }
    }

    // --- stand triggers (edge: only on ENTER, 2.2 m) --------------------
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

    // --- web pickups -------------------------------------------------------
    for (let i = 0; i < WEBS.length; i++) {
      if (k.collected[i]) continue;
      const w = WEBS[i];
      if (Math.hypot(k.x - w.x, k.z - w.z) < WEB_TRIGGER) {
        k.collected[i] = true;
        k.webs += 1;
        blip();
        onWeb(i, k.webs);
        if (k.webs === WEBS.length && k.allWebsAt === null) {
          const elapsed = k.started ? t - k.startTime : 0;
          k.allWebsAt = elapsed;
          chime();
          onAllWebs(elapsed);
        }
      }
    }

    // --- contact gate -------------------------------------------------------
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
      k.gateTriggered = false; // re-arm once the kart drives away
    }

    // --- HUD ---------------------------------------------------------------
    const elapsed = k.started ? t - k.startTime : 0;
    hud.current = {
      speedKmh: Math.round(Math.hypot(k.vx, k.vz) * 3.6),
      webs: k.webs,
      time: elapsed,
      best: hud.current.best,
      boosting,
      boostReady: t >= k.cooldownUntil,
      started: k.started,
    };
    setEngineSpeed(Math.min(1, Math.hypot(k.vx, k.vz) / MAX_SPEED));

    // --- visuals -------------------------------------------------------------
    const g = kartGroup.current;
    if (g) {
      g.position.set(k.x, k.y, k.z);
      g.rotation.y = k.heading;
      // Lean into turns, tiny suspension bounce
      const targetTilt = -steer * clamp(spd / 14, 0, 1) * 0.08;
      g.rotation.z += (targetTilt - g.rotation.z) * (1 - Math.exp(-8 * dtc));
    }
    for (const w of wheelRefs.current) {
      if (w) w.rotation.x += (vf * dtc) / 0.34;
    }
    const sh = shadowRef.current;
    if (sh) {
      sh.position.set(k.x, 0.02, k.z);
      const s = Math.max(0.55, 1 - k.y * 0.1);
      sh.scale.setScalar(s);
      const m = sh.material as THREE.MeshBasicMaterial;
      m.opacity = Math.max(0.12, 0.35 - k.y * 0.06);
    }
    for (let i = 0; i < WEBS.length; i++) {
      const mesh = webRefs.current[i];
      if (!mesh) continue;
      if (k.collected[i]) {
        // Quick shrink-out on pickup.
        const ns = Math.max(0, mesh.scale.x - dtc * 6);
        mesh.scale.setScalar(ns);
        mesh.visible = ns > 0;
        continue;
      }
      if (!reducedMotion.current) {
        mesh.rotation.y += dtc * 0.5;
        mesh.position.y = 1.1 + Math.sin(t * 1.5 + i * 1.3) * 0.15;
      }
    }
    for (let i = 0; i < STANDS.length; i++) {
      const grp = standRefs.current[i];
      if (!grp) continue;
      const near = k.insideStand[i];
      const target = near ? 1.06 : 1;
      const ns = grp.scale.x + (target - grp.scale.x) * (1 - Math.exp(-8 * dtc));
      grp.scale.setScalar(ns);
    }

    // --- chase camera ---------------------------------------------------------
    const cam = state.camera;
    const desired = new THREE.Vector3(
      k.x - fx * 8.5,
      4.2,
      k.z - fz * 8.5,
    );
    const ck = 1 - Math.exp(-3.5 * dtc);
    cam.position.lerp(desired, ck);
    cam.lookAt(k.x + fx * 4, 1, k.z + fz * 4);
  });

  return (
    <>
      <color attach="background" args={[NAVY_DEEP]} />
      <fog attach="fog" args={[NAVY_DEEP, 26, 62]} />
      <hemisphereLight args={[MUTED, NAVY_DEEP, 0.55]} />
      <directionalLight position={[10, 18, 6]} intensity={1.15} />

      {/* Plaza floor + amber boundary ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[22.5, 48]} />
        <meshStandardMaterial color={GROUND} roughness={1} metalness={0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[20.9, 21.3, 64]} />
        <meshBasicMaterial color={AMBER} transparent opacity={0.85} />
      </mesh>

      {/* Blob shadow (no shadow maps — SPEC §7.6.5) */}
      <mesh
        ref={shadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[START_POS.x, 0.02, START_POS.z]}
      >
        <circleGeometry args={[1.15, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.35} />
      </mesh>

      {/* Spider kart — primitives only, no model files */}
      <group
        ref={kartGroup}
        position={[START_POS.x, 0, START_POS.z]}
        rotation={[0, START_HEADING, 0]}
      >
        {/* Body */}
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[1.3, 0.5, 2.1]} />
          <meshStandardMaterial color={RED} roughness={0.6} metalness={0.1} />
        </mesh>
        {/* Amber front bumper / nose */}
        <mesh position={[0, 0.45, 1.1]}>
          <boxGeometry args={[1.1, 0.3, 0.25]} />
          <meshStandardMaterial color={AMBER} roughness={0.6} metalness={0.1} />
        </mesh>
        {/* Cockpit */}
        <mesh position={[0, 0.95, -0.25]}>
          <boxGeometry args={[0.8, 0.45, 0.9]} />
          <meshStandardMaterial color={NAVY_DEEP} roughness={0.4} metalness={0.2} />
        </mesh>
        {/* Wheels — spin around the kart-local X axle */}
        {[
          [-0.72, 0.34, 0.75],
          [0.72, 0.34, 0.75],
          [-0.72, 0.34, -0.75],
          [0.72, 0.34, -0.75],
        ].map((pos, i) => (
          <group
            key={i}
            ref={(el) => {
              wheelRefs.current[i] = el;
            }}
            position={pos as [number, number, number]}
          >
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.34, 0.34, 0.24, 14]} />
              <meshStandardMaterial color={NAVY_DEEP} roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Project stands — one plane each, canvas texture incl. post */}
      {STANDS.map((s, i) => (
        <group
          key={s.projectId}
          ref={(el) => {
            standRefs.current[i] = el;
          }}
          position={[s.x, 1.65, s.z]}
          // Face the plaza center: plane normal (sin θ, cos θ) must equal
          // (-cos a, -sin a) where a = atan2(z, x) → θ = -a - π/2.
          rotation={[0, -Math.atan2(s.z, s.x) - Math.PI / 2, 0]}
        >
          <mesh>
            <planeGeometry args={[2.2, 3.3]} />
            <meshBasicMaterial
              map={standTextures[i]}
              transparent
              alphaTest={0.05}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Collectible webs */}
      {WEBS.map((w, i) => (
        <mesh
          key={i}
          ref={(el) => {
            webRefs.current[i] = el;
          }}
          position={[w.x, 1.1, w.z]}
        >
          <planeGeometry args={[1.6, 1.6]} />
          <meshBasicMaterial
            map={webTexture}
            transparent
            alphaTest={0.05}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Contact gate — north end */}
      <group position={[GATE_POS.x, 0, GATE_POS.z]}>
        <mesh position={[-3, 1.7, 0]}>
          <boxGeometry args={[0.5, 3.4, 0.5]} />
          <meshStandardMaterial color={AMBER} roughness={0.6} />
        </mesh>
        <mesh position={[3, 1.7, 0]}>
          <boxGeometry args={[0.5, 3.4, 0.5]} />
          <meshStandardMaterial color={AMBER} roughness={0.6} />
        </mesh>
        <mesh position={[0, 3.55, 0]}>
          <boxGeometry args={[6.5, 0.5, 0.5]} />
          <meshStandardMaterial color={AMBER} roughness={0.6} />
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
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Canvas wrapper                                                      */
/* ------------------------------------------------------------------ */

export default function GameScene({
  input,
  hud,
  active,
  gateArmed,
  onStand,
  onWeb,
  onAllWebs,
  onGate,
}: {
  input: GameInputRef;
  hud: HudRef;
  active: boolean;
  gateArmed: React.MutableRefObject<boolean>;
  onStand: (projectId: string) => void;
  onWeb: (index: number, total: number) => void;
  onAllWebs: (elapsed: number) => void;
  onGate: () => void;
}) {
  // Camera starts at the chase position for the start pose, so the first
  // frame doesn't jump.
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
        active={active}
        gateArmed={gateArmed}
        onStand={onStand}
        onWeb={onWeb}
        onAllWebs={onAllWebs}
        onGate={onGate}
      />
    </Canvas>
  );
}
