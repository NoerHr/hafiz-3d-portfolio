"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useLang } from "@/components/LangProvider";
import { ensureAudio } from "@/components/game/gameAudio";

/**
 * Phase 3 — Playground (SPEC.md §7). The planned-controls card stays
 * until PLAY is tapped; the game itself is dynamic-imported (ssr: false)
 * and only mounts on PLAY, so its code — and three.js for the game —
 * is 0 KB on first load. No auto-start, no auto-load.
 */
const GameCanvas = dynamic(
  () => import("@/components/game/GameCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] items-center justify-center rounded-3xl border border-white/10 bg-navy-deep sm:h-[560px]">
        <p className="text-base text-muted">Loading the plaza…</p>
      </div>
    ),
  },
);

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
  const [playing, setPlaying] = useState(false);

  const play = () => {
    ensureAudio(); // user gesture — unlocks the AudioContext for the engine hum
    setPlaying(true);
  };

  return (
    <section id="playground" className="bg-navy-deep px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2
          data-reveal
          className="font-display text-3xl text-offwhite sm:text-4xl"
        >
          <span className="text-brand-red">/</span> {t.playgroundHeading}
        </h2>

        {playing ? (
          <div data-reveal className="mt-6">
            <GameCanvas onExit={() => setPlaying(false)} />
          </div>
        ) : (
          <div
            data-reveal
            className="mt-6 max-w-3xl rounded-3xl border border-white/10 bg-navy-card p-6"
          >
            <span className="inline-block rounded-full bg-amber px-3 py-1 text-xs font-bold tracking-widest text-on-accent">
              {t.playgroundBadge}
            </span>
            <p className="mt-4 text-base leading-relaxed text-offwhite/85">
              {t.playgroundBody}
            </p>
            <button
              type="button"
              onClick={play}
              className="mt-6 flex min-h-12 items-center rounded-full bg-amber px-6 text-base font-bold text-on-accent transition-transform hover:scale-[1.03]"
            >
              ▶ {t.playgroundPlay}
            </button>
            <h3 className="mt-8 text-sm font-bold tracking-widest text-amber-text">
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
        )}
      </div>
    </section>
  );
}
