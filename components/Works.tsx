"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { projects, type Project } from "@/content/projects";
import GalleryCanvas from "@/components/gallery/GalleryCanvas";

function CaseStudyModal({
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
          className="mt-5 inline-flex min-h-12 items-center rounded-full bg-amber px-5 text-base font-bold text-navy-deep"
        >
          {project.linkLabel} ↗
        </a>

        <div className="mt-6 space-y-5">
          {sections.map((s) => (
            <div key={s.label}>
              <h4 className="text-sm font-bold tracking-widest text-amber">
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

export default function Works() {
  const { t } = useLang();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = projects.find((p) => p.id === openId) ?? null;

  return (
    <section id="works" className="bg-navy px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2
          data-reveal
          className="font-display text-3xl text-offwhite sm:text-4xl"
        >
          <span className="text-brand-red">/</span> {t.worksHeading}
        </h2>
        <p data-reveal className="mt-4 max-w-3xl text-base text-offwhite/85">
          {t.worksSub}
        </p>

        {/* 3D curved gallery (Phase 2) — the 2D grid below stays as the
            full fallback: same projects, same case-study modal, usable
            without WebGL and on phones. */}
        <GalleryCanvas onSelect={(p) => setOpenId(p.id)} />

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <article
              key={p.id}
              data-reveal
              className="relative flex flex-col rounded-3xl border border-white/10 bg-navy-card p-6 transition-colors hover:border-amber/60"
            >
              <button
                type="button"
                onClick={() => setOpenId(p.id)}
                aria-label={`${t.worksOpen}: ${p.title}`}
                className="absolute inset-0 rounded-3xl"
              />
              <h3 className="font-display text-xl text-offwhite">{p.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                {p.tagline}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.stack.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-offwhite/85"
                  >
                    {s}
                  </span>
                ))}
              </div>
              <div className="relative z-10 mt-5 flex items-center justify-between">
                <a
                  href={p.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center rounded-full border border-amber/60 px-3 text-sm font-semibold text-amber hover:bg-amber hover:text-navy-deep"
                >
                  {p.linkLabel} ↗
                </a>
                <span className="text-sm font-semibold text-amber">
                  {t.worksCaseStudy} →
                </span>
              </div>
            </article>
          ))}

          {/* Modeling photo — placeholder until Hafiz supplies the files */}
          <article
            data-reveal
            className="flex flex-col rounded-3xl border border-dashed border-white/20 bg-transparent p-6 opacity-70"
          >
            <h3 className="font-display text-xl text-offwhite">
              Modeling — Comp Card
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
              Comp card photos from the Twofold Unione application — coming
              once Hafiz shares the files.
            </p>
            <span className="mt-5 inline-flex min-h-11 items-center rounded-full border border-white/20 px-3 text-sm font-semibold text-muted">
              Photos coming soon
            </span>
          </article>
        </div>
      </div>

      {open && (
        <CaseStudyModal project={open} onClose={() => setOpenId(null)} />
      )}
    </section>
  );
}
