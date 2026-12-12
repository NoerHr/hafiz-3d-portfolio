"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import type { Project } from "@/content/projects";

const SECTIONS = [
  ["caseContext", "context"],
  ["caseProblem", "problem"],
  ["caseProcess", "process"],
  ["caseEvidence", "evidence"],
  ["caseResults", "results"],
] as const;

export default function CaseStudyModal({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const { t } = useLang();
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  /* Exit choreography: closing plays a 0.22s fade-out before the
     parent unmounts, so the modal never vanishes in one frame. */
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const close = () => {
    if (closing) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => onCloseRef.current(), 220);
  };

  useEffect(() => {
    restoreRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
      restoreRef.current?.focus();
    };
    // Mount-only: parents may pass a fresh onClose identity per render
    // (the game HUD polls), and re-running this effect would clear the
    // pending close timer before the modal ever unmounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      className={`modal-backdrop fixed inset-0 z-[70] flex items-end justify-center bg-pine-deep/72 p-0 sm:items-center sm:p-6 ${closing ? "modal-closing" : ""}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="modal-panel arch-panel max-h-[92svh] w-full max-w-3xl overflow-y-auto bg-canvas px-6 pb-8 pt-8 text-ink shadow-[0_24px_60px_rgb(16_47_42/0.3)] sm:px-9">
        <div className="modal-section flex items-start justify-between gap-6 border-b border-line pb-6">
          <div>
            <p className="eyebrow text-accent-strong">{t.worksCaseStudy}</p>
            <h3
              id="case-study-title"
              className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-5xl"
            >
              {project.title}
            </h3>
            <p className="mt-3 max-w-xl text-lg leading-relaxed text-muted">
              {project.tagline}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label={t.close}
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border border-line text-2xl leading-none transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
          >
            ×
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {project.stack.map((item, chipIndex) => (
            <span
              key={item}
              style={{ animationDelay: `${0.05 + chipIndex * 0.045}s` }}
              className="chip-in rounded-sm border border-line px-2 py-1 text-xs font-bold text-ink/75"
            >
              {item}
            </span>
          ))}
        </div>

        <div className="mt-4">
          {SECTIONS.map(([labelKey, field], index) => (
            <section
              key={field}
              style={{ animationDelay: `${0.08 + index * 0.06}s` }}
              className="modal-section grid gap-2 border-t border-line py-5 sm:grid-cols-[11rem_1fr] sm:gap-6"
            >
              <h4 className="eyebrow pt-1 text-accent-strong">
                {String(index + 1).padStart(2, "0")} / {t[labelKey]}
              </h4>
              <p className="leading-relaxed text-ink/82">
                {project.caseStudy[field]}
              </p>
            </section>
          ))}
        </div>

        <div
          style={{ animationDelay: "0.42s" }}
          className="modal-section mt-2 flex flex-wrap gap-3 border-t border-line pt-6"
        >
          <a
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            {project.linkLabel}
          </a>
          <button type="button" onClick={close} className="btn-secondary">
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
