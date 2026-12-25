"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLang } from "@/components/LangProvider";
import type { Project } from "@/content/projects";
import { projects } from "@/content/projects";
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
  const [activeIndex, setActiveIndex] = useState(3);
  const [dragging, setDragging] = useState(false);
  const [noWebgl, setNoWebgl] = useState(false);
  const [reduced, setReduced] = useState(false);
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
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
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

  const active = inView && tabVisible && !noWebgl && !reduced;
  /* Static fallback: reduced motion or no WebGL shows the same seven
     projects as a calm card index. Every card opens the same case
     study modal as the 3D gallery, so nothing is lost. */
  const fallback = noWebgl || reduced;

  if (fallback) {
    return (
      <div data-reveal="rise" className="mt-14">
        <p className="max-w-2xl leading-relaxed text-muted">
          {reduced ? t.worksGalleryStatic : t.worksNoWebgl}
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, index) => (
            <article
              key={project.id}
              className="flex min-h-44 flex-col rounded-2xl border border-line bg-canvas p-5"
            >
              <p className="eyebrow text-accent-strong">
                {String(index + 1).padStart(2, "0")} / {project.linkKind === "repo" ? "Repository" : "Live demo"}
              </p>
              <h4 className="mt-3 font-display text-2xl font-bold leading-tight tracking-[-0.02em]">
                {project.title}
              </h4>
              <p className="mt-2 flex-1 leading-relaxed text-muted">{project.tagline}</p>
              <button
                type="button"
                onClick={() => onSelect(project)}
                aria-label={`${t.worksOpen}: ${project.title}`}
                className="btn-secondary mt-4 min-h-11 self-start px-4"
              >
                {t.worksCaseStudy}
              </button>
            </article>
          ))}
        </div>
      </div>
    );
  }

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
    <div data-reveal="scale" className="mt-14">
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
        className="arch-media relative h-[27rem] touch-pan-y select-none overflow-hidden bg-pine-deep shadow-[0_20px_45px_rgb(16_35_29/0.18)] sm:h-[31rem]"
        style={{ cursor: dragging ? "grabbing" : hovered >= 0 ? "pointer" : "grab" }}
      >
        {seen ? (
          <Gallery3D
            shared={shared}
            apiRef={apiRef}
            onSelect={onSelect}
            onHover={setHovered}
            onActive={setActiveIndex}
            active={active}
          />
        ) : (
          <div className="h-full w-full" aria-hidden />
        )}

        {/* Hovered project name: the arc cards have no text of their
            own, so the label tells the visitor what the pointer is on
            before they click. It fades in and out with the hover. */}
        <div
          aria-hidden
          className={`gallery-label pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap rounded-md border border-paper/35 bg-pine-deep/88 px-4 py-2 text-sm font-bold text-paper ${
            hovered >= 0 ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
          }`}
        >
          {hovered >= 0 ? `${projects[hovered].title} · ${t.worksCaseStudy}` : ""}
        </div>

        {/* Active project readout: index, title and stack crossfade
            together when the centered card changes, so the gallery
            reads as one coordinated move. Segments double as jump
            controls and progress. */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 w-[min(26rem,72%)] -translate-x-1/2 text-center">
          <div key={activeIndex} className="gallery-active-in">
            <p className="eyebrow text-[#f0a37f]">
              {String(activeIndex + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
            </p>
            <p className="mt-1 truncate font-display text-xl font-bold text-paper sm:text-2xl">
              {projects[activeIndex].title}
            </p>
            <p className="mt-1 hidden truncate text-xs font-bold text-paper/70 sm:block">
              {projects[activeIndex].stack.slice(0, 3).join(" · ")}
            </p>
          </div>
          <div className="pointer-events-auto mt-3 flex items-center justify-center gap-1">
            {projects.map((project, index) => (
              <button
                key={project.id}
                type="button"
                aria-label={`${project.title}`}
                aria-current={index === activeIndex ? "true" : undefined}
                onClick={() => apiRef.current?.goTo(index)}
                className="flex min-h-11 min-w-11 shrink-0 items-center justify-center"
              >
                <span
                  aria-hidden
                  className={`gallery-seg block h-1 rounded-full ${
                    index === activeIndex
                      ? "w-9 bg-accent opacity-100"
                      : "w-4 bg-paper/45 opacity-70 hover:opacity-100"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="absolute bottom-4 left-4 flex gap-2">
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={t.worksGalleryPrev}
            className="flex min-h-12 min-w-12 items-center justify-center rounded-md border border-paper/35 bg-pine-deep/85 text-xl text-paper transition-all hover:bg-accent hover:text-on-accent active:scale-90"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={t.worksGalleryNext}
            className="flex min-h-12 min-w-12 items-center justify-center rounded-md border border-paper/35 bg-pine-deep/85 text-xl text-paper transition-all hover:bg-accent hover:text-on-accent active:scale-90"
          >
            →
          </button>
        </div>
        <p className="pointer-events-none absolute right-5 top-4 hidden max-w-[11rem] text-right text-sm font-bold text-paper/80 lg:block">
          {t.worksGalleryHint}
        </p>
      </div>
      <p className="mt-3 text-sm font-bold text-muted sm:hidden">
        {t.worksGalleryHint}
      </p>
    </div>
  );
}
