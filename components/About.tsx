"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { skills } from "@/content/skills";
import { projects } from "@/content/projects";
import { timeline } from "@/content/timeline";

/** Short labels that fit next to SVG nodes (full name in the panel). */
const SHORT: Record<string, string> = {
  typescript: "TypeScript",
  react: "React.js",
  nextjs: "Next.js",
  javascript: "JavaScript",
  "data-analysis": "Data Analysis",
  "data-validation": "Data Valid.",
  qa: "QA",
  excel: "Excel",
  inventory: "Inventory",
  warehouse: "Warehouse",
  git: "Git",
  github: "GitHub",
  figma: "Figma",
  "project-mgmt": "Proj. Mgmt",
  "team-leadership": "Team Lead.",
  "data-annotation": "Data Annot.",
  "google-workspace": "Google WS",
  frontend: "Front-End",
};

/** Ring assignment: 0 = inner (core dev), 1 = data, 2 = ops & mgmt. */
const RINGS: string[][] = [
  ["typescript", "react", "nextjs", "javascript", "frontend", "git"],
  [
    "data-analysis",
    "data-validation",
    "qa",
    "data-annotation",
    "excel",
    "google-workspace",
  ],
  [
    "inventory",
    "warehouse",
    "project-mgmt",
    "team-leadership",
    "figma",
    "github",
  ],
];

const RADII = [92, 148, 200];
const CX = 280;
const CY = 280;

function nodePos(ring: number, i: number) {
  const angle = (i / 6) * Math.PI * 2 - Math.PI / 2 + ring * 0.35;
  const r = RADII[ring];
  return { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle), angle };
}

