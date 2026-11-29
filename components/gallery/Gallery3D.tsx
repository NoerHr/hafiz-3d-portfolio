"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Project } from "@/content/projects";
import { projects } from "@/content/projects";

/**
 * Phase 2 (part 1) — 3D curved gallery (SPEC.md §6).
 *
 * 7 project cards on a gentle cylinder arc facing the camera. Cards are
 * planes with a canvas-drawn texture (title / tagline / stack chips /
 * "Case study →") — no DOM overlays, no new dependencies, 21 draw calls
 * total (card + dark backing + amber glow per card), unlit
 * MeshBasicMaterial so no lights are needed.
 *
 * Motion: slow auto-drift when idle, pointer drag with inertia, arrow
 * buttons / keyboard stepping (via the shared API), hover tilt toward the
 * cursor + slight scale-up. Click (tap without drag) opens the existing
 * case-study modal in Works.tsx. Reduced motion disables drift/bob/tilt.
 *
 * The render loop pauses when the section leaves the viewport or the tab
 * is hidden (frameloop "never" — set by GalleryCanvas via `active`).
 */

export type GalleryShared = {
  /** offset target in radians — drag / buttons / drift write here */
  target: number;
  /** inertia velocity in rad/s, decays in useFrame */
  velocity: number;
  dragging: boolean;
  /** performance.now() of the last pointer interaction (drift waits 1.5s) */
  lastInteract: number;
  /** hovered card index, -1 = none */
  hovered: number;
};

export type GalleryApi = {
  /** step one card along the arc: dir -1 = next (right), +1 = prev (left) */
  step: (dir: 1 | -1) => void;
};

const SPACING = 0.3; // radians between neighbouring cards
const RADIUS = 6;
const CARD_W = 2.4;
const CARD_H = 3.0;
const DRIFT_SPEED = 0.035; // rad/s, slow ambient drift
const TEX_W = 640;
const TEX_H = 800;

const NAVY_CARD = "#12294a";
const NAVY_DEEP = "#0a1829";
const AMBER = "#f59e0b";
const OFFWHITE = "#f9f7f2";
const MUTED = "#9fb0c3";

