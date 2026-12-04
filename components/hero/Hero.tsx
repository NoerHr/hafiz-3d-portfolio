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

export default function Hero() {
  const { t } = useLang();
  const [glbMissing, setGlbMissing] = useState(false);
  const onMissing = useCallback(() => setGlbMissing(true), []);

  return (
    <section
      id="top"
      className="dark-scene relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#c8102e_0%,#8f0b21_38%,#0f2440_72%,#0a1829_100%)] px-4 pb-16 pt-24"
    >
      {/* Giant poster type behind the avatar */}
      <span
        aria-hidden
        className="giant-outline pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 select-none whitespace-nowrap font-display text-[clamp(5rem,26vw,19rem)] leading-none tracking-tight"
      >
        HAFIZ
      </span>

      <div className="relative z-10 flex w-full max-w-6xl flex-col items-center gap-8">
        <p className="rounded-full border border-white/25 bg-black/20 px-4 py-2 text-center text-xs font-semibold tracking-widest text-offwhite/90 sm:text-sm">
          {t.heroKicker}
        </p>

        {/* Avatar area: 3D GLB when present, photo stand-in otherwise */}
        <div className="relative flex min-h-[340px] w-full flex-col items-center justify-center sm:min-h-[420px]">
          {!glbMissing && <AvatarCanvas onMissing={onMissing} />}
          {glbMissing && <HeroStandin />}
        </div>
        {glbMissing && (
          <p className="max-w-sm text-center text-xs text-muted">
            {t.heroGlbNote}
          </p>
        )}

        <div className="flex flex-col items-center gap-3 text-center">
          <h1 className="font-display text-2xl leading-tight text-offwhite sm:text-4xl">
            HAFIZ <span className="text-amber-text">NUR RIZKI</span>
          </h1>
          <p className="max-w-xl text-base text-offwhite/85 sm:text-lg">
            {t.heroRole}
          </p>
          <p className="text-base font-semibold text-amber-text sm:text-lg">
            {t.heroTagline}
          </p>
          <p className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-offwhite/80">
            {t.heroAlterEgo}
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => scrollToSection("works")}
            className="flex min-h-12 items-center justify-center rounded-full bg-amber px-6 text-base font-bold text-on-accent transition-transform hover:scale-[1.03] focus-visible:scale-[1.03]"
          >
            {t.heroCtaWork}
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("playground")}
            className="flex min-h-12 items-center justify-center rounded-full border-2 border-offwhite/70 px-6 text-base font-bold text-offwhite transition-colors hover:bg-white/10"
          >
            {t.heroCtaGame}
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("chat")}
            className="flex min-h-12 items-center justify-center rounded-full border-2 border-offwhite/70 px-6 text-base font-bold text-offwhite transition-colors hover:bg-white/10"
          >
            {t.heroCtaChat}
          </button>
        </div>
      </div>
    </section>
  );
}
