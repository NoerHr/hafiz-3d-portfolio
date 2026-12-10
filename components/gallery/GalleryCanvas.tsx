"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLang } from "@/components/LangProvider";
import type { Project } from "@/content/projects";
import type { GalleryApi, GalleryShared } from "@/components/gallery/Gallery3D";

const Gallery3D = dynamic(() => import("@/components/gallery/Gallery3D"), {
  ssr: false,
  loading: () => <div className="h-full w-full" aria-hidden />,
});

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function GalleryCanvas({
  onSelect,
}: {
  onSelect: (project: Project) => void;
}) {
  const { t } = useLang();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [hovered, setHovered] = useState(-1);
  const [dragging, setDragging] = useState(false);
  const [noWebgl, setNoWebgl] = useState(false);
  const shared = useRef<GalleryShared>({
    target: 0,
    velocity: 0,
    dragging: false,
    lastInteract: 0,
    hovered: -1,
  });
  const apiRef = useRef<GalleryApi | null>(null);
  const drag = useRef<{ x: number; lastX: number; lastT: number } | null>(null);

  useEffect(() => {
    setNoWebgl(!webglAvailable());
  }, []);

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        if (visible) setSeen(true);
        setInView(visible);
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const active = inView && tabVisible && !noWebgl;

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const now = performance.now();
    drag.current = { x: event.clientX, lastX: event.clientX, lastT: now };
    shared.current.dragging = true;
    shared.current.velocity = 0;
    shared.current.lastInteract = now;
    setDragging(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;
    const now = performance.now();
    const dx = event.clientX - current.lastX;
    const dt = Math.max(1, now - current.lastT);
    shared.current.target += dx * 0.0042;
    shared.current.velocity = Math.max(
      -3,
      Math.min(3, (dx * 0.0042) / (dt / 1000)),
    );
    shared.current.lastInteract = now;
    current.lastX = event.clientX;
    current.lastT = now;
  };

  const endDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    shared.current.dragging = false;
    shared.current.lastInteract = performance.now();
    setDragging(false);
  };

  const step = (direction: 1 | -1) => apiRef.current?.step(direction);

  return (
    <div data-reveal="rise" className="mt-14">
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
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            step(-1);
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            step(1);
          }
        }}
        className="arch-media relative h-[27rem] touch-pan-y select-none overflow-hidden bg-pine-deep shadow-[0_30px_70px_rgb(16_35_29/0.22)] sm:h-[31rem]"
        style={{ cursor: dragging ? "grabbing" : hovered >= 0 ? "pointer" : "grab" }}
      >
        {noWebgl ? (
          <p className="flex h-full items-center justify-center p-8 text-center text-base font-bold text-paper">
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

        <div className="absolute bottom-4 left-4 flex gap-2">
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={t.worksGalleryPrev}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-paper/35 bg-pine-deep/85 text-xl text-paper transition-colors hover:bg-accent hover:text-on-accent"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={t.worksGalleryNext}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-paper/35 bg-pine-deep/85 text-xl text-paper transition-colors hover:bg-accent hover:text-on-accent"
          >
            →
          </button>
        </div>
        <p className="pointer-events-none absolute bottom-5 right-5 hidden max-w-xs text-right text-sm font-bold text-paper/80 sm:block">
          {t.worksGalleryHint}
        </p>
      </div>
      <p className="mt-3 text-sm font-bold text-muted sm:hidden">
        {t.worksGalleryHint}
      </p>
    </div>
  );
}
