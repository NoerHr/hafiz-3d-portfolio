"use client";

import { useEffect, useRef } from "react";
import { useLang } from "@/components/LangProvider";
import type { Project } from "@/content/projects";

/**
 * Shared case-study modal — used by the Works grid/gallery (Phase 2) and
 * by the Playground game stands (Phase 3, SPEC.md §7.2). Same content,
 * same 5-part structure (Context / Problem & Objective / Process &
 * Reasoning / Evidence & Outcomes / Results & Learning, CDPD Week 6).
 */
export default function CaseStudyModal({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const { t } = useLang();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const sections: { label: string; body: string }[] = [
    { label: t.caseContext, body: project.caseStudy.context },
    { label: t.caseProblem, body: project.caseStudy.problem },
    { label: t.caseProcess, body: project.caseStudy.process },
    { label: t.caseEvidence, body: project.caseStudy.evidence },
    { label: t.caseResults, body: project.caseStudy.results },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${t.worksCaseStudy}: ${project.title}`}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-navy-card p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl text-offwhite">
              {project.title}
            </h3>
            <p className="mt-1 text-sm text-muted">{project.tagline}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-white/20 text-lg text-offwhite hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {project.stack.map((s) => (
            <span
              key={s}
              className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-offwhite/85"
            >
              {s}
            </span>
          ))}
        </div>

        <a
          href={project.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-12 items-center rounded-full bg-amber px-5 text-base font-bold text-on-accent"
        >
          {project.linkLabel} ↗
        </a>

        <div className="mt-6 space-y-5">
          {sections.map((s) => (
            <div key={s.label}>
              <h4 className="text-sm font-bold tracking-widest text-amber-text">
                {s.label}
              </h4>
              <p className="mt-1 text-base leading-relaxed text-offwhite/85">
                {s.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
