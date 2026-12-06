"use client";

import { useState } from "react";
import { useLang } from "@/components/LangProvider";
import { projects } from "@/content/projects";
import GalleryCanvas from "@/components/gallery/GalleryCanvas";
import CaseStudyModal from "@/components/CaseStudyModal";

export default function Works() {
  const { t } = useLang();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = projects.find((p) => p.id === openId) ?? null;

  return (
    <section id="works" className="bg-ground px-6 py-24 lg:px-12 lg:py-32">
      <div className="mx-auto max-w-7xl">
        <div
          data-reveal
          className="flex items-end justify-between gap-4 border-b border-white/10 pb-6"
        >
          <h2 className="font-display text-3xl text-offwhite sm:text-4xl">
            <span className="mr-3 font-mono text-sm font-bold text-spider">
              02
            </span>
            {t.worksHeading}
          </h2>
          <a
            href="https://github.com/NoerHr?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden shrink-0 text-sm font-semibold text-spider hover:underline sm:block"
          >
            {t.worksViewAll} ↗
          </a>
        </div>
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
                  className="inline-flex min-h-11 items-center rounded-full border border-amber/60 px-3 text-sm font-semibold text-amber-text hover:bg-amber hover:text-on-accent"
                >
                  {p.linkLabel} ↗
                </a>
                <span className="text-sm font-semibold text-amber-text">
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
