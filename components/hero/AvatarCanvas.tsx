"use client";

import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { useLang } from "@/components/LangProvider";

/**
 * Hero mask shader (SPEC.md §4.2).
 *
 * The Avaturn GLB stores the face in the `avaturn_body` mesh, whose base
 * color atlas also holds the torso/limbs. The spider-hero mask is a second
 * texture (`/mask-face.jpg`) painted in the EXACT same 1024x1024 atlas
 * layout (same UVs), so outside the face island the two textures are
 * pixel-identical and the mix is invisible there.
 *
 * One head mesh, two textures, one shader patch (`onBeforeCompile` on the
 * body's MeshStandardMaterial — PBR lighting keeps working):
 *   mix = mix(uGlobalMix, 1 - uGlobalMix, disc)
 *   disc = smooth circle around the raycast hit point (radius ~20% of the
 *   0.20-wide face), faded by uDisc.
 * Hover always reveals the OPPOSITE of the current state (peek); tap
 * animates uGlobalMix 0<->1 (GSAP 0.6s) + a web-particle burst.
 *
 * Avaturn exports every material with metallicFactor 1 (glTF default when
 * the factor is omitted) — that would render skin almost black in three.js
 * with no env map. We fix metalness/roughness per material after load and
 * add a local RoomEnvironment (no network) for soft IBL.
 */

const FACE_CENTER = new THREE.Vector3(0, 1.72, 0.09); // bind space
const HEAD_BOX = { x: 0.13, yMin: 1.55, yMax: 1.86, zMin: -0.15 };
const DISC_RADIUS = 0.042; // ~20% of the 0.202-wide face
// Half-body framing (7 Des 2026, hafiz: full-body "kurang bagus").
// Portrait lens (fov 25) aimed at the head: the face lands ~30% of the
// stage height, shoulders + upper chest fill the frame, legs/feet are
// cropped out. The avatar group origin sits far below the frame, so
// pointer-follow rotates a pivot AT head height instead of the group
// (else the head would swing out of frame). Head centre in world space:
// bind 1.72 * 1.35 - 1.05.
const HEAD_WORLD_Y = 1.27;
const CAMERA_Y = 1.2;
const CAMERA_Z = 2.05;
const CAMERA_FOV = 25;
const TAP_MAX_MOVE = 8; // px
const TAP_MAX_MS = 600;
const BURST_COUNT = 56;

type BurstState = { t: number; center: THREE.Vector3 };
type DiscState = {
  targetHit: THREE.Vector3;
  curHit: THREE.Vector3;
  targetDisc: number;
  curDisc: number;
};
type MaskUniforms = {
  uMaskMap: { value: THREE.Texture | null };
  uHitPoint: { value: THREE.Vector3 };
  uRadius: { value: number };
  uDisc: { value: number };
  uGlobalMix: { value: number };
};

function softDotTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeBurstDirections(n: number): Float32Array {
  const dirs = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(
      Math.random() * 2 - 1,
      Math.random() * 1.4 - 0.2,
      Math.random() * 2 - 1,
    ).normalize();
    dirs[i * 3] = v.x;
    dirs[i * 3 + 1] = v.y;
    dirs[i * 3 + 2] = v.z;
  }
  return dirs;
}