function SkillWeb() {
  const { t } = useLang();
  const [selected, setSelected] = useState<string>("typescript");
  const skill = skills.find((s) => s.id === selected) ?? skills[0];
  const linked = projects.filter((p) => p.skills.includes(skill.id));

  return (
    <div>
      <svg
        viewBox="0 0 560 560"
        className="mx-auto h-auto w-full max-w-[560px]"
        role="group"
        aria-label={t.skillsHeading}
      >
        {/* Web rings */}
        {[92, 148, 200].map((r) => (
          <circle
            key={r}
            cx={CX}
            cy={CY}
            r={r}
            fill="none"
            stroke="var(--skill-line)"
            strokeWidth="1"
          />
        ))}
        {/* Spokes + chords */}
        {RINGS.map((ring, ri) =>
          ring.map((id, i) => {
            const p = nodePos(ri, i);
            const next = nodePos(ri, (i + 1) % 6);
            return (
              <g key={id}>
                <line
                  x1={CX}
                  y1={CY}
                  x2={p.x}
                  y2={p.y}
                  stroke="var(--skill-spoke)"
                  strokeWidth="1"
                />
                <line
                  x1={p.x}
                  y1={p.y}
                  x2={next.x}
                  y2={next.y}
                  stroke="var(--skill-spoke)"
                  strokeWidth="1"
                />
              </g>
            );
          }),
        )}
        {/* Center */}
        <circle cx={CX} cy={CY} r={26} fill="#c8102e" />
        <text
          x={CX}
          y={CY + 4}
          textAnchor="middle"
          fontSize="11"
          fontWeight="bold"
          fill="#f9f7f2"
        >
          HAFIZ
        </text>
        {/* Nodes */}
        {RINGS.map((ring, ri) =>
          ring.map((id, i) => {
            const p = nodePos(ri, i);
            const active = id === selected;
            const labelOutside = Math.cos(p.angle) >= 0;
            return (
              <g
                key={id}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={skills.find((s) => s.id === id)?.name}
                onClick={() => setSelected(id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(id);
                  }
                }}
                className="cursor-pointer"
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={active ? 20 : 15}
                  fill={active ? "var(--skill-active)" : "var(--skill-node)"}
                  stroke={active ? "var(--skill-label)" : "var(--skill-active)"}
                  strokeWidth="2"
                />
                <text
                  x={p.x + (labelOutside ? 24 : -24)}
                  y={p.y + 4}
                  textAnchor={labelOutside ? "start" : "end"}
                  fontSize="12"
                  fontWeight={active ? "bold" : "normal"}
                  fill={active ? "var(--skill-active)" : "var(--skill-label)"}
                >
                  {SHORT[id] ?? id}
                </text>
              </g>
            );
          }),
        )}
      </svg>

      {/* Selected-skill evidence panel */}
      <div className="mx-auto mt-2 max-w-2xl rounded-2xl border border-white/10 bg-navy-card p-5">
        <h3 className="font-display text-lg text-amber-text">{skill.name}</h3>
        {skill.note && <p className="mt-1 text-sm text-muted">{skill.note}</p>}
        {linked.length > 0 && (
          <>
            <p className="mt-3 text-sm font-semibold text-offwhite/85">
              {t.skillsUsedIn}:
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {linked.map((p) => (
                <li key={p.id}>
                  <a
                    href={p.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-full border border-amber/60 px-3 text-sm font-medium text-amber-text transition-colors hover:bg-amber hover:text-on-accent"
                  >
                    {p.title} ↗
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

const STATS = [
  { value: 6, suffix: "+", key: "statsProjects" },
  { value: 100, suffix: "+", key: "statsSessions" },
  { value: 5, suffix: "+", key: "statsSops" },
  { value: 2, suffix: "", key: "statsProducts" },
] as const;

function Stats() {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const [counts, setCounts] = useState<number[]>(STATS.map(() => 0));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        if (reduced) {
          setCounts(STATS.map((s) => s.value));
          return;
        }
        const start = performance.now();
        const dur = 1200;
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          setCounts(STATS.map((s) => Math.round(s.value * eased)));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      role="list"
      aria-label="Stats"
    >
      {STATS.map((s, i) => (
        <div
          key={s.key}
          role="listitem"
          className="rounded-2xl border border-white/10 bg-navy-card p-5 text-center"
        >
          <p className="font-display text-4xl text-amber-text">
            {counts[i]}
            {s.suffix}
          </p>
          <p className="mt-1 text-sm text-muted">{t[s.key]}</p>
        </div>
      ))}
    </div>
  );
}

export default function About() {
  const { t } = useLang();
  return (
    <section id="about" className="bg-ground px-6 py-24 lg:px-12 lg:py-32">
      <div className="mx-auto max-w-7xl">
        <div
          data-reveal
          className="flex items-end justify-between gap-4 border-b border-white/10 pb-6"
        >
          <h2 className="font-display text-3xl text-offwhite sm:text-4xl">
            <span className="mr-3 font-mono text-sm font-bold text-spider">
              01
            </span>
            {t.aboutHeading}
          </h2>
        </div>
        <p
          data-reveal
          className="mt-6 max-w-3xl text-base leading-relaxed text-offwhite/85 sm:text-lg"
        >
          {t.aboutIntro}
        </p>

        <div className="mt-10 flex flex-wrap gap-3" data-reveal>
          <a
            href="/hafiz-nur-rizki-cv.docx"
            download
            className="flex min-h-12 items-center rounded-full bg-brand-red px-6 text-base font-bold text-on-brand transition-transform hover:scale-[1.03]"
          >
            {t.cvDownload}
          </a>
          <a
            href="https://www.linkedin.com/in/hafiznrizki"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center rounded-full border-2 border-white/25 px-6 text-base font-bold text-offwhite transition-colors hover:bg-white/10"
          >
            LinkedIn ↗
          </a>
          <a
            href="https://github.com/NoerHr"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center rounded-full border-2 border-white/25 px-6 text-base font-bold text-offwhite transition-colors hover:bg-white/10"
          >
            GitHub ↗
          </a>
        </div>

        <h3
          data-reveal
          className="mt-16 font-display text-2xl text-offwhite"
        >
          {t.skillsHeading}
        </h3>
        <p data-reveal className="mt-2 max-w-2xl text-sm text-muted">
          {t.skillsHint}
        </p>
        <div data-reveal className="mt-6">
          <SkillWeb />
        </div>

        <h3
          data-reveal
          className="mt-16 font-display text-2xl text-offwhite"
        >
          {t.timelineHeading}
        </h3>
        <ol data-reveal className="relative mt-8 border-l-2 border-brand-red/60 pl-6">
          {timeline.map((point) => (
            <li key={point.role + point.dates} className="relative pb-8 last:pb-0">
              <span
                aria-hidden
                className="absolute -left-[31px] top-1 h-4 w-4 rounded-full border-2 border-amber bg-navy-deep"
              />
              <p className="text-xs font-bold tracking-widest text-amber-text">
                {point.dates}
              </p>
              <p className="mt-1 text-base font-bold text-offwhite">
                {point.role}
              </p>
              <p className="text-sm text-muted">{point.org}</p>
              {point.detail && (
                <p className="mt-1 text-sm text-offwhite/75">{point.detail}</p>
              )}
            </li>
          ))}
        </ol>

        <div data-reveal className="mt-16">
          <Stats />
        </div>
      </div>
    </section>
  );
}
