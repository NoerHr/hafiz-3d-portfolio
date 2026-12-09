"use client";

import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { useLang } from "@/components/LangProvider";

const HEAD_WORLD_Y = 1.27;
const CAMERA_Y = 1.2;
const CAMERA_Z = 2.05;
const CAMERA_FOV = 25;

type Interaction = {
  pointerYaw: number;
  pointerPitch: number;
  dragYaw: number;
  dragVelocity: number;
  dragging: boolean;
  hovering: boolean;
  reactionToken: number;
};

function AvatarEnv() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = texture;
    scene.environmentIntensity = 0.42;
    return () => {
      scene.environment = null;
      texture.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function CameraRig() {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.lookAt(0, CAMERA_Y, 0);
  }, [camera]);
  return null;
}

function AvatarModel({ interaction }: { interaction: React.MutableRefObject<Interaction> }) {
  const { scene, animations } = useGLTF("/avatar.glb");
  const groupRef = useRef<THREE.Group>(null);
  const pivotRef = useRef<THREE.Group>(null);
  const reduced = useRef(
    typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const { actions, names } = useAnimations(animations, groupRef);
  const seenReaction = useRef(0);
  const reactionStartedAt = useRef(-10);

  useEffect(() => {
    const clip = names[0] ? actions[names[0]] : undefined;
    if (!clip) return;
    if (reduced.current) {
      clip.stop();
      return;
    }
    clip.reset().fadeIn(0.45).play();
    return () => {
      clip.fadeOut(0.3);
    };
  }, [actions, names]);

  useLayoutEffect(() => {
    scene.traverse((object) => {
      if (!(object as THREE.SkinnedMesh).isSkinnedMesh) return;
      const mesh = object as THREE.SkinnedMesh;
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.metalness = 0;
      if (mesh.name === "avaturn_body") material.roughness = 0.68;
      else if (mesh.name === "avaturn_look_0") material.roughness = 0.92;
      else if (mesh.name.startsWith("avaturn_hair")) material.roughness = 0.86;
      else if (mesh.name === "avaturn_glasses_1") material.roughness = 0.12;
      else if (mesh.name === "avaturn_glasses_0") material.roughness = 0.38;
      else material.roughness = 0.78;
    });
  }, [scene]);

  useFrame((state, delta) => {
    const pivot = pivotRef.current;
    if (!pivot) return;
    const dt = Math.min(delta, 0.05);
    const value = interaction.current;

    if (!value.dragging && Math.abs(value.dragYaw) > 0.0005) {
      const stiffness = 42;
      const damping = 9.5;
      const acceleration = -stiffness * value.dragYaw - damping * value.dragVelocity;
      value.dragVelocity += acceleration * dt;
      value.dragYaw += value.dragVelocity * dt;
      if (Math.abs(value.dragYaw) < 0.001 && Math.abs(value.dragVelocity) < 0.01) {
        value.dragYaw = 0;
        value.dragVelocity = 0;
      }
    }

    const elapsed = state.clock.elapsedTime;
    if (value.reactionToken !== seenReaction.current) {
      seenReaction.current = value.reactionToken;
      reactionStartedAt.current = elapsed;
    }
    const reactionAge = elapsed - reactionStartedAt.current;
    const nod =
      !reduced.current && reactionAge >= 0 && reactionAge < 0.72
        ? Math.sin((reactionAge / 0.72) * Math.PI) * 0.14
        : 0;
    const targetYaw = reduced.current
      ? value.dragYaw
      : value.pointerYaw + value.dragYaw;
    const targetPitch = reduced.current ? nod : value.pointerPitch + nod;
    const follow = 1 - Math.exp(-dt / 0.11);
    pivot.rotation.y += (targetYaw - pivot.rotation.y) * follow;
    pivot.rotation.x += (targetPitch - pivot.rotation.x) * follow;

    const targetScale = value.hovering && !reduced.current ? 1.012 : 1;
    const scaleFollow = 1 - Math.exp(-dt / 0.22);
    const nextScale = pivot.scale.x + (targetScale - pivot.scale.x) * scaleFollow;
    pivot.scale.setScalar(nextScale);
  });

  return (
    <group ref={pivotRef} position={[0, HEAD_WORLD_Y, 0]}>
      <group ref={groupRef} position={[0, -1.05 - HEAD_WORLD_Y, 0]} scale={1.35}>
        <primitive object={scene} />
      </group>
    </group>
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
  onReact,
}: {
  onMissing: () => void;
  onReact: () => void;
}) {
  const { t } = useLang();
  const [status, setStatus] = useState<"checking" | "glb" | "missing">("checking");
  const [inView, setInView] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const [webglOK] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      const canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      return false;
    }
  });
  const interaction = useRef<Interaction>({
    pointerYaw: 0,
    pointerPitch: 0,
    dragYaw: 0,
    dragVelocity: 0,
    dragging: false,
    hovering: false,
    reactionToken: 0,
  });
  const pointer = useRef<{
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    startedAt: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (!webglOK) {
      setStatus("missing");
      onMissing();
      return;
    }
    let alive = true;
    fetch("/avatar.glb", { method: "HEAD" })
      .then((response) => {
        if (alive) setStatus(response.ok ? "glb" : "missing");
      })
      .catch(() => {
        if (alive) setStatus("missing");
      });
    return () => {
      alive = false;
    };
  }, [webglOK, onMissing]);

  useEffect(() => {
    if (status === "missing") onMissing();
  }, [status, onMissing]);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { rootMargin: "160px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [status]);

  const react = () => {
    interaction.current.reactionToken += 1;
    onReact();
  };

  const updatePointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    interaction.current.pointerYaw = THREE.MathUtils.clamp(x, -1, 1) * 0.24;
    interaction.current.pointerPitch = THREE.MathUtils.clamp(y, -1, 1) * 0.11;
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointer.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      startedAt: performance.now(),
      moved: false,
    };
    interaction.current.dragging = true;
    interaction.current.dragVelocity = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
    updatePointer(event);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    updatePointer(event);
    const current = pointer.current;
    if (!current || current.id !== event.pointerId) return;
    const totalX = event.clientX - current.startX;
    const totalY = event.clientY - current.startY;
    if (Math.hypot(totalX, totalY) > 7) current.moved = true;
    if (current.moved && Math.abs(totalX) > Math.abs(totalY) * 0.55) {
      const dx = event.clientX - current.lastX;
      interaction.current.dragYaw = THREE.MathUtils.clamp(
        interaction.current.dragYaw + dx * 0.006,
        -0.62,
        0.62,
      );
      interaction.current.dragVelocity = dx * 0.11;
    }
    current.lastX = event.clientX;
  };

  const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const current = pointer.current;
    if (!current || current.id !== event.pointerId) return;
    pointer.current = null;
    interaction.current.dragging = false;
    if (!current.moved && performance.now() - current.startedAt < 650) react();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      interaction.current.dragYaw = THREE.MathUtils.clamp(
        interaction.current.dragYaw + direction * 0.22,
        -0.62,
        0.62,
      );
      interaction.current.dragVelocity = 0;
      interaction.current.dragging = true;
      window.setTimeout(() => {
        interaction.current.dragging = false;
      }, 180);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      react();
    } else if (event.key === "Escape") {
      interaction.current.pointerYaw = 0;
      interaction.current.pointerPitch = 0;
      interaction.current.dragYaw = 0;
      interaction.current.dragVelocity = 0;
      interaction.current.dragging = false;
    }
  };

  if (status !== "glb" || !webglOK) return null;

  return (
    <div
      ref={stageRef}
      role="button"
      tabIndex={0}
      aria-label={`${t.heroAvatarLabel}. ${t.heroAvatarHint}`}
      onPointerEnter={(event) => {
        interaction.current.hovering = true;
        updatePointer(event);
      }}
      onPointerLeave={() => {
        interaction.current.hovering = false;
        interaction.current.pointerYaw = 0;
        interaction.current.pointerPitch = 0;
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onKeyDown={onKeyDown}
      className="relative h-[25rem] w-full touch-pan-y select-none lg:h-[38rem]"
      data-avatar-stage
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, CAMERA_Y, CAMERA_Z], fov: CAMERA_FOV }}
        gl={{ antialias: true, alpha: true }}
        frameloop={inView ? "always" : "never"}
        aria-hidden
      >
        <ambientLight intensity={0.72} />
        <directionalLight position={[3, 4, 5]} intensity={1.25} />
        <directionalLight position={[-3, 2, 2]} intensity={0.35} color="#f0c9a8" />
        <AvatarEnv />
        <CameraRig />
        <Suspense fallback={null}>
          <GlbErrorBoundary onError={onMissing}>
            <AvatarModel interaction={interaction} />
          </GlbErrorBoundary>
        </Suspense>
      </Canvas>
    </div>
  );
}
