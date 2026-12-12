"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { scrollToSection } from "@/lib/scroll";
import HeroPortrait from "@/components/hero/HeroPortrait";
import Magnetic from "@/components/Magnetic";

/**
 * Focus chips are real navigation, not decoration: each one sets the
 * focus label and scrolls to the evidence it names (product case,
 * project index, capability index).
 */
const FOCUS_TARGETS = [
  { index: 0, target: "works" },
  { index: 1, target: "works-index" },
  { index: 2, target: "capability-index" },
] as const;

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

  const onFocusChip = useCallback((index: number, target: string) => {
    setContextIndex(index);
    scrollToSection(target);
  }, []);

  /* Pointer parallax with spring smoothing: the target follows the
     pointer, the rendered offset lerps toward it every frame, so the
     portrait glides instead of snapping to each mousemove. The text
     column counter-moves at a third of the distance for depth. */
  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointerCurrent = useRef({ x: 0, y: 0 });
  const pointerRaf = useRef(0);
  const pointerLoop = useCallback(() => {
    const section = sectionRef.current;
    const cur = pointerCurrent.current;
    const tgt = pointerTarget.current;
    cur.x += (tgt.x - cur.x) * 0.085;
    cur.y += (tgt.y - cur.y) * 0.085;
    if (section) {
      section.style.setProperty("--hero-x", `${cur.x.toFixed(2)}px`);
      section.style.setProperty("--hero-y", `${cur.y.toFixed(2)}px`);
      section.style.setProperty("--hero-text-x", `${(-cur.x * 0.35).toFixed(2)}px`);
      section.style.setProperty("--hero-text-y", `${(-cur.y * 0.35).toFixed(2)}px`);
    }
    if (Math.abs(tgt.x - cur.x) > 0.05 || Math.abs(tgt.y - cur.y) > 0.05) {
      pointerRaf.current = requestAnimationFrame(pointerLoop);
    } else {
      pointerRaf.current = 0;
    }
  }, []);
  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const section = sectionRef.current;
    if (!section || event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = section.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerTarget.current = { x: x * 9, y: y * 7 };
    if (!pointerRaf.current) pointerRaf.current = requestAnimationFrame(pointerLoop);
  };
  const onPointerLeave = () => {
    pointerTarget.current = { x: 0, y: 0 };
    if (!pointerRaf.current) pointerRaf.current = requestAnimationFrame(pointerLoop);
  };
  useEffect(() => () => cancelAnimationFrame(pointerRaf.current), []);

  /* Scroll parallax for the portrait only: it drifts down a little and
     settles smaller as the hero leaves, so the first scroll has a
     direction instead of the photo sitting still. Reduced motion skips
     it entirely; the photo never moves. */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const section = sectionRef.current;
    if (!section) return;
    let queued = false;
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    const update = () => {
      queued = false;
      const scrolled = Math.max(0, window.scrollY);
      const drift = Math.min(scrolled * 0.06, 24);
      const scale = Math.max(1 - scrolled * 0.00004, 0.97);
      section.style.setProperty("--hero-scroll-y", `${drift.toFixed(1)}px`);
      section.style.setProperty("--hero-scale", scale.toFixed(4));
      /* The arch offset echoes the photo in the opposite direction,
         half as far, so the two layers separate slightly on scroll
         instead of moving as one flat card. */
      section.style.setProperty("--hero-offset-y", `${(-drift * 0.5).toFixed(1)}px`);
      /* Text leaves slower than the portrait (it rises while the photo
         sinks), so the two columns separate at different speeds. */
      section.style.setProperty("--hero-text-scroll-y", `${(-Math.min(scrolled * 0.045, 18)).toFixed(1)}px`);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      ref={sectionRef}
      id="top"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="bg-canvas pb-16 pt-24 text-ink lg:pb-20 lg:pt-32"
      style={{ "--hero-x": "0px", "--hero-y": "0px", "--hero-scroll-y": "0px", "--hero-scale": "1", "--hero-offset-y": "0px", "--hero-text-x": "0px", "--hero-text-y": "0px", "--hero-text-scroll-y": "0px" } as React.CSSProperties}
    >
      <div className="section-shell">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div
            className="will-change-transform lg:col-span-5"
            style={{ transform: "translate3d(var(--hero-text-x), calc(var(--hero-text-y) + var(--hero-text-scroll-y)), 0)" }}
          >
            <p className="hero-enter flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold text-muted">
              <span className="text-accent-strong">{t.heroKicker}</span>
              <span aria-hidden className="text-line">|</span>
              <span>{t.heroAvailable}</span>
            </p>

            <h1 className="mt-5 font-display text-[clamp(2.75rem,10vw,3.5rem)] font-bold leading-[0.95] tracking-[-0.04em]">
              <span className="hero-name-line"><span>Hafiz</span></span>
              <span className="hero-name-line"><span>Nur Rizki</span></span>
            </h1>

            <p className="hero-enter hero-enter-delay-1 mt-5 max-w-md text-base leading-relaxed text-muted lg:text-lg">
              {t.heroRoleLine}
            </p>

            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Focus areas">
              {[t.heroContext1, t.heroContext2, t.heroContext3].map((item, index) => {
                const active = index === contextIndex;
                return (
                  <li key={item} className="chip-in" style={{ animationDelay: `${0.34 + index * 0.09}s` }}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => onFocusChip(index, FOCUS_TARGETS[index].target)}
                      className={`min-h-11 rounded-md border px-3 py-1.5 text-sm font-bold transition-all active:scale-[0.97] ${
                        active
                          ? "border-pine bg-pine text-paper"
                          : "border-line text-ink hover:border-accent"
                      }`}
                    >
                      {item}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="order-2 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1">
            <div
              className="relative mx-auto w-full max-w-[26rem] will-change-transform lg:ml-auto"
              style={{ transform: "translate3d(var(--hero-x), calc(var(--hero-y) + var(--hero-scroll-y)), 0) scale(var(--hero-scale))" }}
            >
              {/* Thin arch-matched offset: same arch shape, 6px, 60%
                  terracotta, so the echo follows the photo instead of
                  a hard rectangle sitting underneath it. */}
              <div
                aria-hidden
                className="arch-mask absolute inset-0 bg-accent/60"
                style={{ transform: "translate(calc(6px + var(--hero-x) * 0.25), calc(6px + var(--hero-offset-y)))" }}
              />
              <div className="portrait-enter arch-mask relative aspect-[3/4] overflow-hidden bg-surface shadow-[0_20px_45px_rgb(20_32_27/0.16)]">
                <HeroPortrait onReact={onReact} look={look} />
              </div>
            </div>

            <div className="hero-enter hero-enter-delay-4 mt-6 grid gap-4 rounded-xl border border-line bg-surface px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <p aria-live="polite" className="min-w-0">
                <span className="eyebrow mr-2 text-accent-strong">
                  {t.heroContextLabel}
                </span>
                <span key={contexts[contextIndex]} className="focus-change inline-block font-display text-lg font-bold">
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
                    className={`min-h-11 rounded-md px-4 text-sm font-bold transition-all active:scale-[0.97] ${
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

          <div className="hero-enter hero-enter-delay-3 order-3 mt-8 flex flex-wrap items-center gap-3 lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:mt-0">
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

        <div className="hero-enter hero-enter-delay-5 mt-14 grid gap-4 border-t border-line pt-8 lg:grid-cols-12 lg:items-center">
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
