"use client";

import { useLang } from "@/components/LangProvider";

const CONTROLS: [string, string][] = [
  ["W / ↑", "Gas"],
  ["S / ↓", "Brake / Reverse"],
  ["A D / ← →", "Steer"],
  ["Shift", "Web-boost (+40% speed)"],
  ["Space", "Hop"],
  ["R", "Respawn"],
  ["Touch", "Joystick + Boost button"],
];

export default function Playground() {
  const { t } = useLang();
  return (
    <section id="playground" className="bg-navy-deep px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2
          data-reveal
          className="font-display text-3xl text-offwhite sm:text-4xl"
        >
          <span className="text-brand-red">/</span> {t.playgroundHeading}
        </h2>
        <div data-reveal className="mt-6 max-w-3xl rounded-3xl border border-white/10 bg-navy-card p-6">
          <span className="inline-block rounded-full bg-amber px-3 py-1 text-xs font-bold tracking-widest text-navy-deep">
            {t.playgroundBadge}
          </span>
          <p className="mt-4 text-base leading-relaxed text-offwhite/85">
            {t.playgroundBody}
          </p>
          <button
            type="button"
            disabled
            aria-disabled="true"
            title={t.playgroundBadge}
            className="mt-6 flex min-h-12 cursor-not-allowed items-center rounded-full bg-white/10 px-6 text-base font-bold text-offwhite/50"
          >
            ▶ {t.playgroundPlay}
          </button>
          <h3 className="mt-8 text-sm font-bold tracking-widest text-amber">
            {t.playgroundControls}
          </h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {CONTROLS.map(([key, action]) => (
              <li
                key={key}
                className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm"
              >
                <kbd className="rounded-md bg-white/15 px-2 py-1 font-mono text-xs font-bold text-offwhite">
                  {key}
                </kbd>
                <span className="text-offwhite/80">{action}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
