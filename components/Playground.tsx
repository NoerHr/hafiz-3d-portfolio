"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useLang } from "@/components/LangProvider";
import SectionHeading from "@/components/SectionHeading";
import { ensureAudio } from "@/components/game/gameAudio";

const GameCanvas = dynamic(
  () => import("@/components/game/GameCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[32.5rem] items-center justify-center border border-paper/25 bg-pine-deep sm:h-[35rem]">
        <p className="text-base font-bold text-paper">Loading the plaza...</p>
      </div>
    ),
  },
);

const CONTROLS: [string, string][] = [
  ["W / ↑", "Gas"],
  ["S / ↓", "Brake / Reverse"],
  ["A D / ← →", "Steer"],
  ["Shift", "Boost (+40% speed)"],
  ["Space", "Hop"],
  ["R", "Respawn"],
  ["Touch", "Joystick + Boost button"],
];

export default function Playground() {
  const { t } = useLang();
  const [playing, setPlaying] = useState(false);

  const play = () => {
    ensureAudio();
    setPlaying(true);
  };

  return (
    <section id="playground" className="bg-pine py-24 text-paper lg:py-36">
      <div className="section-shell">
        <SectionHeading
          index="03 / Playground"
          title={t.playgroundHeading}
          intro={t.playgroundIntro}
          inverse
        />

        {playing ? (
          <div className="game-enter mt-12">
            <GameCanvas onExit={() => setPlaying(false)} />
          </div>
        ) : (
          <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-stretch">
            <div data-reveal="row" className="flex flex-col lg:col-span-5">
              <p className="max-w-md text-lg leading-relaxed text-paper/82">
                {t.playgroundNote}
              </p>
              <button
                type="button"
                onClick={play}
                className="btn-accent mb-12 mt-8 min-h-12 self-start px-6"
              >
                {t.playgroundPlay}
              </button>
              <dl className="mt-12 grid grid-cols-4 border-y border-paper/25 lg:mt-auto">
                <div className="py-4">
                  <dt className="font-display text-4xl font-semibold">5</dt>
                  <dd className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-paper/70">
                    Project stands
                  </dd>
                </div>
                <div className="border-l border-paper/25 px-4 py-4">
                  <dt className="font-display text-4xl font-semibold">5</dt>
                  <dd className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-paper/70">
                    Checkpoints
                  </dd>
                </div>
                <div className="border-l border-paper/25 px-4 py-4">
                  <dt className="font-display text-4xl font-semibold">3</dt>
                  <dd className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-paper/70">
                    Race laps
                  </dd>
                </div>
                <div className="border-l border-paper/25 px-4 py-4">
                  <dt className="font-display text-4xl font-semibold">1</dt>
                  <dd className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-paper/70">
                    Contact gate
                  </dd>
                </div>
              </dl>
            </div>

            <div data-reveal="wipe" className="arch-panel bg-pine-deep/55 px-6 pb-8 pt-8 lg:col-span-7 lg:px-8">
              <h3 className="eyebrow text-[#f0a37f]">{t.playgroundControls}</h3>
              <ul className="mt-4 border-t border-paper/25">
                {CONTROLS.map(([key, action], index) => (
                  <li
                    key={key}
                    data-reveal="row"
                    data-delay={index * 0.05}
                    className="flex min-h-12 items-center justify-between gap-4 border-b border-paper/25 py-3"
                  >
                    <kbd className="rounded-sm border border-paper/35 px-2 py-1 font-mono text-xs font-bold">
                      {key}
                    </kbd>
                    <span className="text-right font-bold text-paper/85">{action}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
