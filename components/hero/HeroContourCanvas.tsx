"use client";

import { useEffect, useRef } from "react";

/**
 * Cursor-reactive contour field behind the hero. The lines read as an
 * operations map rather than a generic particle background: they drift on a
 * seeded current and bend away from the pointer. Canvas 2D, capped DPR,
 * paused off-screen and when the tab is hidden, static under reduced motion.
 */
export default function HeroContourCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    let width = 0;
    let height = 0;
    let visible = true;
    let raf = 0;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduced) draw(0);
    });
    resizeObserver.observe(parent);

    const intersection = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
      },
      { rootMargin: "80px" },
    );
    intersection.observe(parent);

    const onPointerMove = (event: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      pointer.tx = event.clientX - rect.left;
      pointer.ty = event.clientY - rect.top;
    };
    const onPointerLeave = () => {
      pointer.tx = -9999;
      pointer.ty = -9999;
    };
    parent.addEventListener("pointermove", onPointerMove);
    parent.addEventListener("pointerleave", onPointerLeave);

    const draw = (time: number) => {
      const dark = document.documentElement.dataset.theme === "dark";
      ctx.clearRect(0, 0, width, height);
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      const spacing = width < 640 ? 42 : 34;
      const rows = Math.ceil(height / spacing) + 2;
      for (let row = 0; row < rows; row++) {
        const baseY = row * spacing - spacing / 2;
        const accent = row % 5 === 2;
        ctx.beginPath();
        for (let x = -20; x <= width + 20; x += 20) {
          const current =
            Math.sin(x * 0.006 + row * 0.55 + time * 0.00035) * 9 +
            Math.sin(x * 0.017 - row * 0.3 + time * 0.00022) * 4;
          const dx = x - pointer.x;
          const dy = baseY + current - pointer.y;
          const distSq = dx * dx + dy * dy;
          const bend = Math.exp(-distSq / 26000) * 26 * Math.sign(dy || 1);
          const y = baseY + current + bend;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = accent
          ? dark
            ? "rgba(240,163,127,0.20)"
            : "rgba(183,71,31,0.16)"
          : dark
            ? "rgba(190,205,190,0.10)"
            : "rgba(23,69,61,0.10)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    if (reduced) {
      draw(0);
    } else {
      let lastDraw = 0;
      const tick = (time: number) => {
        raf = requestAnimationFrame(tick);
        if (!visible || document.hidden) return;
        if (time - lastDraw < 33) return;
        lastDraw = time;
        draw(time);
      };
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      parent.removeEventListener("pointermove", onPointerMove);
      parent.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-hero-contour
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
