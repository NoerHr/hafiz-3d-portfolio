"use client";

import { useCallback, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { scrollToSection } from "@/lib/scroll";
import HeroPortrait from "@/components/hero/HeroPortrait";
import Magnetic from "@/components/Magnetic";

/**
 * Quiet hero: name, one pitch line, one primary action, and a half-body
 * modelling photo as the single focal point. The focus label and look
 * switcher sit in one caption row under the photo, nothing overlays it.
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
    section.style.setProperty("--hero-x", `${x * 5}px`);
    section.style.setProperty("--hero-y", `${y * 4}px`);
  };

  return (
    <section
      ref={sectionRef}
      id="top"
      onPointerMove={onPointerMove}
      className="relative overflow-hidden pb-16 pt-24 lg:pb-24 lg:pt-36"
      style={{ "--hero-x": "0px", "--hero-y": "0px" } as React.CSSProperties}
    >
      <div className="section-shell relative grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="order-1 lg:col-span-7 lg:pr-6">
          <p className="hero-enter text-sm font-bold text-muted">
            {t.heroKicker}
            <span aria-hidden className="mx-3 text-accent-strong">/</span>
            {t.heroAvailable}
          </p>

          <h1 className="mt-5 font-display text-[clamp(2.9rem,7vw,5.75rem)] font-bold leading-[0.98] tracking-[-0.04em] text-ink">
            <span className="hero-name-line"><span>Hafiz Nur</span></span>
            <span className="hero-name-line"><span>Rizki</span></span>
          </h1>

          <p className="hero-enter hero-enter-delay mt-6 max-w-xl text-lg leading-relaxed text-ink/80 lg:text-xl">
            {t.heroRoleLine}
          </p>
        </div>

        <div data-parallax="10" className="order-2 lg:col-span-5 lg:row-span-2">
          <div
            className="relative mx-auto w-full max-w-[26rem] transition-transform duration-300 ease-out lg:ml-auto lg:mr-0"
            style={{ transform: "translate3d(var(--hero-x), var(--hero-y), 0)" }}
          >
            <div className="portrait-enter relative aspect-[4/5] overflow-hidden bg-[#f4f1e8] shadow-[0_24px_60px_rgb(23_32_29/0.16)]">
              <HeroPortrait onReact={onReact} look={look} />
            </div>
            <div className="mt-4 flex items-center justify-between gap-4">
              <p aria-live="polite" className="min-w-0 text-sm font-bold text-ink">
                <span className="mr-2 font-extrabold uppercase tracking-[0.08em] text-accent-strong">
                  {t.heroContextLabel}
                </span>
                <span key={contexts[contextIndex]} className="hero-enter inline-block font-serif-accent text-lg italic font-medium">
                  {contexts[contextIndex]}
                </span>
              </p>
              <div className="flex shrink-0 gap-1" role="group" aria-label={t.heroLookSwap}>
                {[t.heroLookStudio, t.heroLookBalcony].map((label, index) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setLook(index)}
                    aria-pressed={look === index}
                    data-look-button={index}
                    className={`min-h-11 px-2 text-[0.7rem] font-extrabold uppercase tracking-[0.08em] transition-colors ${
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
        </div>

        <div className="hero-enter hero-enter-delay order-3 flex flex-wrap items-center gap-3 lg:col-span-7">
          <Magnetic>
            <button
              type="button"
              onClick={() => scrollToSection("works")}
              className="btn-primary"
            >
              {t.heroCtaWork}
            </button>
          </Magnetic>
          <a href="/hafiz-nur-rizki-cv.docx" download className="btn-secondary">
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
    </section>
  );
}
