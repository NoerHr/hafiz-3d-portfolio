"use client";

import { useEffect, useRef } from "react";

/**
 * Subtle 3D tilt for the featured case panel. The panel leans toward the
 * pointer with a soft sheen tracking the cursor, then settles flat. Touch
 * and reduced motion disable it; inner controls stay fully clickable.
 */
export default function Tilt({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const state = useRef({ rx: 0, ry: 0, trx: 0, try_: 0, raf: 0 });

  useEffect(
    () => () => {
      cancelAnimationFrame(state.current.raf);
    },
    [],
  );

  const loop = () => {
    const s = state.current;
    s.rx += (s.trx - s.rx) * 0.12;
    s.ry += (s.try_ - s.ry) * 0.12;
    if (ref.current) {
      ref.current.style.transform =
        `perspective(1400px) rotateX(${s.rx.toFixed(3)}deg) ` +
        `rotateY(${s.ry.toFixed(3)}deg)`;
    }
    if (Math.abs(s.trx - s.rx) > 0.01 || Math.abs(s.try_ - s.ry) > 0.01) {
      s.raf = requestAnimationFrame(loop);
    } else {
      s.raf = 0;
    }
  };
  const ensure = () => {
    if (!state.current.raf) state.current.raf = requestAnimationFrame(loop);
  };

  return (
    <div
      ref={ref}
      className="relative will-change-transform"
      data-tilt
      onPointerMove={(event) => {
        if (
          event.pointerType === "touch" ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        state.current.try_ = (x - 0.5) * 4.6;
        state.current.trx = (0.5 - y) * 3.6;
        if (sheenRef.current) {
          sheenRef.current.style.background =
            `radial-gradient(640px circle at ${x * 100}% ${y * 100}%, ` +
            `rgba(243,239,228,0.14), transparent 65%)`;
          sheenRef.current.style.opacity = "1";
        }
        ensure();
      }}
      onPointerLeave={() => {
        state.current.trx = 0;
        state.current.try_ = 0;
        if (sheenRef.current) sheenRef.current.style.opacity = "0";
        ensure();
      }}
    >
      {children}
      <div
        ref={sheenRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}
