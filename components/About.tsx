"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import SectionHeading from "@/components/SectionHeading";
import { skills } from "@/content/skills";
import { projects } from "@/content/projects";
import { timeline } from "@/content/timeline";

const GROUPS = [
  {
    key: "skillsGroupBuild",
    ids: ["typescript", "react", "nextjs", "javascript", "frontend", "git", "github"],
  },
  {
    key: "skillsGroupData",
    ids: ["data-analysis", "data-validation", "qa", "excel", "data-annotation"],
  },
  {
    key: "skillsGroupProduct",
    ids: [
      "project-mgmt",
      "team-leadership",
      "figma",
      "inventory",
      "warehouse",
      "google-workspace",
    ],
  },
] as const;

function SkillIndex() {
  const { t } = useLang();
  const [selected, setSelected] = useState("typescript");
  const skill = skills.find((item) => item.id === selected) ?? skills[0];
  const linked = projects.filter((project) => project.skills.includes(skill.id));

  return (
    <div id="capability-index" className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7">
        {GROUPS.map((group, groupIndex) => (
          <div
            key={group.key}
            data-reveal="row"
            data-delay={groupIndex * 0.06}
            className="grid gap-3 border-t border-line py-5 sm:grid-cols-[10rem_1fr]"
          >
            <h4 className="eyebrow pt-3 text-accent-strong">{t[group.key]}</h4>
            <div className="flex flex-wrap gap-2">
              {group.ids.map((id) => {
                const item = skills.find((candidate) => candidate.id === id);
                if (!item) return null;
                const active = id === selected;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelected(id)}
                    className={`min-h-11 rounded-md border px-4 py-2 font-grotesk text-sm font-bold transition-[background-color,color,border-color,transform] duration-200 hover:-translate-y-0.5 active:scale-[0.97] ${
                      active
                        ? "border-accent bg-accent text-on-accent"
                        : "border-line bg-transparent text-ink hover:border-accent"
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <aside
        data-reveal="wipe"
        className="arch-panel bg-pine px-6 pb-8 pt-8 text-paper lg:col-span-5 lg:px-8"
        aria-live="polite"
      >
        {/* key remounts the inner panel on skill change, so the
            evidence crossfades instead of swapping instantly. */}
        <div key={skill.id} className="panel-swap">
        <p className="eyebrow text-[#f0a37f]">{t.skillsUsedIn}</p>
        <h4 className="mt-3 font-display text-4xl font-bold leading-none tracking-[-0.03em]">
          {skill.name}
        </h4>
        {skill.note && <p className="mt-4 leading-relaxed text-paper/80">{skill.note}</p>}
        {linked.length > 0 ? (
          <ul className="mt-6 divide-y divide-paper/20 border-y border-paper/20">
            {linked.map((project) => (
              <li key={project.id}>
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 items-center justify-between gap-4 py-3 font-bold transition-colors hover:text-[#f0a37f]"
                >
                  <span>{project.title}</span>
                  <span className="text-xs uppercase tracking-[0.12em]">{project.linkLabel}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 border-y border-paper/20 py-4 text-paper/80">
            {t.skillsGeneral}
          </p>
        )}
        </div>
      </aside>
    </div>
  );
}

const STATS = [
  { value: projects.length, suffix: "", key: "statsProjects" },
  { value: 100, suffix: "+", key: "statsSessions" },
  { value: 5, suffix: "+", key: "statsSops" },
  { value: 2, suffix: "", key: "statsProducts" },
] as const;

function Stats() {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const [counts, setCounts] = useState<number[]>(STATS.map(() => 0));

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        if (reduced) {
          setCounts(STATS.map((stat) => stat.value));
          return;
        }
        const start = performance.now();
        const tick = (now: number) => {
          const progress = Math.min(1, (now - start) / 1100);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCounts(STATS.map((stat) => Math.round(stat.value * eased)));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="grid grid-cols-2 border-y border-line lg:grid-cols-4"
      role="list"
      aria-label="Portfolio evidence"
    >
      {STATS.map((stat, index) => (
        <div
          key={stat.key}
          role="listitem"
          data-reveal="rise"
          data-delay={index * 0.08}
          className={`px-4 py-6 ${index > 0 ? "border-l border-line" : ""} ${index >= 2 ? "border-t border-line lg:border-t-0" : ""} ${index === 2 ? "border-l-0 lg:border-l" : ""}`}
        >
          <p className="font-display text-5xl font-bold leading-none tracking-[-0.03em] text-accent-strong">
            {counts[index]}
            {stat.suffix}
          </p>
          <p className="mt-2 text-sm font-bold text-muted">{t[stat.key]}</p>
        </div>
      ))}
    </div>
  );
}

export default function About() {
  const { t } = useLang();
  return (
    <section id="about" className="bg-canvas py-24 lg:py-36">
      <div className="section-shell">
        <SectionHeading index="01 / About" title={t.aboutHeading} />

        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <p
            data-reveal="rise"
            className="max-w-3xl text-xl leading-relaxed text-ink/85 lg:col-span-8 lg:ml-16 lg:text-2xl"
          >
            {t.aboutIntro}
          </p>
          <div data-reveal="row" className="flex flex-col items-start gap-2 lg:col-span-4 lg:items-end">
            <a href="/hafiz-nur-rizki-cv.docx" download className="btn-primary">
              {t.cvDownload}
            </a>
            <a
              href="https://www.linkedin.com/in/hafiznrizki"
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              LinkedIn profile
            </a>
            <a
              href="https://github.com/NoerHr"
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              GitHub profile
            </a>
          </div>
        </div>

        <div className="mt-20 grid gap-6 lg:grid-cols-12 lg:items-end">
          <h3 data-reveal="wipe" className="font-display text-4xl font-bold tracking-[-0.03em] lg:col-span-7">
            {t.skillsHeading}
          </h3>
          <p data-reveal="rise" className="max-w-md leading-relaxed text-muted lg:col-span-5 lg:ml-auto">
            {t.skillsHint}
          </p>
        </div>
        <div className="mt-8">
          <SkillIndex />
        </div>

        <div className="mt-24 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 data-reveal="wipe" className="font-display text-4xl font-bold tracking-[-0.03em]">
              {t.timelineHeading}
            </h3>
            <p data-reveal="rise" className="mt-4 max-w-sm leading-relaxed text-muted">
              Product, interface, education, and operations experience in one working history.
            </p>
          </div>
          <ol className="relative lg:col-span-8">
            {/* Chronology line: draws downward with scroll (scrubbed in
                page.tsx), so reading the timeline feels like time
                passing. Static full line under reduced motion via CSS
                fallback below. */}
            <span aria-hidden className="absolute bottom-0 left-0 top-0 w-px bg-line" />
            <span aria-hidden data-timeline-line className="timeline-line absolute bottom-0 left-0 top-0 w-[2px] bg-accent" />
            {timeline.map((point, index) => (
              <li
                key={`${point.role}-${point.dates}`}
                data-reveal="row"
                data-delay={Math.min(index * 0.05, 0.3)}
                className="relative grid gap-2 border-t border-line py-5 pl-5 sm:grid-cols-[11rem_1fr] sm:gap-6"
              >
                <p className="text-sm font-extrabold text-accent-strong">{point.dates}</p>
                <div>
                  <p className="text-lg font-extrabold">{point.role}</p>
                  <p className="mt-1 font-bold text-muted">{point.org}</p>
                  {point.detail && <p className="mt-2 leading-relaxed text-ink/75">{point.detail}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div data-reveal="rise" className="mt-20">
          <Stats />
        </div>
      </div>
    </section>
  );
}
