"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Project } from "@/content/projects";
import { projects } from "@/content/projects";

export type GalleryShared = {
  target: number;
  velocity: number;
  dragging: boolean;
  lastInteract: number;
  hovered: number;
};

export type GalleryApi = {
  step: (dir: 1 | -1) => void;
  goTo: (index: number) => void;
};

const SPACING = 0.44;
const RADIUS = 5.2;
const CARD_W = 2.15;
const CARD_H = 2.7;
const TEX_W = 640;
const TEX_H = 800;

const PAPER = "#f3efe4";
const PINE = "#17453d";
const INK = "#17201d";
const MUTED = "#5c6862";
const ACCENT = "#c85024";
const SAGE = "#dfe4d5";

function wrapAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  return ((((angle + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function makeCardTexture(project: Project, index: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  ctx.strokeStyle = "rgba(23,32,29,0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, TEX_W - 2, TEX_H - 2);

  ctx.fillStyle = PINE;
  ctx.fillRect(0, 0, TEX_W, 112);
  ctx.fillStyle = PAPER;
  ctx.font = "800 24px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(project.linkKind === "repo" ? "REPOSITORY" : "LIVE DEMO", 40, 68);
  ctx.fillStyle = "#f0a37f";
  ctx.font = "700 52px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText(String(index + 1).padStart(2, "0"), TEX_W - 40, 76);

  ctx.fillStyle = INK;
  ctx.font = "600 58px Georgia, serif";
  ctx.textAlign = "left";
  const titleLines = wrapText(ctx, project.title, TEX_W - 80).slice(0, 3);
  let y = 205;
  for (const line of titleLines) {
    ctx.fillText(line, 40, y);
    y += 66;
  }

  ctx.fillStyle = ACCENT;
  ctx.fillRect(40, y + 8, 72, 5);
  ctx.fillStyle = MUTED;
  ctx.font = "30px Arial, sans-serif";
  const tagLines = wrapText(ctx, project.tagline, TEX_W - 80).slice(0, 5);
  y += 66;
  for (const line of tagLines) {
    ctx.fillText(line, 40, y);
    y += 43;
  }

  ctx.font = "700 23px Arial, sans-serif";
  let chipX = 40;
  const chipY = 642;
  for (const chip of project.stack.slice(0, 4)) {
    const width = ctx.measureText(chip).width + 30;
    if (chipX + width > TEX_W - 40) break;
    ctx.strokeStyle = "rgba(23,32,29,0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(chipX, chipY, width, 44);
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.fillText(chip, chipX + width / 2, chipY + 30);
    ctx.textAlign = "left";
    chipX += width + 10;
  }

  ctx.fillStyle = PINE;
  ctx.font = "800 29px Arial, sans-serif";
  ctx.fillText("Read case study", 40, 748);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function CameraRig() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const aspect = size.width / size.height;
  useEffect(() => {
    camera.position.set(0, 0.5, aspect < 0.75 ? 8.8 : 6.5);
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
  onActive,
  active,
}: {
  shared: React.MutableRefObject<GalleryShared>;
  apiRef: React.MutableRefObject<GalleryApi | null>;
  onSelect: (project: Project) => void;
  onHover: (index: number) => void;
  onActive: (index: number) => void;
  active: boolean;
}) {
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const matRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const activeRef = useRef(-1);
  const current = useRef(0);
  const reducedMotion = useRef(
    typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const textures = useMemo(
    () => projects.map((project, index) => makeCardTexture(project, index)),
    [],
  );

  useEffect(
    () => () => {
      textures.forEach((texture) => texture.dispose());
    },
    [textures],
  );

  useEffect(() => {
    apiRef.current = {
      step: (dir) => {
        shared.current.target += dir * SPACING;
        shared.current.velocity = 0;
        shared.current.lastInteract = performance.now();
      },
      goTo: (index) => {
        /* Nearest equivalent angle, so jumping wraps the short way. */
        const base = -(index - (projects.length - 1) / 2) * SPACING;
        const turn = Math.PI * 2;
        const k = Math.round((shared.current.target - base) / turn);
        shared.current.target = base + k * turn;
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
    const value = shared.current;

    if (!value.dragging) {
      value.target += value.velocity * dtc;
      value.velocity *= Math.exp(-2.4 * dtc);
      if (Math.abs(value.velocity) < 0.002) value.velocity = 0;
      /* Snap: once inertia fades, settle onto the nearest card so a
         project always ends centered, never stranded between two. */
      if (Math.abs(value.velocity) < 0.45) {
        const snapped = Math.round(value.target / SPACING) * SPACING;
        value.target += (snapped - value.target) * (1 - Math.exp(-7 * dtc));
      }
    }

    const follow = 1 - Math.exp(-9 * dtc);
    current.current += (value.target - current.current) * follow;
    const aspect = state.size.width / state.size.height;
    const baseScale = aspect < 0.75 ? 1.12 : 1;

    for (let i = 0; i < projects.length; i += 1) {
      const group = groupRefs.current[i];
      if (!group) continue;
      const angle = wrapAngle(
        (i - (projects.length - 1) / 2) * SPACING + current.current,
      );
      const centered = Math.abs(angle) < SPACING / 2;
      const lift = centered ? 0.16 : 0;
      group.position.y += (0.1 + lift - group.position.y) * (1 - Math.exp(-8 * dtc));
      group.position.x = RADIUS * Math.sin(angle);
      group.position.z = -RADIUS * Math.cos(angle);
      const hovered = value.hovered === i;
      const mat = matRefs.current[i];
      if (mat) {
        const dim = 1 - Math.min(0.42, Math.abs(angle) * 0.34);
        mat.opacity += ((hovered ? 1 : dim) - mat.opacity) * (1 - Math.exp(-8 * dtc));
      }
      const targetRotY =
        -angle + (hovered && !reducedMotion.current ? state.pointer.x * 0.12 : 0);
      const targetRotX =
        hovered && !reducedMotion.current ? -state.pointer.y * 0.08 : 0;
      const targetScale = baseScale * (hovered ? 1.06 : centered ? 1.035 : 0.985);
      const ease = 1 - Math.exp(-10 * dtc);
      group.rotation.y += (targetRotY - group.rotation.y) * ease;
      group.rotation.x += (targetRotX - group.rotation.x) * ease;
      const nextScale = group.scale.x + (targetScale - group.scale.x) * ease;
      group.scale.setScalar(nextScale);
    }
    const mid = (projects.length - 1) / 2;
    const idx = ((Math.round(mid - current.current / SPACING) % projects.length) + projects.length) % projects.length;
    if (idx !== activeRef.current) {
      activeRef.current = idx;
      onActive(idx);
    }
  });

  return (
    <>
      <CameraRig />
      {projects.map((project, index) => {
        const initialAngle = (index - (projects.length - 1) / 2) * SPACING;
        const downAt = { x: 0, y: 0, t: 0 };
        return (
          <group
            key={project.id}
            ref={(element) => {
              groupRefs.current[index] = element;
            }}
            position={[
              RADIUS * Math.sin(initialAngle),
              0.1,
              -RADIUS * Math.cos(initialAngle),
            ]}
            rotation={[0, -initialAngle, 0]}
          >
            <mesh position={[0.07, -0.07, -0.045]}>
              <planeGeometry args={[CARD_W, CARD_H]} />
              <meshBasicMaterial color={SAGE} />
            </mesh>
            <mesh
              onPointerDown={(event: ThreeEvent<PointerEvent>) => {
                event.stopPropagation();
                downAt.x = event.clientX;
                downAt.y = event.clientY;
                downAt.t = performance.now();
              }}
              onPointerUp={(event: ThreeEvent<PointerEvent>) => {
                const moved = Math.hypot(
                  event.clientX - downAt.x,
                  event.clientY - downAt.y,
                );
                if (moved < 8 && performance.now() - downAt.t < 600) {
                  onSelect(project);
                }
              }}
              onPointerOver={(event: ThreeEvent<PointerEvent>) => {
                event.stopPropagation();
                shared.current.hovered = index;
                onHover(index);
              }}
              onPointerOut={() => {
                if (shared.current.hovered === index) {
                  shared.current.hovered = -1;
                  onHover(-1);
                }
              }}
            >
              <planeGeometry args={[CARD_W, CARD_H]} />
              <meshBasicMaterial
                ref={(el) => { matRefs.current[index] = el; }}
                map={textures[index]}
                transparent
              />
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
  onActive,
  active,
}: {
  shared: React.MutableRefObject<GalleryShared>;
  apiRef: React.MutableRefObject<GalleryApi | null>;
  onSelect: (project: Project) => void;
  onHover: (index: number) => void;
  onActive: (index: number) => void;
  active: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.5, 6.5], fov: 42 }}
      gl={{ antialias: true, alpha: true }}
      frameloop={active ? "always" : "never"}
      aria-hidden
    >
      <GalleryScene
        shared={shared}
        apiRef={apiRef}
        onSelect={onSelect}
        onHover={onHover}
        onActive={onActive}
        active={active}
      />
    </Canvas>
  );
}
