"use client";

import { useEffect, useRef } from "react";

/**
 * Magnetic wrapper for primary calls to action. The child leans toward the
 * pointer with spring damping and settles back on leave. Touch and reduced
 * motion keep the control completely still.
 */
export default function Magnetic({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const state = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: 0 });

  useEffect(
    () => () => {
      cancelAnimationFrame(state.current.raf);
    },
    [],
  );

  const loop = () => {
    const s = state.current;
    s.x += (s.tx - s.x) * 0.16;
    s.y += (s.ty - s.y) * 0.16;
    if (ref.current) {
      ref.current.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0)`;
    }
    if (Math.abs(s.tx - s.x) > 0.05 || Math.abs(s.ty - s.y) > 0.05) {
      s.raf = requestAnimationFrame(loop);
    } else {
      s.raf = 0;
    }
  };
  const ensure = () => {
    if (!state.current.raf) state.current.raf = requestAnimationFrame(loop);
  };
  const still = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <span
      ref={ref}
      className="inline-block will-change-transform"
      data-magnetic
      onPointerMove={(event) => {
        if (still() || event.pointerType === "touch") return;
        const rect = event.currentTarget.getBoundingClientRect();
        state.current.tx =
          ((event.clientX - rect.left) / rect.width - 0.5) * 10;
        state.current.ty =
          ((event.clientY - rect.top) / rect.height - 0.5) * 7;
        ensure();
      }}
      onPointerLeave={() => {
        state.current.tx = 0;
        state.current.ty = 0;
        ensure();
      }}
    >
      {children}
    </span>
  );
}