/** Web-particle burst on tap-transform. Lives at Canvas root (world space). */
function WebBurst({ burstRef }: { burstRef: { current: BurstState } }) {
  const pointsRef = useRef<THREE.Points>(null);
  const matRef = useRef<THREE.PointsMaterial>(null);
  const dirs = useMemo(() => makeBurstDirections(BURST_COUNT), []);
  const positions = useMemo(() => new Float32Array(BURST_COUNT * 3), []);
  const dot = useMemo(() => softDotTexture(), []);

  useFrame((_, delta) => {
    const b = burstRef.current;
    const pts = pointsRef.current;
    const mat = matRef.current;
    if (!pts || !mat) return;
    if (b.t < 1) b.t = Math.min(1, b.t + delta / 0.7);
    const spread = 0.06 + b.t * 0.55;
    for (let i = 0; i < BURST_COUNT; i++) {
      positions[i * 3] = b.center.x + dirs[i * 3] * spread;
      positions[i * 3 + 1] =
        b.center.y + dirs[i * 3 + 1] * spread + b.t * b.t * 0.18;
      positions[i * 3 + 2] = b.center.z + dirs[i * 3 + 2] * spread;
    }
    pts.geometry.attributes.position.needsUpdate = true;
    mat.opacity = b.t >= 1 ? 0 : (1 - b.t) * 0.95;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        size={0.055}
        map={dot}
        color="#e5484d"
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

function AvatarEnv() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.environment = null;
      tex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

/** Portrait camera: aim at the head and hold the lookAt (R3F does not
    re-apply it on resize). */
function CameraRig() {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.lookAt(0, CAMERA_Y, 0);
  }, [camera]);
  return null;
}

function patchBodyMaterial(mat: THREE.MeshStandardMaterial, u: MaskUniforms) {
  const m = mat as THREE.MeshStandardMaterial & {
    userData: { maskPatched?: boolean };
  };
  if (m.userData.maskPatched) return;
  m.userData.maskPatched = true;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uMaskMap = u.uMaskMap;
    shader.uniforms.uHitPoint = u.uHitPoint;
    shader.uniforms.uRadius = u.uRadius;
    shader.uniforms.uDisc = u.uDisc;
    shader.uniforms.uGlobalMix = u.uGlobalMix;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vObjPos;",
      )
      .replace(
        "#include <skinning_vertex>",
        "#include <skinning_vertex>\nvObjPos = transformed;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vObjPos;
uniform sampler2D uMaskMap;
uniform vec3 uHitPoint;
uniform float uRadius;
uniform float uDisc;
uniform float uGlobalMix;`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
{
  float dHit = distance(vObjPos, uHitPoint);
  float disc = (1.0 - smoothstep(uRadius * 0.55, uRadius, dHit)) * uDisc;
  float mixAmt = mix(uGlobalMix, 1.0 - uGlobalMix, disc);
  vec4 maskTexel = texture2D(uMaskMap, vMapUv);
  diffuseColor.rgb = mix(diffuseColor.rgb, maskTexel.rgb, mixAmt);
  float ring = smoothstep(uRadius * 0.80, uRadius * 0.95, dHit)
    * (1.0 - smoothstep(uRadius * 0.95, uRadius * 1.08, dHit)) * uDisc;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.898, 0.282, 0.302), ring * 0.55);
}`,
      );
  };
  m.customProgramCacheKey = () => "hafiz-mask-v1";
  m.needsUpdate = true;
}

