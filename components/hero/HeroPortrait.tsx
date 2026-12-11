"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useLang } from "@/components/LangProvider";
import type { PhotoMotionState } from "@/components/hero/PhotoShader";

const PhotoShader = dynamic(
  () => import("@/components/hero/PhotoShader"),
  { ssr: false },
);

type Motion = {
  tiltX: number;
  tiltY: number;
  shiftX: number;
  shiftY: number;
  dragX: number;
  velocityX: number;
  pulse: number;
};

const REST: Motion = {
  tiltX: 0,
  tiltY: 0,
  shiftX: 0,
  shiftY: 0,
  dragX: 0,
  velocityX: 0,
  pulse: 0,
};

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const HERO_LOOKS = [
  {
    src: "/hafiz-hero.webp",
    width: 800,
    height: 1000,
    focusY: 0.68,
    objectPosition: "50% 18%",
  },
  {
    src: "/hafiz-model-balcony.webp",
    width: 400,
    height: 400,
    focusY: 0.6,
    objectPosition: "50% 24%",
  },
] as const;

/**
 * Interactive half-body portrait. Pointer movement tilts and shifts
 * the photo with damping, horizontal drag moves the crop and springs back
 * on release, and click, tap, Enter, or Space changes the focus label.
 * Reduced motion disables the movement while keeping label and look changes.
 */
