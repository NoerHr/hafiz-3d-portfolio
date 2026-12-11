"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export type PhotoMotionState = {
  pointerX: number;
  pointerY: number;
  drag: number;
  velocity: number;
  pulse: number;
  active: number;
};

const VERTEX = /* glsl */ `
  uniform vec2 uPointer;
  uniform float uStrength;
  uniform float uDrag;
  uniform float uPulse;
  uniform float uTime;
  varying vec2 vUv;
  varying float vLift;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float dist = distance(uv, uPointer);
    float falloff = exp(-dist * dist * 7.0);
    float wave = sin(uv.y * 14.0 - uTime * 2.2 + uv.x * 5.0) * 0.5 + 0.5;
    float lift = falloff * uStrength * (0.55 + wave * 0.45);
    lift += uPulse * exp(-dist * dist * 3.0) * 0.7;
    pos.z += lift * 0.22;
    vec2 away = normalize(uv - uPointer + vec2(0.0001));
    pos.xy += away * falloff * uStrength * 0.026;
    pos.x += uDrag * 0.012 * sin(uv.y * 3.14159);
    vLift = lift;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uPointer;
  uniform float uStrength;
  uniform float uVelocity;
  uniform float uPulse;
  uniform float uAspect;
  uniform float uImageAspect;
  uniform float uFocusY;
  varying vec2 vUv;
  varying float vLift;

  vec2 coverUv(vec2 uv) {
    vec2 scale = vec2(1.0);
    if (uAspect > uImageAspect) {
      scale.y = uImageAspect / uAspect;
    } else {
      scale.x = uAspect / uImageAspect;
    }
    vec2 centered = (uv - 0.5) * scale + 0.5;
    centered.y = (uv.y - 0.5) * scale.y + uFocusY;
    return centered;
  }

  void main() {
    vec2 uv = coverUv(vUv);
    float dist = distance(vUv, uPointer);
    float falloff = exp(-dist * dist * 6.0);
    vec2 dir = normalize(vUv - uPointer + vec2(0.0001));
    uv -= dir * falloff * uStrength * 0.036;
    uv.y += uPulse * falloff * 0.012;
    float split = clamp(abs(uVelocity) * 0.00006, 0.0, 0.006) + vLift * 0.003;
    vec4 color;
    color.r = texture2D(uMap, uv + vec2(split, 0.0)).r;
    color.g = texture2D(uMap, uv).g;
    color.b = texture2D(uMap, uv - vec2(split, 0.0)).b;
    color.a = texture2D(uMap, uv).a;
    color.rgb *= 1.0 + vLift * 0.05;
    gl_FragColor = color;
  }
`;

/**
 * Three.js shader layer over the real hero photo. The photograph itself is
 * the texture: pointer proximity lifts and lenses the surface, drag adds a
 * slight chromatic split, and a tap sends one pulse through the plane. The
 * plain photo stays underneath as the no-WebGL and loading fallback.
 */
export default function PhotoShader({
  motion,
  src,
  imageAspect,
  focusY,
  onReady,
  onFail,
}: {
  motion: React.RefObject<PhotoMotionState>;
  src: string;
  imageAspect: number;
  focusY: number;
  onReady: () => void;
  onFail: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      onFail();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 2;
    const uniforms = {
      uMap: { value: null as THREE.Texture | null },
      uPointer: { value: new THREE.Vector2(0.5, 0.55) },
      uStrength: { value: 0 },
      uDrag: { value: 0 },
      uVelocity: { value: 0 },
      uPulse: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uImageAspect: { value: imageAspect },
      uFocusY: { value: focusY },
    };
    const segments = window.innerWidth < 768 ? 48 : 72;
    const geometry = new THREE.PlaneGeometry(2.08, 2.08, segments, segments);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let disposed = false;
    let ready = false;
    new THREE.TextureLoader().load(
      src,
      (texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        uniforms.uMap.value = texture;
        ready = true;
        onReady();
      },
      undefined,
      () => {
        if (!disposed) onFail();
      },
    );

    const resize = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      renderer.setSize(rect.width, rect.height, false);
      uniforms.uAspect.value = rect.width / rect.height;
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    let visible = true;
    const intersection = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
      },
      { rootMargin: "120px" },
    );
    intersection.observe(host);

    const current = { x: 0.5, y: 0.55, strength: 0, drag: 0, velocity: 0, pulse: 0 };
    let raf = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden || !ready) return;
      const state = motion.current;
      const dt = Math.min(clock.getDelta(), 0.05);
      const follow = 1 - Math.exp(-dt / 0.06);
      current.x += (state.pointerX - current.x) * follow;
      current.y += (state.pointerY - current.y) * follow;
      current.strength += (state.active - current.strength) * follow;
      current.drag += (state.drag - current.drag) * follow;
      current.velocity += (state.velocity - current.velocity) * follow;
      current.pulse += (state.pulse - current.pulse) * (1 - Math.exp(-dt / 0.08));
      uniforms.uPointer.value.set(current.x, current.y);
      uniforms.uStrength.value = current.strength;
      uniforms.uDrag.value = current.drag;
      uniforms.uVelocity.value = current.velocity;
      uniforms.uPulse.value = current.pulse;
      uniforms.uTime.value += dt;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      geometry.dispose();
      material.dispose();
      uniforms.uMap.value?.dispose();
      renderer.dispose();
      host.removeChild(renderer.domElement);
    };
    // motion is a stable ref owned by the parent portrait control. A new
    // look reloads the texture so the shader always matches the photo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, imageAspect, focusY]);

  return (
    <div
      ref={hostRef}
      aria-hidden
      data-photo-shader
      className="pointer-events-none absolute inset-0"
    />
  );
}
