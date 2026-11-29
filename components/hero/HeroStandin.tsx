"use client";

import { useState } from "react";
import Image from "next/image";
import { useLang } from "@/components/LangProvider";

/**
 * Phase 1 stand-in for the 3D avatar (no avatar.glb yet).
 * Photo of Hafiz (candidate 2, face crop, bg removed — WebP, 140 KB).
 * Tap toggles a lightweight "hero mode" preview of the Arachnid Hafiz
 * alter ego; the full shader mask reveal lands in Phase 2 (SPEC.md §4.2).
 */
export default function HeroStandin() {
  const { t } = useLang();
  const [heroMode, setHeroMode] = useState(false);

  const toggle = () => setHeroMode((v) => !v);

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={heroMode}
        aria-label={t.heroStandinHint}
        className="group relative block min-h-11 cursor-pointer"
      >
        <span className="floaty relative block h-[300px] w-[260px] sm:h-[380px] sm:w-[330px]">
          <Image
            src="/face-standin.webp"
            alt={t.heroStandinAlt}
            width={974}
            height={1024}
            priority
            className={`h-full w-full object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,0.45)] transition-all duration-500 ${
              heroMode ? "hue-rotate-[-35deg] saturate-[1.6]" : ""
            }`}
          />
          {/* Hero-mode tint: red web glow over the portrait */}
          <span
            aria-hidden
            className={`pointer-events-none absolute inset-0 rounded-full bg-brand-red/25 mix-blend-screen blur-2xl transition-opacity duration-500 ${
              heroMode ? "opacity-100" : "opacity-0"
            }`}
          />
        </span>
        <span
          className={`mt-2 inline-block rounded-full px-4 py-2 font-display text-xs tracking-widest transition-colors ${
            heroMode
              ? "bg-brand-red text-on-brand"
              : "bg-white/10 text-offwhite/85 group-hover:bg-white/20"
          }`}
        >
          {heroMode ? t.heroModeHero : t.heroModeFace}
        </span>
      </button>
      <p className="mt-3 max-w-xs text-center text-sm text-muted">
        {t.heroStandinHint}
      </p>
    </div>
  );
}