export default function HeroPortrait({
  onReact,
  look,
}: {
  onReact: () => void;
  look: number;
}) {
  const active = HERO_LOOKS[look];
  const { t } = useLang();
  const [shaderState, setShaderState] = useState<"off" | "loading" | "ready">(
    "off",
  );
  /* Crossfade between looks: the previous photo stays mounted and
     fades out over 0.7s while the new one fades in, instead of a hard
     swap. Cleared after the animation so only one image stays in DOM. */
  const [prevLook, setPrevLook] = useState<number | null>(null);
  const prevLookRef = useRef(look);
  useEffect(() => {
    if (prevLookRef.current !== look) {
      setPrevLook(prevLookRef.current);
      prevLookRef.current = look;
    }
  }, [look]);
  useEffect(() => {
    if (prevLook === null) return;
    const id = window.setTimeout(() => setPrevLook(null), 750);
    return () => window.clearTimeout(id);
  }, [prevLook]);
  const prevActive = prevLook !== null ? HERO_LOOKS[prevLook] : null;
  const shaderMotion = useRef<PhotoMotionState>({
    pointerX: 0.5,
    pointerY: 0.55,
    drag: 0,
    velocity: 0,
    pulse: 0,
    active: 0,
  });

  useEffect(() => {
    if (reducedMotion()) return;
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => setShaderState("loading"), {
          timeout: 1200,
        })
      : window.setTimeout(() => setShaderState("loading"), 350);
    return () => {
      if (window.cancelIdleCallback && typeof idle === "number") {
        window.cancelIdleCallback(idle);
      } else {
        window.clearTimeout(idle as number);
      }
    };
  }, []);
  const frameRef = useRef<HTMLSpanElement>(null);
  const current = useRef<Motion>({ ...REST });
  const target = useRef({ tiltX: 0, tiltY: 0, shiftX: 0, shiftY: 0 });
  const dragging = useRef(false);
  const raf = useRef<number | null>(null);
  const lastTime = useRef(0);
  const lastReactAt = useRef(0);
  const suppressClickUntil = useRef(0);
  const pointer = useRef<{
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    lastAt: number;
    moved: boolean;
  } | null>(null);

  const apply = () => {
    const m = current.current;
    shaderMotion.current.drag = m.dragX / 30;
    shaderMotion.current.velocity = m.velocityX;
    shaderMotion.current.pulse = m.pulse;
    const frame = frameRef.current;
    if (!frame) return;
    frame.style.transform =
      `perspective(1000px) rotateY(${m.tiltY.toFixed(3)}deg) ` +
      `rotateX(${m.tiltX.toFixed(3)}deg) ` +
      `translate3d(${(m.shiftX + m.dragX).toFixed(2)}px, ` +
      `${(m.shiftY + m.pulse * 6).toFixed(2)}px, 0) ` +
      `scale(${(1.045 + m.pulse * 0.016).toFixed(4)})`;
  };

  const tick = (now: number) => {
    const dt = Math.min((now - lastTime.current) / 1000 || 0.016, 0.05);
    lastTime.current = now;
    const m = current.current;
    const goal = target.current;
    const follow = 1 - Math.exp(-dt / 0.07);
    m.tiltX += (goal.tiltX - m.tiltX) * follow;
    m.tiltY += (goal.tiltY - m.tiltY) * follow;
    m.shiftX += (goal.shiftX - m.shiftX) * follow;
    m.shiftY += (goal.shiftY - m.shiftY) * follow;
    if (!dragging.current && (Math.abs(m.dragX) > 0.01 || Math.abs(m.velocityX) > 0.01)) {
      const acceleration = -90 * m.dragX - 14 * m.velocityX;
      m.velocityX += acceleration * dt;
      m.dragX += m.velocityX * dt;
      if (Math.abs(m.dragX) < 0.05 && Math.abs(m.velocityX) < 0.5) {
        m.dragX = 0;
        m.velocityX = 0;
      }
    }
    m.pulse *= Math.exp(-dt / 0.16);
    if (m.pulse < 0.01) m.pulse = 0;
    apply();
    const settled =
      Math.abs(goal.tiltX - m.tiltX) < 0.01 &&
      Math.abs(goal.tiltY - m.tiltY) < 0.01 &&
      Math.abs(goal.shiftX - m.shiftX) < 0.05 &&
      Math.abs(goal.shiftY - m.shiftY) < 0.05 &&
      m.dragX === 0 &&
      m.pulse === 0;
    if (settled && !dragging.current) {
      raf.current = null;
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };

  const ensureLoop = () => {
    if (raf.current !== null || reducedMotion()) return;
    lastTime.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    },
    [],
  );

  useEffect(() => {
    if (!reducedMotion()) setShaderState("loading");
  }, [look]);

  const react = () => {
    const now = performance.now();
    if (now - lastReactAt.current < 350) return;
    lastReactAt.current = now;
    if (!reducedMotion()) {
      current.current.pulse = 1;
      ensureLoop();
    }
    onReact();
  };

  const reset = () => {
    target.current = { tiltX: 0, tiltY: 0, shiftX: 0, shiftY: 0 };
    current.current.velocityX = 0;
    ensureLoop();
  };

  const updatePointer = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion() || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    shaderMotion.current.pointerX = (x + 1) / 2;
    shaderMotion.current.pointerY = 1 - (y + 1) / 2;
    shaderMotion.current.active = 1;
    target.current = {
      tiltY: Math.max(-1, Math.min(1, x)) * 8,
      tiltX: Math.max(-1, Math.min(1, -y)) * 5,
      shiftX: Math.max(-1, Math.min(1, x)) * 14,
      shiftY: Math.max(-1, Math.min(1, y)) * 8,
    };
    ensureLoop();
  };

  return (
    <>
    <button
      type="button"
      aria-label={`${t.heroPhotoLabel}. ${t.heroPhotoHint}`}
      className="relative block h-full w-full touch-pan-y select-none"
      data-photo-stage
      onPointerEnter={updatePointer}
      onPointerMove={(event) => {
        updatePointer(event);
        const active = pointer.current;
        if (!active || active.id !== event.pointerId) return;
        const dx = event.clientX - active.startX;
        const dy = event.clientY - active.startY;
        if (Math.hypot(dx, dy) > 7) active.moved = true;
        if (active.moved && Math.abs(dx) > Math.abs(dy) * 0.55 && !reducedMotion()) {
          const now = performance.now();
          const step = event.clientX - active.lastX;
          const elapsed = Math.max(now - active.lastAt, 1) / 1000;
          current.current.dragX = Math.max(-30, Math.min(30, dx * 0.35));
          current.current.velocityX = Math.max(
            -420,
            Math.min(420, (step * 0.35) / elapsed),
          );
          active.lastX = event.clientX;
          active.lastAt = now;
          apply();
        }
      }}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        pointer.current = {
          id: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          lastX: event.clientX,
          lastAt: performance.now(),
          moved: false,
        };
        dragging.current = true;
        current.current.velocityX = 0;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerUp={(event) => {
        const active = pointer.current;
        pointer.current = null;
        dragging.current = false;
        ensureLoop();
        if (active?.moved) suppressClickUntil.current = performance.now() + 500;
        if (active && active.id === event.pointerId && !active.moved) react();
      }}
      onPointerCancel={() => {
        pointer.current = null;
        dragging.current = false;
        ensureLoop();
      }}
      onPointerLeave={() => {
        shaderMotion.current.active = 0;
        if (!pointer.current) reset();
      }}
      onBlur={reset}
      onClick={() => {
        if (performance.now() < suppressClickUntil.current) return;
        react();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          if (reducedMotion()) return;
          current.current.dragX = event.key === "ArrowLeft" ? -24 : 24;
          current.current.velocityX = 0;
          dragging.current = false;
          apply();
          ensureLoop();
        } else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          react();
        } else if (event.key === "Escape") {
          current.current.dragX = 0;
          current.current.velocityX = 0;
          reset();
          apply();
        }
      }}
    >
      <span
        ref={frameRef}
        className="absolute inset-0 block will-change-transform"
        style={{ transform: "scale(1.045)" }}
      >
        {prevActive && (
          <Image
            src={prevActive.src}
            alt=""
            width={prevActive.width}
            height={prevActive.height}
            unoptimized
            draggable={false}
            aria-hidden
            style={{ objectPosition: prevActive.objectPosition }}
            className="look-fade pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        )}
        <Image
          key={active.src}
          src={active.src}
          alt=""
          width={active.width}
          height={active.height}
          priority={look === 0}
          fetchPriority={look === 0 ? "high" : "auto"}
          unoptimized
          draggable={false}
          style={{ objectPosition: active.objectPosition }}
          className={`look-enter modal-backdrop h-full w-full object-cover transition-opacity duration-500 ${
            shaderState === "ready" ? "opacity-0" : "opacity-100"
          }`}
        />
        {shaderState !== "off" && (
          <PhotoShader
            motion={shaderMotion}
            src={active.src}
            imageAspect={active.width / active.height}
            focusY={active.focusY}
            onReady={() => setShaderState("ready")}
            onFail={() => setShaderState("off")}
          />
        )}
      </span>
    </button>
    </>
  );
}