function AvatarModel({
  uniforms,
  mixState,
  discState,
  burstRef,
  onToggle,
}: {
  uniforms: MaskUniforms;
  mixState: { current: { value: number } };
  discState: { current: DiscState };
  burstRef: { current: BurstState };
  onToggle: () => void;
}) {
  const { scene, animations } = useGLTF("/avatar.glb");
  const groupRef = useRef<THREE.Group>(null);
  const pivotRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.SkinnedMesh | null>(null);
  const headBoneRef = useRef<THREE.Object3D | null>(null);
  const reduced = useRef(
    typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  // The GLB ships a full-body idle ("IdleV4.2(maya_head)", 53 channels:
  // head, hips, spine, arms, hands, legs). Without it the avatar stands
  // in its T-pose bind pose — play it looped. (Reduced motion: stopped.)
  const { actions, names } = useAnimations(animations, groupRef);
  useEffect(() => {
    const clip = names[0] ? actions[names[0]] : undefined;
    if (!clip) return;
    if (reduced.current) {
      clip.stop();
      return;
    }
    clip.reset().fadeIn(0.5).play();
    return () => {
      clip.fadeOut(0.5);
    };
  }, [actions, names]);
  const downAt = useRef<{ x: number; y: number; t: number } | null>(null);
  const dragging = useRef(false);
  const tmpV = useRef(new THREE.Vector3());
  const hovering = useRef(false);
  const rimRef = useRef<THREE.PointLight>(null);
  // Idle peek cue (research §4): every ~6s the mask peeks for 400ms so
  // the interaction is discovered without the hint. Times are render-
  // clock seconds; skipped on reduced motion and in hero mode.
  const peek = useRef({ next: 6, until: 0, active: false });

  // Patch materials once the GLB is in (idempotent via userData flag).
  useLayoutEffect(() => {
    scene.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) {
        const mesh = o as THREE.SkinnedMesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        // Avaturn quirk: metallicFactor defaults to 1 in the file.
        mat.metalness = 0;
        if (mesh.name === "avaturn_body") {
          mat.roughness = 0.65;
          bodyRef.current = mesh;
          patchBodyMaterial(mat, uniforms);
        } else if (mesh.name === "avaturn_look_0") {
          mat.roughness = 0.9;
        } else if (mesh.name.startsWith("avaturn_hair")) {
          mat.roughness = 0.85;
        } else if (mesh.name === "avaturn_shoes_0") {
          mat.roughness = 0.6;
        } else if (mesh.name === "avaturn_glasses_1") {
          mat.roughness = 0.1;
        } else if (mesh.name === "avaturn_glasses_0") {
          mat.roughness = 0.35;
        }
      }
    });
    headBoneRef.current = scene.getObjectByName("Head") ?? null;
  }, [scene, uniforms]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    const p = pivotRef.current;
    if (!g || !p) return;
    // Idle motion comes from the GLB's own idle clip (breathing, arms
    // down, head sway). Pointer-follow (max ±15°) rotates the PIVOT at
    // head height — rotating the group itself would swing the head out
    // of the tight half-body frame (its origin is far below it).
    // Reduced motion: fully static.
    if (reduced.current) {
      p.rotation.y = 0;
      p.rotation.x = 0;
    } else {
      const k = Math.min(1, delta * 4);
      p.rotation.y += (state.pointer.x * 0.26 - p.rotation.y) * k;
      p.rotation.x += (-state.pointer.y * 0.18 - p.rotation.x) * k;
    }
    // Hover: avatar scales 1.03x + red rim-light intensifies; idle peek
    // cue every ~6s (400ms) when nobody is hovering and we're in face mode.
    const t = state.clock.elapsedTime;
    const pk = peek.current;
    if (!reduced.current && !mixState.current.value) {
      if (t > pk.next && !hovering.current && !pk.active) {
        pk.active = true;
        pk.until = t + 0.4;
        pk.next = t + 6;
        discState.current.targetHit.copy(FACE_CENTER);
        discState.current.targetDisc = 1;
      }
      if (pk.active && t > pk.until) {
        pk.active = false;
        if (!hovering.current) discState.current.targetDisc = 0;
      }
    }
    // Hover zoom scales the PIVOT (at head height) so the face grows
    // around itself instead of drifting up out of the tight frame
    // (scaling the inner group would lift the head ~7% of the frame).
    const targetScale = hovering.current ? 1.03 : 1;
    const sk = 1 - Math.exp(-delta / 0.2);
    const s = p.scale.x + (targetScale - p.scale.x) * sk;
    p.scale.setScalar(s);
    if (rimRef.current) {
      const targetI = hovering.current ? 2.2 : 0.25;
      rimRef.current.intensity += (targetI - rimRef.current.intensity) * sk;
    }
    // Hover disc: lerp the hit point (~0.15s) and fade the disc.
    const d = discState.current;
    const lk = 1 - Math.exp(-delta / 0.15);
    d.curHit.lerp(d.targetHit, lk);
    const dk = 1 - Math.exp(-delta / 0.22);
    d.curDisc += (d.targetDisc - d.curDisc) * dk;
    uniforms.uHitPoint.value.copy(d.curHit);
    uniforms.uDisc.value = d.curDisc;
    uniforms.uGlobalMix.value = mixState.current.value;
  });

  const inHeadBox = (p: THREE.Vector3) =>
    Math.abs(p.x) < HEAD_BOX.x &&
    p.y > HEAD_BOX.yMin &&
    p.y < HEAD_BOX.yMax &&
    p.z > HEAD_BOX.zMin;

  const moveDisc = (e: ThreeEvent<PointerEvent>) => {
    const body = bodyRef.current;
    if (!body) return;
    e.stopPropagation();
    const p = body.worldToLocal(e.point.clone());
    if (inHeadBox(p)) {
      discState.current.targetHit.copy(p);
      discState.current.targetDisc = 1;
      hovering.current = true;
    } else {
      discState.current.targetDisc = 0;
      hovering.current = false;
    }
  };

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    downAt.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    dragging.current = false;
    moveDisc(e);
  };

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (downAt.current) {
      if (
        Math.hypot(e.clientX - downAt.current.x, e.clientY - downAt.current.y) >
        TAP_MAX_MOVE
      ) {
        dragging.current = true;
      }
    }
    // Drag = move the spot (mobile equivalent of hover).
    moveDisc(e);
  };

  const onPointerUp = (e: ThreeEvent<PointerEvent>) => {
    const d = downAt.current;
    downAt.current = null;
    if (!d || dragging.current) return;
    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (moved <= TAP_MAX_MOVE && performance.now() - d.t <= TAP_MAX_MS) {
      if (headBoneRef.current) {
        headBoneRef.current.getWorldPosition(tmpV.current);
        burstRef.current.center.copy(tmpV.current);
      }
      burstRef.current.t = 0;
      onToggle();
    }
  };

  const onPointerOut = () => {
    discState.current.targetDisc = 0;
    hovering.current = false;
  };

  return (
    <>
      {/* Pivot at head height so pointer-follow turns the head in place
          (half-body framing: the group origin is far below the frame).
          Inner group offset keeps the avatar at the same world height
          as before (1.27 + (-1.05 - 1.27) = -1.05). */}
      <group ref={pivotRef} position={[0, HEAD_WORLD_Y, 0]}>
        <group ref={groupRef} position={[0, -1.05 - HEAD_WORLD_Y, 0]} scale={1.35}>
          <primitive
            object={scene}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerOut={onPointerOut}
          />
        </group>
      </group>
      <pointLight
        ref={rimRef}
        position={[1.8, 1.6, 1.5]}
        color="#e5484d"
        intensity={0.25}
        distance={7}
      />
      <WebBurst burstRef={burstRef} />
    </>
  );
}

