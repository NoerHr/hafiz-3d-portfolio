"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type * as THREE from "three";

/**
 * Phase 1: loads /avatar.glb when it exists in public/.
 * The GLB is NOT in the repo yet (Ready Player Me is blocked on this VM's
 * egress — see SPEC.md §4.1). Until it lands, this component reports
 * "missing" and the Hero falls back to the 2D photo stand-in.
 * Dropping avatar.glb into public/ later just works — no code change.
 */
function AvatarModel() {
  const { scene } = useGLTF("/avatar.glb");
  const ref = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.position.y = -1.1 + Math.sin(t * 1.2) * 0.04;
    // Head follows the pointer, lerped, max ±15° (~0.26 rad)
    const targetY = state.pointer.x * 0.26;
    const targetX = -state.pointer.y * 0.18;
    const k = Math.min(1, delta * 4);
    g.rotation.y += (targetY - g.rotation.y) * k;
    g.rotation.x += (targetX - g.rotation.x) * k;
  });

  return <primitive ref={ref} object={scene} position={[0, -1.1, 0]} />;
}

export default function AvatarCanvas({
  onMissing,
}: {
  onMissing: () => void;
}) {
  const [status, setStatus] = useState<"checking" | "glb" | "missing">(
    "checking",
  );

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (status === "missing") onMissing();
  }, [status, onMissing]);

  if (status !== "glb") return null;

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.2, 4.2], fov: 40 }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      <Suspense fallback={null}>
        <AvatarModel />
      </Suspense>
    </Canvas>
  );
}
