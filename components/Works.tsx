"use client";

import { useState } from "react";
import { useLang } from "@/components/LangProvider";
import SectionHeading from "@/components/SectionHeading";
import { projects } from "@/content/projects";
import GalleryCanvas from "@/components/gallery/GalleryCanvas";
import CaseStudyModal from "@/components/CaseStudyModal";
import Tilt from "@/components/Tilt";

const FLOW = ["Draft", "Approved", "ACC FD", "Order", "Done"];

export default function Works() {
  const { t } = useLang();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = projects.find((project) => project.id === openId) ?? null;
  const featured = projects[0];
  const rest = projects.slice(1);

  return (
    <section id="works" className="bg-surface py-24 lg:py-36">
      <div className="section-shell">
        <SectionHeading
          index="02 / Works"
          title={t.worksHeading}
          intro={t.worksSub}
          action={
            <a
              href="https://github.com/NoerHr?tab=repositories"
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              {t.worksViewAll}
            </a>
          }
        />

        <div data-reveal="rise" className="mt-12">
        <Tilt>
        <article className="grid overflow-hidden rounded-2xl bg-canvas shadow-[0_20px_45px_rgb(16_35_29/0.12)] lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-5 lg:p-10">
            <p className="eyebrow text-accent-strong">{t.worksFeatured} / 01</p>
            <h3 className="mt-4 font-display text-4xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-5xl">
              {featured.title}
            </h3>
            <p className="mt-5 text-lg leading-relaxed text-muted">
              {featured.tagline}
            </p>
            <p className="mt-5 leading-relaxed text-ink/80">
              {featured.caseStudy.problem}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setOpenId(featured.id)}
                className="btn-primary"
              >
                {t.worksCaseStudy}
              </button>
              <a
                href={featured.link}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                {featured.linkLabel}
              </a>
            </div>
          </div>

          <div className="relative m-3 min-h-[22rem] overflow-hidden rounded-2xl bg-pine px-6 pb-8 pt-10 text-paper sm:m-4 sm:px-8 lg:col-span-7 lg:m-5 lg:px-8">
            <div data-parallax="12" className="relative">
              <p className="eyebrow ml-2 text-[#f0a37f] lg:ml-4">Purchase request ledger</p>
              <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {FLOW.map((step, index) => (
                  <div
                    key={step}
                    data-reveal="row"
                    data-delay={0.1 + index * 0.06}
                    className={`flow-chip min-w-0 rounded-lg border px-2 pb-3 pt-6 ${index === FLOW.length - 1 ? "col-span-2 border-accent bg-accent text-on-accent sm:col-span-1" : "border-paper/25 bg-paper/[0.06]"}`}
                  >
                    <p className="text-xs font-bold opacity-70">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    {/* No wrapping: at 12px the longest label, Approved,
                        fits the 5-column cell; breaking it mid-word
                        read worse than the old edge touch. */}
                    <p className="mt-6 whitespace-nowrap font-grotesk text-xs font-bold leading-snug tracking-[-0.01em]">
                      {step}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-10 grid gap-6 border-t border-paper/25 pt-6 sm:grid-cols-3">
                <div>
                  <p className="font-display text-3xl font-bold">8</p>
                  <p className="mt-1 text-sm font-bold text-paper/75">access roles</p>
                </div>
                <div>
                  <p className="whitespace-nowrap font-display text-3xl font-bold">Code 128</p>
                  <p className="mt-1 text-sm font-bold text-paper/75">barcode labels</p>
                </div>
                <div>
                  <p className="font-display text-3xl font-bold">QR</p>
                  <p className="mt-1 text-sm font-bold text-paper/75">warehouse labels</p>
                </div>
              </div>
            </div>
          </div>
        </article>
        </Tilt>
        </div>

        <GalleryCanvas onSelect={(project) => setOpenId(project.id)} />

        <div id="works-index" className="mt-16 flex items-end justify-between gap-6">
          <h3 data-reveal="wipe" className="font-display text-4xl font-bold tracking-[-0.03em]">
            {t.worksIndex}
          </h3>
          <p data-reveal="row" className="hidden text-sm font-bold text-muted sm:block">
            02 to {String(projects.length).padStart(2, "0")}
          </p>
        </div>

        <div className="mt-6 border-t border-line">
          {rest.map((project, index) => (
            <article
              key={project.id}
              data-reveal="row"
              data-delay={Math.min(index * 0.04, 0.16)}
              className="project-row group grid gap-4 border-b border-line px-2 py-7 sm:px-4 lg:grid-cols-12 lg:items-center"
            >
              <p className="row-index font-display text-4xl font-bold text-accent-strong lg:col-span-1">
                {String(index + 2).padStart(2, "0")}
              </p>
              <div className="lg:col-span-4">
                <h4 className="font-display text-3xl font-bold leading-tight tracking-[-0.02em] transition-[transform,color] duration-300 group-hover:translate-x-2 group-hover:text-accent-strong">
                  {project.title}
                </h4>
                <p className="mt-2 leading-relaxed text-muted">{project.tagline}</p>
              </div>
              <div className="flex flex-wrap gap-2 lg:col-span-4">
                {project.stack.map((item, chipIndex) => (
                  <span
                    key={item}
                    style={{ transitionDelay: `${chipIndex * 35}ms` }}
                    className="stack-chip rounded-sm border border-line px-2 py-1 text-xs font-bold text-ink/75"
                  >
                    {item}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 lg:col-span-3 lg:justify-end">
                <button
                  type="button"
                  onClick={() => setOpenId(project.id)}
                  aria-label={`${t.worksOpen}: ${project.title}`}
                  className="btn-secondary min-h-11 px-4"
                >
                  {t.worksCaseStudy}
                </button>
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                >
                  {project.linkLabel}
                </a>
                <span
                  aria-hidden
                  className="text-lg font-bold text-accent-strong opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100"
                >
                  →
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      {open && (
        <CaseStudyModal project={open} onClose={() => setOpenId(null)} />
      )}
    </section>
  );
}