class GlbErrorBoundary extends Component<
  { onError: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

export default function AvatarCanvas({
  onMissing,
}: {
  onMissing: () => void;
}) {
  const { t } = useLang();
  const [status, setStatus] = useState<"checking" | "glb" | "missing">(
    "checking",
  );
  const [heroMode, setHeroMode] = useState(false);
  const [isTouch] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches,
  );
  const [webglOK] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      const c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      return false;
    }
  });

  const maskTex = useMemo(() => {
    if (typeof window === "undefined") return null;
    const tex = new THREE.TextureLoader().load("/mask-face.jpg");
    tex.flipY = false; // match the glTF map convention (GLTFLoader: flipY=false)
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const uniforms: MaskUniforms = useMemo(
    () => ({
      uMaskMap: { value: maskTex },
      uHitPoint: { value: FACE_CENTER.clone() },
      uRadius: { value: DISC_RADIUS },
      uDisc: { value: 0 },
      uGlobalMix: { value: 0 },
    }),
    [maskTex],
  );
  const mixState = useRef({ value: 0 });
  const discState = useRef<DiscState>({
    targetHit: FACE_CENTER.clone(),
    curHit: FACE_CENTER.clone(),
    targetDisc: 0,
    curDisc: 0,
  });
  const burstRef = useRef<BurstState>({
    t: 1,
    center: new THREE.Vector3(0, 0.62, 0.1),
  });
  const reduced = useRef(
    typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const keyFadeTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!webglOK) {
      setStatus("missing");
      onMissing();
    }
  }, [webglOK, onMissing]);

  useEffect(() => {
    if (!webglOK) return;
    let alive = true;
    fetch("/avatar.glb", { method: "HEAD" })
      .then((r) => {
        if (alive) setStatus(r.ok ? "glb" : "missing");
      })
      .catch(() => {
        if (alive) setStatus("missing");
      });
    return () => {
      alive = false;
    };
  }, [webglOK]);

  useEffect(() => {
    if (status === "missing") onMissing();
  }, [status, onMissing]);

  const toggle = () => {
    const next = heroMode ? 0 : 1;
    setHeroMode(!heroMode);
    gsap.killTweensOf(mixState.current);
    if (reduced.current) {
      mixState.current.value = next;
    } else {
      gsap.to(mixState.current, {
        value: next,
        duration: 0.6,
        ease: "power2.inOut",
      });
      burstRef.current.t = 0;
    }
  };

  const reset = () => {
    setHeroMode(false);
    gsap.killTweensOf(mixState.current);
    mixState.current.value = 0;
    discState.current.targetDisc = 0;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = 0.02;
    const d = discState.current;
    const p = d.targetHit;
    let moved = false;
    if (e.key === "ArrowLeft") {
      p.x = Math.max(-0.09, p.x - step);
      moved = true;
    } else if (e.key === "ArrowRight") {
      p.x = Math.min(0.09, p.x + step);
      moved = true;
    } else if (e.key === "ArrowUp") {
      p.y = Math.min(1.84, p.y + step);
      moved = true;
    } else if (e.key === "ArrowDown") {
      p.y = Math.max(1.6, p.y - step);
      moved = true;
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle();
    } else if (e.key === "Escape") {
      reset();
    }
    if (moved) {
      e.preventDefault();
      d.targetDisc = 1;
      // Keyboard has no hover-out: fade the disc after 1.2s.
      if (keyFadeTimer.current) window.clearTimeout(keyFadeTimer.current);
      keyFadeTimer.current = window.setTimeout(() => {
        discState.current.targetDisc = 0;
      }, 1200);
    }
  };

  if (status !== "glb" || !webglOK) return null;

  return (
    <div className="flex w-full flex-col items-center">
      <div
        role="button"
        tabIndex={0}
        aria-label={t.heroMaskHint}
        aria-pressed={heroMode}
        onKeyDown={onKeyDown}
        className="relative h-[40vh] w-full touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-spider lg:h-[68vh]"
      >
        {/* Accent disc behind the avatar — flips to solid red on transform
            (research §4). Half-body portrait: no floor/baseline line —
            the bust is cropped at the chest, deliberately. */}
        <div
          aria-hidden
          className="absolute inset-0 flex items-center justify-center"
        >
          <div
            className={`aspect-square h-[82%] rounded-full transition-all duration-500 ${
              heroMode
                ? "bg-brand-red/20 ring-2 ring-brand-red/60"
                : "bg-white/[0.03] ring-1 ring-white/10"
            }`}
          />
        </div>
        <div className="absolute inset-0">
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, CAMERA_Y, CAMERA_Z], fov: CAMERA_FOV }}
            gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
            aria-hidden
          >
          <ambientLight intensity={0.7} />
          <directionalLight position={[3, 4, 5]} intensity={1.2} />
          <AvatarEnv />
          <CameraRig />
          <Suspense fallback={null}>
            <GlbErrorBoundary onError={onMissing}>
              <AvatarModel
                uniforms={uniforms}
                mixState={mixState}
                discState={discState}
                burstRef={burstRef}
                onToggle={toggle}
              />
            </GlbErrorBoundary>
          </Suspense>
        </Canvas>
        </div>
      </div>
      {/* Interaction label at the avatar (research §4): mono 12px +
          pulsing red dot; copy follows the mode and the pointer type.
          The old "HAFIZ" badge is gone — the availability pill in the
          hero copy says what the badge used to repeat. */}
      <p className="mt-3 flex max-w-xs items-center justify-center gap-2 text-center font-mono text-xs text-muted">
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inline-flex h-full w-full rounded-full bg-spider opacity-75 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-spider" />
        </span>
        {isTouch
          ? t.heroMaskLabelTouch
          : heroMode
            ? t.heroMaskLabelHero
            : t.heroMaskLabel}
      </p>
    </div>
  );
}
