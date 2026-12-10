"use client";

import { useCallback, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { scrollToSection } from "@/lib/scroll";
import HeroPortrait from "@/components/hero/HeroPortrait";
import Magnetic from "@/components/Magnetic";

/**
 * Magazine cover hero: deep forest chapter, Didone name overlapping a
 * tall arch portrait, off-axis caption and look switcher. The arch is
 * the identity motif, repeated in curved media across later chapters.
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
      className="relative overflow-hidden bg-pine-deep pb-16 pt-20 text-paper lg:min-h-[100svh] lg:pb-10 lg:pt-28"
      style={{ "--hero-x": "0px", "--hero-y": "0px" } as React.CSSProperties}
    >
      <div
        aria-hidden
        className="arch-mask pointer-events-none absolute -right-32 top-24 hidden h-[42rem] w-[30rem] border border-paper/15 lg:block"
      />
      <p
        aria-hidden
        className="vertical-caption eyebrow absolute left-5 top-40 hidden text-paper/55 xl:block"
      >
        Portfolio / 2026 / Bekasi
      </p>
      <p
        aria-hidden
        className="pointer-events-none absolute -right-8 top-28 hidden select-none font-display text-[13rem] font-semibold italic leading-none text-paper/[0.055] lg:block"
      >
        Frontend
      </p>
      <p
        aria-hidden
        className="pointer-events-none absolute bottom-24 left-[38%] hidden select-none font-display text-[7rem] font-semibold italic leading-none text-accent/20 lg:block"
      >
        product
      </p>

      <div className="section-shell relative grid gap-12 lg:grid-cols-12 lg:gap-0">
        <div className="relative z-20 order-1 lg:col-span-8 lg:col-start-1 lg:row-start-1 lg:pt-2">
          <div className="hero-enter mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-paper/20 py-2.5 font-grotesk text-[0.68rem] font-extrabold uppercase tracking-[0.14em] text-paper/70 lg:mb-8 lg:py-3">
            <span className="text-[#f0a37f]">Issue 01</span>
            <span>Selected work</span>
            <span>Bekasi / Remote</span>
            <span className="ml-auto hidden sm:inline">Product · Frontend · Operations</span>
          </div>
          <p className="hero-enter eyebrow text-[#f0a37f]">
            {t.heroKicker}
            <span aria-hidden className="mx-3 text-paper/50">/</span>
            <span className="text-paper/80">{t.heroAvailable}</span>
          </p>

          <h1 className="mt-4 font-display text-[clamp(3.6rem,11vw,8.75rem)] font-semibold leading-[0.82] tracking-[-0.035em] lg:mt-5">
            <span className="hero-name-line"><span>Hafiz</span></span>
            <span className="hero-name-line">
              <span className="italic font-medium text-[#f3d9b8]">Nur Rizki</span>
            </span>
          </h1>

          <p className="hero-enter hero-enter-delay mt-5 max-w-md text-base leading-relaxed text-paper/82 lg:ml-24 lg:mt-7 lg:text-xl">
            {t.heroRoleLine}
          </p>
          <ul className="hero-enter hero-enter-delay mt-4 flex flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:ml-24 lg:mt-6 lg:flex-wrap lg:overflow-visible" aria-label="Focus areas">
            {["Product thinking", "Frontend craft", "Data operations"].map((item) => (
              <li
                key={item}
                className="shrink-0 rounded-t-full rounded-b-md border border-paper/30 px-3 pb-2 pt-3.5 font-grotesk text-[0.62rem] font-extrabold uppercase tracking-[0.1em] text-paper/85 lg:px-4 lg:pt-4 lg:text-[0.68rem]"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div
          data-parallax="10"
          className="relative z-10 order-2 mt-2 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:-ml-24 lg:mt-0"
        >
          <div
            className="relative mx-auto w-full max-w-[20rem] transition-transform duration-300 ease-out lg:ml-auto lg:max-w-[24rem]"
            style={{ transform: "translate3d(var(--hero-x), var(--hero-y), 0)" }}
          >
            <div
              aria-hidden
              className="arch-mask absolute inset-0 translate-x-5 translate-y-5 bg-accent"
            />
            <div
              aria-hidden
              className="arch-mask absolute inset-0 -translate-x-4 -translate-y-4 border border-paper/35"
            />
            <div className="portrait-enter arch-mask relative aspect-[3/4] overflow-hidden bg-[#f4f1e8] shadow-[0_36px_80px_rgb(0_0_0/0.35)]">
              <HeroPortrait onReact={onReact} look={look} />
            </div>
            <button
              type="button"
              onClick={() => scrollToSection("works")}
              className="arch-panel absolute -left-36 top-32 z-20 hidden w-52 bg-paper px-5 pb-5 pt-10 text-left text-ink shadow-[0_22px_50px_rgb(0_0_0/0.28)] transition-transform duration-300 hover:-translate-y-1 lg:block"
            >
              <span className="eyebrow text-accent-strong">Selected case</span>
              <span className="mt-2 block whitespace-nowrap font-display text-[1.65rem] font-semibold italic leading-none">
                WRM Board
              </span>
              <span className="mt-2 block text-sm font-bold leading-snug text-muted">
                Warehouse ledger, barcode labels, eight access roles.
              </span>
            </button>

            <div className="relative z-20 -mt-10 ml-[-0.5rem] flex flex-wrap items-end justify-between gap-4 lg:-ml-24">
              <p
                aria-live="polite"
                className="arch-panel bg-paper px-5 pb-4 pt-7 text-ink shadow-[0_18px_40px_rgb(0_0_0/0.25)]"
              >
                <span className="eyebrow mr-2 text-accent-strong">
                  {t.heroContextLabel}
                </span>
                <span
                  key={contexts[contextIndex]}
                  className="hero-enter inline-block font-display text-xl italic font-medium"
                >
                  {contexts[contextIndex]}
                </span>
              </p>
              <div
                className="flex shrink-0 gap-1 rounded-full border border-paper/30 p-1"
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
                    className={`min-h-11 rounded-full px-4 font-grotesk text-[0.7rem] font-extrabold uppercase tracking-[0.1em] transition-colors ${
                      look === index
                        ? "bg-accent text-on-accent"
                        : "text-paper/75 hover:text-paper"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="hero-enter hero-enter-delay relative z-20 order-3 flex flex-wrap items-center gap-3 lg:col-span-7 lg:col-start-1 lg:row-start-2 lg:ml-24 lg:mt-10">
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
            className="btn-secondary border-paper/45 text-paper"
          >
            {t.heroCtaCv}
          </a>
          <button
            type="button"
            onClick={() => scrollToSection("playground")}
            className="text-link px-1 text-paper"
          >
            {t.heroCtaGame}
          </button>
        </div>

        <div className="relative z-20 order-4 mt-4 lg:col-span-12 lg:col-start-1 lg:row-start-3 lg:mt-12">
          <div className="grid grid-cols-2 border-y border-paper/20 lg:grid-cols-4">
            {[
              ["01", "Product", "Decisions with evidence"],
              ["02", "Frontend", "TypeScript interfaces"],
              ["03", "Operations", "Data, QA, warehouse flow"],
              ["04", "Selected", "WRM Board case study"],
            ].map(([num, title, note], index) => (
              <button
                key={title}
                type="button"
                onClick={() => scrollToSection(index === 3 ? "works" : "about")}
                className={`min-h-20 px-4 py-4 text-left transition-colors hover:bg-paper/[0.07] ${
                  index > 0 ? "border-l border-paper/20" : ""
                } ${index >= 2 ? "border-t border-paper/20 lg:border-t-0" : ""} ${
                  index === 2 ? "border-l-0 lg:border-l" : ""
                }`}
              >
                <span className="font-display text-2xl font-semibold italic text-[#f0a37f]">
                  {num}
                </span>
                <span className="ml-3 font-grotesk text-xs font-extrabold uppercase tracking-[0.12em]">
                  {title}
                </span>
                <span className="mt-1 block text-sm font-bold text-paper/65">
                  {note}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
