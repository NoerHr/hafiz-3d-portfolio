"use client";

import { useCallback, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { scrollToSection } from "@/lib/scroll";
import HeroPortrait from "@/components/hero/HeroPortrait";
import HeroContourCanvas from "@/components/hero/HeroContourCanvas";
import Magnetic from "@/components/Magnetic";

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
    section.style.setProperty("--hero-x", `${x * 8}px`);
    section.style.setProperty("--hero-y", `${y * 6}px`);
  };

  return (
    <section
      ref={sectionRef}
      id="top"
      onPointerMove={onPointerMove}
      className="relative overflow-hidden pb-14 pt-24 lg:min-h-svh lg:pb-20 lg:pt-36"
      style={{ "--hero-x": "0px", "--hero-y": "0px" } as React.CSSProperties}
    >
      <HeroContourCanvas />
      <div
        aria-hidden
        className="pointer-events-none absolute right-[-4rem] top-24 hidden select-none font-display text-[13rem] font-semibold leading-none text-pine/[0.07] lg:block"
      >
        01
      </div>
      <div className="section-shell relative grid items-center gap-8 lg:grid-cols-12 lg:gap-8">
        <div className="contents lg:relative lg:z-10 lg:block lg:col-span-7 lg:pr-4">
          <div className="order-1">
          <div className="hero-enter flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line pb-4">
            <p className="eyebrow text-accent-strong">{t.heroKicker}</p>
            <p className="text-sm font-bold text-muted">{t.heroAvailable}</p>
          </div>

          <h1 className="mt-5 font-display text-[clamp(3.25rem,9vw,8.4rem)] lg:mt-7 font-semibold leading-[0.86] tracking-[-0.045em] text-ink">
            <span className="hero-name-line"><span>Hafiz</span></span>
            <span className="hero-name-line"><span>Nur Rizki</span></span>
          </h1>

          <p className="hero-enter hero-enter-delay mt-5 max-w-2xl text-lg leading-relaxed text-ink/82 sm:text-2xl lg:mt-7">
            {t.heroRoleLine}
          </p>

          <div className="hero-enter hero-enter-delay mt-7 flex flex-wrap items-center gap-3 lg:mt-9">
            <Magnetic>
              <button
                type="button"
                onClick={() => scrollToSection("works")}
                className="btn-primary"
              >
                {t.heroCtaWork}
              </button>
            </Magnetic>
            <Magnetic>
              <a href="/hafiz-nur-rizki-cv.docx" download className="btn-secondary">
                {t.heroCtaCv}
              </a>
            </Magnetic>
            <button
              type="button"
              onClick={() => scrollToSection("playground")}
              className="text-link px-1"
            >
              {t.heroCtaGame}
            </button>
          </div>

          </div>
          <dl className="hero-enter hero-enter-delay order-3 mt-12 grid border-y border-line sm:grid-cols-3">
            {[t.heroProofProducts, t.heroProofSessions, t.heroProofStudy].map(
              (proof, index) => (
                <div
                  key={proof}
                  className={`py-4 sm:px-4 ${index > 0 ? "border-t border-line sm:border-l sm:border-t-0" : "sm:pl-0"}`}
                >
                  <dt className="text-[0.68rem] font-extrabold uppercase tracking-[0.14em] text-accent-strong">
                    {String(index + 1).padStart(2, "0")}
                  </dt>
                  <dd className="mt-1 text-sm font-bold leading-snug text-ink/82">
                    {proof}
                  </dd>
                </div>
              ),
            )}
          </dl>
        </div>

        <div data-parallax="14" className="relative order-2 lg:order-none lg:col-span-5">
          <div
            className="portrait-enter relative mx-auto max-w-[31rem] transition-transform duration-300 ease-out"
            style={{ transform: "translate3d(var(--hero-x), var(--hero-y), 0)" }}
          >
            <div
              aria-hidden
              className="absolute -right-3 top-8 h-full w-full rounded-[4px] border border-accent/55"
            />
            <div className="relative overflow-hidden rounded-[4px] bg-[#f4f1e8] shadow-[0_28px_70px_rgb(23_32_29/0.18)]">
              <div
                aria-hidden
                className="absolute left-4 top-4 z-20 bg-[#f7f3e8]/90 px-2 py-1 text-[0.68rem] font-extrabold uppercase tracking-[0.16em] text-[#17453d]"
              >
                Look {String(look + 1).padStart(2, "0")} / {look === 0 ? t.heroLookStudio : t.heroLookBalcony}
              </div>
              <div className="relative h-[32rem] w-full lg:h-[38rem]">
                <HeroPortrait onReact={onReact} look={look} onLookChange={setLook} />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#102f2a]/88 via-[#102f2a]/45 to-transparent px-6 pb-5 pt-16 text-[#f3efe4]">
                <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.14em] text-[#f0a37f]">
                  {t.heroContextLabel}
                </p>
                <p
                  key={contexts[contextIndex]}
                  className="hero-enter mt-1 font-display text-3xl font-semibold leading-none"
                  aria-live="polite"
                >
                  {contexts[contextIndex]}
                </p>
              </div>
            </div>
          </div>
          <div className="mx-auto mt-5 flex max-w-[31rem] items-center justify-between gap-3 border-y border-line py-2">
            <div className="flex gap-2" role="group" aria-label={t.heroLookSwap}>
              {[t.heroLookStudio, t.heroLookBalcony].map((label, index) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setLook(index)}
                  aria-pressed={look === index}
                  data-look-button={index}
                  className={`min-h-11 whitespace-nowrap px-3 text-xs font-extrabold uppercase tracking-[0.12em] transition-colors ${
                    look === index
                      ? "bg-pine text-[#f3efe4]"
                      : "text-ink/70 hover:text-ink"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")} {label}
                </button>
              ))}
            </div>
            <p className="text-right text-xs font-bold leading-snug text-muted">
              {t.heroModelStats}
            </p>
          </div>
          <p className="mx-auto mt-4 max-w-md text-center text-sm leading-relaxed text-muted">
            {t.heroPhotoHint}
          </p>
        </div>
      </div>
    </section>
  );
}
