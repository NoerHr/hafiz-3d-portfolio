"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { useLang } from "@/components/LangProvider";
import { scrollToSection } from "@/lib/scroll";
import HeroStandin from "@/components/hero/HeroStandin";

// Lazy: the R3F canvas (and all of three.js) loads only for the hero,
// never on the server. 0 KB of WebGL on first paint if it isn't needed.
const AvatarCanvas = dynamic(
  () => import("@/components/hero/AvatarCanvas"),
  { ssr: false, loading: () => <div className="h-full w-full" aria-hidden /> },
);

/**
 * Hero — redesign 6 Des 2026 (research §4: "Persona × Dennis", avatar as
 * portrait). Split, not centred: left ~55% copy (eyebrow → solid name →
 * role → availability pill → CTAs), right ~45% avatar stage. Flat
 * near-black ground, ONE spider-red accent, no gradient, no outlined
 * giant name — the name is solid and the avatar overlaps it (Dennis
 * layering) via the -mr-32 on the h1 + the stage's higher z-index.
 * Mobile is its own layout: headline + CTAs first, avatar full-width
 * below — not a scaled-down desktop.
 */
export default function Hero() {
  const { t } = useLang();
  const [glbMissing, setGlbMissing] = useState(false);
  const onMissing = useCallback(() => setGlbMissing(true), []);

  return (
    <section
      id="top"
      className="dark-scene relative min-h-svh overflow-hidden bg-ground px-6 pb-16 pt-28 lg:px-12 lg:pt-32"
    >
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-12 lg:gap-8">
        {/* Left — copy (55%) */}
        <div className="relative z-0 lg:col-span-7">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-spider sm:text-[13px]">
            {t.heroEyebrow}
          </p>

          <h1 className="mt-4 font-display text-[clamp(3rem,7vw,6rem)] font-bold leading-[0.95] tracking-[-0.03em] text-offwhite lg:-mr-32">
            <span className="block">HAFIZ</span>
            <span className="block">NUR RIZKI</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-snug text-offwhite/85 sm:text-xl">
            {t.heroRoleLine}
          </p>

          <p className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-offwhite/90">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full rounded-full bg-spider opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-spider" />
            </span>
            {t.heroAvailable}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => scrollToSection("works")}
              className="flex min-h-12 items-center justify-center rounded-full bg-brand-red px-6 text-base font-bold text-on-brand transition-transform hover:scale-[1.03] focus-visible:scale-[1.03]"
            >
              {t.heroCtaWork}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("playground")}
              className="flex min-h-12 items-center justify-center rounded-full border-2 border-white/25 px-6 text-base font-bold text-offwhite transition-colors hover:bg-white/10"
            >
              {t.heroCtaGame}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("chat")}
              className="flex min-h-12 items-center justify-center rounded-full border-2 border-white/25 px-6 text-base font-bold text-offwhite transition-colors hover:bg-white/10"
            >
              {t.heroCtaChat}
            </button>
          </div>
        </div>

        {/* Right — avatar stage (45%) */}
        <div className="relative z-10 lg:col-span-5">
          <div className="relative mx-auto w-full max-w-[560px]">
            {!glbMissing && <AvatarCanvas onMissing={onMissing} />}
            {glbMissing && <HeroStandin />}
          </div>
          {glbMissing && (
            <p className="mx-auto mt-4 max-w-sm text-center text-xs text-muted">
              {t.heroGlbNote}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
