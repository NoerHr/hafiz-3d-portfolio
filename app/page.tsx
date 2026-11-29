"use client";

import { useEffect, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LangProvider, useLang } from "@/components/LangProvider";
import { setLenis } from "@/lib/scroll";
import Nav from "@/components/Nav";
import Hero from "@/components/hero/Hero";
import About from "@/components/About";
import Works from "@/components/Works";
import Playground from "@/components/Playground";
import ChatSection from "@/components/ChatSection";
import Footer from "@/components/Footer";

function Loader({ onSkip }: { onSkip: () => void }) {
  const { t } = useLang();
  return (
    <div
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-6 bg-navy-deep"
      role="status"
      aria-label={t.loaderText}
    >
      <svg width="220" height="120" viewBox="0 0 220 120" aria-hidden>
        <path
          className="web-line"
          d="M10 110 L60 40 L110 100 L160 30 L210 110"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
        />
        <circle cx="110" cy="60" r="10" fill="#c8102e" />
      </svg>
      <p className="font-display text-xl tracking-widest text-offwhite">
        HAFIZ
      </p>
      <p className="text-sm text-muted">{t.loaderText}</p>
      <button
        type="button"
        onClick={onSkip}
        className="flex min-h-12 items-center rounded-full border-2 border-white/25 px-6 text-base font-bold text-offwhite hover:bg-white/10"
      >
        {t.loaderSkip}
      </button>
    </div>
  );
}

export default function Home() {
  const [loading, setLoading] = useState(true);

  // Intro loader: max 1.2s, skippable (SPEC.md §2)
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  // Lenis smooth scroll + GSAP section reveals (skipped on reduced motion)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const lenis = new Lenis({ lerp: 0.1 });
    setLenis(lenis);
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 88%" },
          },
        );
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      setLenis(null);
      ctx.revert();
    };
  }, []);

  return (
    <LangProvider>
      {loading && <Loader onSkip={() => setLoading(false)} />}
      <Nav />
      <main>
        <Hero />
        <About />
        <Works />
        <Playground />
        <ChatSection />
      </main>
      <Footer />
    </LangProvider>
  );
}
