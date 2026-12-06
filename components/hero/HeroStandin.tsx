"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLang } from "@/components/LangProvider";

/**
 * 2D fallback hero (SPEC.md §4.3): no WebGL / weak phone / GLB failed.
 * Same interaction as the 3D shader, on the photo:
 *   - hover: a soft disc (Codrops-lens style) reveals the OPPOSITE state
 *     at the cursor, lerped ~0.15s, fading out on leave;
 *   - tap: full crossfade 0.6s between face and mask;
 *   - drag (touch): moves the disc; keyboard: arrows move it, Esc resets.
 * Layers: face photo + painted mask photo (`/mask-standin.webp`, painted
 * from the same source so the two align pixel-perfect).
 */
export default function HeroStandin() {
  const { t } = useLang();
  const [heroMode, setHeroMode] = useState(false);
  const [discOn, setDiscOn] = useState(false);
  const [reduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const boxRef = useRef<HTMLSpanElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const cur = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const downAt = useRef<{ x: number; y: number; t: number } | null>(null);
  const dragged = useRef(false);
  const keyFadeTimer = useRef<number | null>(null);
  // True while the user is driving the disc (pointer or keyboard) — the
  // idle peek cue must not fight them.
  const busyRef = useRef(false);
  const peekTimer = useRef<number | null>(null);
  const [isTouch] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches,
  );

  const applyDisc = useCallback(() => {
    const el = discRef.current;
    const box = boxRef.current;
    if (!el || !box) return;
    const r = box.clientWidth * 0.15;
    const { x, y } = cur.current;
    const g = `radial-gradient(circle ${r}px at ${x}px ${y}px, black 55%, transparent 100%)`;
    el.style.maskImage = g;
    el.style.webkitMaskImage = g;
  }, []);

  const loop = useCallback(() => {
    rafRef.current = null;
    const dx = target.current.x - cur.current.x;
    const dy = target.current.y - cur.current.y;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
      cur.current.x = target.current.x;
      cur.current.y = target.current.y;
      applyDisc();
      return;
    }
    // ~0.15s lerp at 60fps
    cur.current.x += dx * 0.32;
    cur.current.y += dy * 0.32;
    applyDisc();
    rafRef.current = requestAnimationFrame(loop);
  }, [applyDisc]);

  const kickLoop = useCallback(() => {
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(loop);
  }, [loop]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (keyFadeTimer.current) window.clearTimeout(keyFadeTimer.current);
      if (peekTimer.current) window.clearTimeout(peekTimer.current);
    },
    [],
  );

  // Idle peek cue (research §4): every ~6s the mask peeks at the face
  // for 400ms so the interaction is discovered without the hint.
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      if (heroMode || busyRef.current) return;
      const box = boxRef.current;
      if (!box) return;
      const at = {
        x: box.clientWidth * 0.5,
        y: box.clientHeight * 0.3,
      };
      target.current = at;
      cur.current = { ...at };
      setDiscOn(true);
      kickLoop();
      if (peekTimer.current) window.clearTimeout(peekTimer.current);
      peekTimer.current = window.setTimeout(() => {
        if (!busyRef.current) setDiscOn(false);
      }, 400);
    }, 6000);
    return () => {
      window.clearInterval(id);
      if (peekTimer.current) window.clearTimeout(peekTimer.current);
    };
  }, [reduced, heroMode, kickLoop]);

  const toggle = useCallback(() => setHeroMode((v) => !v), []);

  const setDiscFromEvent = (e: React.PointerEvent) => {
    const box = boxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    target.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    if (cur.current.x === 0 && cur.current.y === 0) {
      cur.current = { ...target.current };
    }
    busyRef.current = true;
    setDiscOn(true);
    kickLoop();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    downAt.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    dragged.current = false;
    setDiscFromEvent(e);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (downAt.current) {
      if (
        Math.hypot(e.clientX - downAt.current.x, e.clientY - downAt.current.y) >
        8
      ) {
        dragged.current = true;
      }
    }
    setDiscFromEvent(e);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    // Tap vs drag is decided here; the actual toggle happens in onClick
    // (single path for mouse, touch and keyboard Enter/Space).
    const d = downAt.current;
    downAt.current = null;
    if (!d || dragged.current) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) {
      dragged.current = true;
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const box = boxRef.current;
    if (!box) return;
    const step = box.clientWidth * 0.06;
    let moved = false;
    if (e.key === "ArrowLeft") {
      target.current.x = Math.max(0, target.current.x - step);
      moved = true;
    } else if (e.key === "ArrowRight") {
      target.current.x = Math.min(box.clientWidth, target.current.x + step);
      moved = true;
    } else if (e.key === "ArrowUp") {
      target.current.y = Math.max(0, target.current.y - step);
      moved = true;
    } else if (e.key === "ArrowDown") {
      target.current.y = Math.min(box.clientHeight, target.current.y + step);
      moved = true;
    } else if (e.key === "Escape") {
      setHeroMode(false);
      setDiscOn(false);
      busyRef.current = false;
      return;
    }
    if (moved) {
      e.preventDefault();
      if (cur.current.x === 0 && cur.current.y === 0) {
        cur.current = { ...target.current };
      }
      busyRef.current = true;
      setDiscOn(true);
      kickLoop();
      if (keyFadeTimer.current) window.clearTimeout(keyFadeTimer.current);
      keyFadeTimer.current = window.setTimeout(() => {
        setDiscOn(false);
        busyRef.current = false;
      }, 1200);
    }
  };

  const fade = reduced ? "duration-0" : "duration-500";

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={() => {
          if (!dragged.current) toggle();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          busyRef.current = false;
          setDiscOn(false);
        }}
        onKeyDown={onKeyDown}
        aria-pressed={heroMode}
        aria-label={t.heroMaskHint}
        className="group relative block min-h-11 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-spider"
      >
        <span
          ref={boxRef}
          className="floaty relative block aspect-[974/1024] h-[52vh] max-h-[560px] w-auto touch-pan-y lg:h-[68vh]"
        >
          {/* Crossfading layers: face <-> mask (tap = full transform) */}
          <Image
            src="/face-standin.webp"
            alt={t.heroStandinAlt}
            width={974}
            height={1024}
            priority
            className={`absolute inset-0 h-full w-full object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,0.45)] transition-opacity ${fade} ${
              heroMode ? "opacity-0" : "opacity-100"
            }`}
          />
          <Image
            src="/mask-standin.webp"
            alt=""
            aria-hidden
            width={974}
            height={1024}
            className={`pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,0.45)] transition-opacity ${fade} ${
              heroMode ? "opacity-100" : "opacity-0"
            }`}
          />
          {/* Hover disc: opposite state revealed locally at the cursor */}
          <span
            ref={discRef}
            aria-hidden
            className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
              discOn ? "opacity-100" : "opacity-0"
            }`}
          >
            <Image
              src={heroMode ? "/face-standin.webp" : "/mask-standin.webp"}
              alt=""
              width={974}
              height={1024}
              className="h-full w-full object-contain"
            />
          </span>
        </span>
      </button>
      {/* Interaction label (research §4): mono 12px + pulsing red dot. */}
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
