"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLang } from "@/components/LangProvider";
import type { Project } from "@/content/projects";
import type { GalleryApi, GalleryShared } from "@/components/gallery/Gallery3D";

// Lazy: three.js for the gallery loads only when this section exists,
// never on the server. Same pattern as the hero AvatarCanvas.
const Gallery3D = dynamic(() => import("@/components/gallery/Gallery3D"), {
  ssr: false,
  loading: () => <div className="h-full w-full" aria-hidden />,
});

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function GalleryCanvas({
  onSelect,
}: {
  onSelect: (p: Project) => void;
}) {
  const { t } = useLang();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false); // mounted once the section is near
  const [inView, setInView] = useState(false); // live visibility → frameloop
  const [tabVisible, setTabVisible] = useState(true);
  const [hovered, setHovered] = useState(-1);
  const [noWebgl] = useState(
    () => typeof window !== "undefined" && !webglAvailable(),
  );
  const shared = useRef<GalleryShared>({
    target: 0,
    velocity: 0,
    dragging: false,
    lastInteract: 0,
    hovered: -1,
  });
  const apiRef = useRef<GalleryApi | null>(null);
  const drag = useRef<{
    x: number;
    t: number;
    lastX: number;
    lastT: number;
  } | null>(null);

  // Mount when near the viewport; pause the loop when it leaves / tab hides.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const v = entries[0]?.isIntersecting ?? false;
        if (v) setSeen(true);
        setInView(v);
      },
      { rootMargin: "200px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const active = inView && tabVisible && !noWebgl;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const now = performance.now();
    drag.current = { x: e.clientX, t: now, lastX: e.clientX, lastT: now };
    shared.current.dragging = true;
    shared.current.velocity = 0;
    shared.current.lastInteract = now;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const now = performance.now();
    const dx = e.clientX - d.lastX;
    const dt = Math.max(1, now - d.lastT);
    shared.current.target += dx * 0.0042;
    shared.current.velocity = Math.max(
      -3,
      Math.min(3, (dx * 0.0042) / (dt / 1000)),
    );
    shared.current.lastInteract = now;
    d.lastX = e.clientX;
    d.lastT = now;
  };

  const endDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    shared.current.dragging = false;
    shared.current.lastInteract = performance.now();
  };

  const step = (dir: 1 | -1) => apiRef.current?.step(dir);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(1);
    }
  };

  return (
    <div data-reveal className="mt-10">
      <div
        ref={wrapRef}
        tabIndex={0}
        role="region"
        aria-label={t.worksGalleryLabel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        onKeyDown={onKeyDown}
        className="dark-scene relative h-[420px] touch-pan-y select-none overflow-hidden rounded-3xl border border-white/10 bg-navy-deep/60 sm:h-[480px]"
        style={{ cursor: shared.current.dragging ? "grabbing" : hovered >= 0 ? "pointer" : "grab" }}
      >
        {noWebgl ? (
          <p className="flex h-full items-center justify-center p-8 text-center text-base text-muted">
            {t.worksNoWebgl}
          </p>
        ) : seen ? (
          <Gallery3D
            shared={shared}
            apiRef={apiRef}
            onSelect={onSelect}
            onHover={setHovered}
            active={active}
          />
        ) : (
          <div className="h-full w-full" aria-hidden />
        )}

        {/* Prev / next — ≥44px targets, also the keyboard path */}
        <button
          type="button"
          onClick={() => step(1)}
          aria-label={t.worksGalleryPrev}
          className="absolute left-3 top-1/2 z-10 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-navy-deep/70 text-xl text-offwhite hover:bg-white/10"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label={t.worksGalleryNext}
          className="absolute right-3 top-1/2 z-10 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-navy-deep/70 text-xl text-offwhite hover:bg-white/10"
        >
          →
        </button>
      </div>
      <p className="mt-3 text-center text-sm text-muted">
        {t.worksGalleryHint}
      </p>
    </div>
  );
}