function wrapAngle(a: number): number {
  const twoPi = Math.PI * 2;
  return ((((a + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
}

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

/** Draw one project card (640×800) — title, tagline, stack chips, footer. */
function makeCardTexture(project: Project, index: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d")!;

  // Card body (rounded, transparent corners — discarded via alphaTest)
  roundRect(ctx, 0, 0, TEX_W, TEX_H, 36);
  ctx.fillStyle = NAVY_CARD;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.stroke();

  // Amber top strip (clipped to the rounded body)
  ctx.save();
  roundRect(ctx, 0, 0, TEX_W, TEX_H, 36);
  ctx.clip();
  ctx.fillStyle = AMBER;
  ctx.fillRect(0, 0, TEX_W, 10);
  ctx.restore();

  // Index number, top right
  ctx.fillStyle = AMBER;
  ctx.font = "700 46px Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(String(index + 1).padStart(2, "0"), TEX_W - 40, 96);

  // REPO / LIVE pill, top left
  const pillLabel = project.linkKind === "repo" ? "REPO" : "LIVE";
  ctx.font = "700 24px Arial, sans-serif";
  const pillW = ctx.measureText(pillLabel).width + 36;
  roundRect(ctx, 40, 52, pillW, 44, 22);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.textAlign = "center";
  ctx.fillText(pillLabel, 40 + pillW / 2, 83);

  // Title (max 2 lines)
  ctx.fillStyle = OFFWHITE;
  ctx.font = "700 54px Arial, sans-serif";
  ctx.textAlign = "left";
  const titleLines = wrapText(ctx, project.title, TEX_W - 80).slice(0, 2);
  let y = 196;
  for (const line of titleLines) {
    ctx.fillText(line, 40, y);
    y += 64;
  }

  // Tagline (max 5 lines)
  ctx.fillStyle = MUTED;
  ctx.font = "30px Arial, sans-serif";
  const tagLines = wrapText(ctx, project.tagline, TEX_W - 80).slice(0, 5);
  y += 16;
  for (const line of tagLines) {
    ctx.fillText(line, 40, y);
    y += 44;
  }

  // Stack chips (max 4 + "+n")
  const chips = project.stack.slice(0, 4);
  const extra = project.stack.length - chips.length;
  if (extra > 0) chips.push(`+${extra}`);
  ctx.font = "24px Arial, sans-serif";
  let cx = 40;
  const chipY = 636;
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 32;
    if (cx + w > TEX_W - 40) break;
    roundRect(ctx, cx, chipY, w, 44, 22);
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fill();
    ctx.fillStyle = OFFWHITE;
    ctx.textAlign = "center";
    ctx.fillText(chip, cx + w / 2, chipY + 30);
    ctx.textAlign = "left";
    cx += w + 12;
  }

  // Footer
  ctx.fillStyle = AMBER;
  ctx.font = "700 30px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Case study →", 40, 748);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Shared white rounded-rect texture, tinted by material color (backing + glow). */
function makeRoundRectTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  roundRect(ctx, 0, 0, 128, 160, 12);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function CameraRig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const aspect = size.width / size.height;
  useEffect(() => {
    camera.position.set(0, 0.5, aspect < 0.75 ? 9.8 : 7.6);
    camera.lookAt(0, 0.1, -2);
    camera.updateProjectionMatrix();
  }, [camera, aspect]);
  return null;
}

function GalleryScene({
  shared,
  apiRef,
  onSelect,
  onHover,
  active,
}: {
  shared: React.MutableRefObject<GalleryShared>;
  apiRef: React.MutableRefObject<GalleryApi | null>;
  onSelect: (p: Project) => void;
  onHover: (index: number) => void;
  active: boolean;
}) {
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const glowRefs = useRef<(THREE.Mesh | null)[]>([]);
  const current = useRef(0); // lerped offset
  const reducedMotion = useRef(
    typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const textures = useMemo(
    () => projects.map((p, i) => makeCardTexture(p, i)),
    [],
  );
  const shapeTex = useMemo(() => makeRoundRectTexture(), []);

  useEffect(
    () => () => {
      textures.forEach((t) => t.dispose());
      shapeTex.dispose();
    },
    [textures, shapeTex],
  );

  // Step API for the arrow buttons / keyboard in GalleryCanvas.
  useEffect(() => {
    apiRef.current = {
      step: (dir) => {
        shared.current.target += dir * SPACING;
        shared.current.velocity = 0;
        shared.current.lastInteract = performance.now();
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, shared]);

  useFrame((state, dt) => {
    if (!active) return;
    const dtc = Math.min(dt, 0.05);
    const s = shared.current;

    // Inertia + auto-drift (drift only after 1.5s without interaction)
    if (!s.dragging) {
      s.target += s.velocity * dtc;
      s.velocity *= Math.exp(-2.2 * dtc);
      if (Math.abs(s.velocity) < 0.002) s.velocity = 0;
      if (
        !reducedMotion.current &&
        performance.now() - s.lastInteract > 1500
      ) {
        s.target += DRIFT_SPEED * dtc;
      }
    }

    const k = 1 - Math.exp(-9 * dtc);
    current.current += (s.target - current.current) * k;

    const t = state.clock.elapsedTime;
    const aspect = state.size.width / state.size.height;
    const baseScale = aspect < 0.75 ? 1.12 : 1;

    for (let i = 0; i < projects.length; i++) {
      const g = groupRefs.current[i];
      if (!g) continue;
      const a = wrapAngle(
        (i - (projects.length - 1) / 2) * SPACING + current.current,
      );
      const x = RADIUS * Math.sin(a);
      const z = -RADIUS * Math.cos(a);
      g.position.set(
        x,
        reducedMotion.current
          ? 0.1
          : 0.1 + Math.sin(t * 0.8 + i * 0.7) * 0.03,
        z,
      );
      const isHover = s.hovered === i;
      const targetRotY = -a + (isHover && !reducedMotion.current ? state.pointer.x * 0.15 : 0);
      const targetRotX =
        isHover && !reducedMotion.current ? -state.pointer.y * 0.1 : 0;
      const targetScale = baseScale * (isHover ? 1.06 : 1);
      const kk = 1 - Math.exp(-10 * dtc);
      g.rotation.y += (targetRotY - g.rotation.y) * kk;
      g.rotation.x += (targetRotX - g.rotation.x) * kk;
      const ns = g.scale.x + (targetScale - g.scale.x) * kk;
      g.scale.setScalar(ns);

      const glow = glowRefs.current[i];
      if (glow) {
        const m = glow.material as THREE.MeshBasicMaterial;
        const targetOp = isHover ? 0.45 : 0;
        m.opacity += (targetOp - m.opacity) * kk;
      }
    }
  });

  return (
    <>
      <CameraRig />
      {projects.map((p, i) => {
        const a0 = (i - (projects.length - 1) / 2) * SPACING;
        const downAt = { x: 0, y: 0, t: 0 };
        return (
          <group
            key={p.id}
            ref={(el) => {
              groupRefs.current[i] = el;
            }}
            position={[RADIUS * Math.sin(a0), 0.1, -RADIUS * Math.cos(a0)]}
            rotation={[0, -a0, 0]}
          >
            {/* Amber glow behind the card, fades in on hover */}
            <mesh
              ref={(el) => {
                glowRefs.current[i] = el;
              }}
              position={[0, 0, -0.06]}
            >
              <planeGeometry args={[CARD_W + 0.2, CARD_H + 0.2]} />
              <meshBasicMaterial
                map={shapeTex}
                color={AMBER}
                transparent
                opacity={0}
                alphaTest={0.05}
                depthWrite={false}
              />
            </mesh>
            {/* Dark backing for depth on the curved row */}
            <mesh position={[0, 0, -0.03]}>
              <planeGeometry args={[CARD_W + 0.12, CARD_H + 0.12]} />
              <meshBasicMaterial
                map={shapeTex}
                color={NAVY_DEEP}
                alphaTest={0.05}
              />
            </mesh>
            {/* The card itself — click = tap without drag */}
            <mesh
              onPointerDown={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                downAt.x = e.clientX;
                downAt.y = e.clientY;
                downAt.t = performance.now();
              }}
              onPointerUp={(e: ThreeEvent<PointerEvent>) => {
                const moved = Math.hypot(
                  e.clientX - downAt.x,
                  e.clientY - downAt.y,
                );
                if (moved < 8 && performance.now() - downAt.t < 600) {
                  onSelect(p);
                }
              }}
              onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                shared.current.hovered = i;
                onHover(i);
              }}
              onPointerOut={() => {
                if (shared.current.hovered === i) {
                  shared.current.hovered = -1;
                  onHover(-1);
                }
              }}
            >
              <planeGeometry args={[CARD_W, CARD_H]} />
              <meshBasicMaterial map={textures[i]} alphaTest={0.5} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

export default function Gallery3D({
  shared,
  apiRef,
  onSelect,
  onHover,
  active,
}: {
  shared: React.MutableRefObject<GalleryShared>;
  apiRef: React.MutableRefObject<GalleryApi | null>;
  onSelect: (p: Project) => void;
  onHover: (index: number) => void;
  active: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.5, 7.6], fov: 40 }}
      gl={{ antialias: true, alpha: true }}
      frameloop={active ? "always" : "never"}
      aria-hidden
    >
      <GalleryScene
        shared={shared}
        apiRef={apiRef}
        onSelect={onSelect}
        onHover={onHover}
        active={active}
      />
    </Canvas>
  );
}
