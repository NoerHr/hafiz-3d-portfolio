"use client";

import { useCallback, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { scrollToSection } from "@/lib/scroll";
import HeroPortrait from "@/components/hero/HeroPortrait";
import Magnetic from "@/components/Magnetic";

/**
 * Clean two-column hero: a strict 12-column grid, Space Grotesk
 * display type, and one deliberate arch portrait. Nothing overlaps.
 * The selected case lives in its own row below the grid.
 */
export default function Hero() {
  const { t } = useLang();
  const [contextIndex, setContextIndex] = useState(0);
  const [look, setLook] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const contexts = [
    t.heroContext1,
    t.heroContext2,
    t.heroContext3,
    t.heroContext4,
  ];

  const onReact = useCallback(() => {
    setContextIndex((value) => (value + 1) % 4);
  }, []);

  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const section = sectionRef.current;
    if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = section.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    section.style.setProperty("--hero-x", `${x * 4}px`);
    section.style.setProperty("--hero-y", `${y * 3}px`);
  };

  return (
    <section
      ref={sectionRef}
      id="top"
      onPointerMove={onPointerMove}
      className="bg-canvas pb-16 pt-24 text-ink lg:pb-20 lg:pt-32"
      style={{ "--hero-x": "0px", "--hero-y": "0px" } as React.CSSProperties}
    >
      <div className="section-shell">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <p className="hero-enter flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold text-muted">
              <span className="text-accent-strong">{t.heroKicker}</span>
              <span aria-hidden className="text-line">|</span>
              <span>{t.heroAvailable}</span>
            </p>

            <h1 className="mt-5 font-display text-[clamp(2.75rem,10vw,3.5rem)] font-bold leading-[0.95] tracking-[-0.04em]">
              <span className="hero-name-line"><span>Hafiz</span></span>
              <span className="hero-name-line"><span>Nur Rizki</span></span>
            </h1>

            <p className="hero-enter hero-enter-delay mt-5 max-w-md text-base leading-relaxed text-muted lg:text-lg">
              {t.heroRoleLine}
            </p>

            <ul className="hero-enter hero-enter-delay mt-6 flex flex-wrap gap-2" aria-label="Focus areas">
              {[t.heroContext1, t.heroContext2, t.heroContext3].map((item) => (
                <li
                  key={item}
                  className="min-h-11 rounded-md border border-line px-3 py-1.5 text-sm font-bold text-ink"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="order-2 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1">
            <div
              className="relative mx-auto w-full max-w-[26rem] transition-transform duration-300 ease-out lg:ml-auto"
              style={{ transform: "translate3d(var(--hero-x), var(--hero-y), 0)" }}
            >
              <div
                aria-hidden
                className="arch-mask absolute inset-0 translate-x-3 translate-y-3 bg-accent/85"
              />
              <div className="portrait-enter arch-mask relative aspect-[3/4] overflow-hidden bg-surface shadow-[0_20px_45px_rgb(20_32_27/0.16)]">
                <HeroPortrait onReact={onReact} look={look} />
              </div>
            </div>

            <div className="mt-6 grid gap-4 rounded-xl border border-line bg-surface px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <p aria-live="polite" className="min-w-0">
                <span className="eyebrow mr-2 text-accent-strong">
                  {t.heroContextLabel}
                </span>
                <span key={contexts[contextIndex]} className="hero-enter inline-block font-display text-lg font-bold">
                  {contexts[contextIndex]}
                </span>
              </p>
              <div
                className="flex flex-wrap gap-1 rounded-lg border border-line p-1"
                role="group"
                aria-label={t.heroLookSwap}
              >
                {[t.heroLookHero, t.heroLookBalcony].map((label, index) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setLook(index)}
                    aria-pressed={look === index}
                    data-look-button={index}
                    className={`min-h-11 rounded-md px-4 text-sm font-bold transition-colors ${
                      look === index
                        ? "bg-pine text-paper"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="hero-enter hero-enter-delay order-3 mt-8 flex flex-wrap items-center gap-3 lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:mt-0">
            <Magnetic>
              <button
                type="button"
                onClick={() => scrollToSection("works")}
                className="btn-primary"
              >
                {t.heroCtaWork}
              </button>
            </Magnetic>
            <a
              href="/hafiz-nur-rizki-cv.docx"
              download
              className="btn-secondary"
            >
              {t.heroCtaCv}
            </a>
            <button
              type="button"
              onClick={() => scrollToSection("playground")}
              className="text-link px-1"
            >
              {t.heroCtaGame}
            </button>
          </div>
        </div>

        <div className="mt-14 grid gap-4 border-t border-line pt-8 lg:grid-cols-12 lg:items-center">
          <p className="eyebrow text-accent-strong lg:col-span-2">Featured case</p>
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl font-bold tracking-[-0.03em]">WRM Board</h2>
            <p className="mt-2 max-w-xl leading-relaxed text-muted">
              Warehouse ledger, barcode labels, and eight access roles.
            </p>
          </div>
          <div className="lg:col-span-3 lg:text-right">
            <button
              type="button"
              onClick={() => scrollToSection("works")}
              className="btn-secondary"
            >
              {t.worksCaseStudy}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
