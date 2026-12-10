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
        <article className="grid overflow-hidden rounded-b-[2.5rem] rounded-t-[5rem] bg-canvas shadow-[0_30px_70px_rgb(16_35_29/0.14)] lg:grid-cols-12">
          <div className="p-6 pt-14 sm:p-8 sm:pt-16 lg:col-span-5 lg:p-12 lg:pt-20">
            <p className="eyebrow text-accent-strong">{t.worksFeatured} / 01</p>
            <h3 className="mt-4 font-display text-6xl font-semibold italic leading-[0.95] tracking-[-0.03em]">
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

          <div className="relative m-3 min-h-[22rem] overflow-hidden rounded-b-[2rem] rounded-t-[7rem] bg-pine px-6 pb-8 pt-16 text-paper sm:m-4 sm:px-8 lg:col-span-7 lg:m-5 lg:px-10">
            <div data-parallax="12" className="relative">
              <p className="eyebrow ml-8 text-[#f0a37f] lg:ml-14">Purchase request ledger</p>
              <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {FLOW.map((step, index) => (
                  <div
                    key={step}
                    className={`min-w-0 rounded-t-full rounded-b-xl border px-3 pb-3 pt-8 ${index === FLOW.length - 1 ? "col-span-2 border-accent bg-accent text-on-accent sm:col-span-1" : "border-paper/25 bg-paper/[0.06]"}`}
                  >
                    <p className="text-xs font-extrabold opacity-70">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <p className="mt-8 whitespace-nowrap font-display text-[clamp(1rem,4.8vw,1.125rem)] font-semibold leading-none tracking-[-0.025em] sm:text-[clamp(0.95rem,1.35vw,1.25rem)]">
                      {step}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-10 grid gap-6 border-t border-paper/25 pt-6 sm:grid-cols-3">
                <div>
                  <p className="font-display text-4xl font-semibold">8</p>
                  <p className="mt-1 text-sm font-bold text-paper/75">access roles</p>
                </div>
                <div>
                  <p className="font-display text-4xl font-semibold">Code 128</p>
                  <p className="mt-1 text-sm font-bold text-paper/75">barcode labels</p>
                </div>
                <div>
                  <p className="font-display text-4xl font-semibold">QR</p>
                  <p className="mt-1 text-sm font-bold text-paper/75">warehouse labels</p>
                </div>
              </div>
            </div>
          </div>
        </article>
        </Tilt>
        </div>

        <GalleryCanvas onSelect={(project) => setOpenId(project.id)} />

        <div className="mt-16 flex items-end justify-between gap-6">
          <h3 data-reveal="wipe" className="font-display text-5xl font-semibold italic">
            {t.worksIndex}
          </h3>
          <p data-reveal="row" className="hidden text-sm font-bold text-muted sm:block">
            02 to 07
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
              <p className="font-display text-4xl font-semibold italic text-accent-strong lg:col-span-1">
                {String(index + 2).padStart(2, "0")}
              </p>
              <div className="lg:col-span-4">
                <h4 className="font-display text-4xl font-semibold leading-tight transition-transform duration-300 group-hover:translate-x-2">
                  {project.title}
                </h4>
                <p className="mt-2 leading-relaxed text-muted">{project.tagline}</p>
              </div>
              <div className="flex flex-wrap gap-2 lg:col-span-4">
                {project.stack.map((item) => (
                  <span
                    key={item}
                    className="rounded-sm border border-line px-2 py-1 text-xs font-bold text-ink/75"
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
