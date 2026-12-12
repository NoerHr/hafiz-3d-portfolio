"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LangProvider } from "@/components/LangProvider";
import { setLenis } from "@/lib/scroll";
import Nav from "@/components/Nav";
import Hero from "@/components/hero/Hero";
import About from "@/components/About";
import Works from "@/components/Works";
import Playground from "@/components/Playground";
import ChatSection from "@/components/ChatSection";
import Footer from "@/components/Footer";

/**
 * Motion is choreographed by content type: headings wipe in, ledger rows
 * slide from the index edge, rules draw across, and supporting copy rises
 * once. Nothing loops for decoration.
 */
export default function Home() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.09 });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        const kind = el.dataset.reveal;
        const delay = Number(el.dataset.delay ?? 0);
        const from: gsap.TweenVars =
          kind === "line"
            ? { scaleX: 0, transformOrigin: "left center" }
            : kind === "wipe"
              ? { clipPath: "inset(0 100% 0 0)", opacity: 0.35 }
              : kind === "scale"
                ? { scale: 0.96, y: 16, opacity: 0 }
                : kind === "row"
                  ? { x: -28, opacity: 0 }
                  : { y: 28, opacity: 0 };
        const to: gsap.TweenVars =
          kind === "line"
            ? { scaleX: 1 }
            : kind === "wipe"
              ? { clipPath: "inset(0 0% 0 0)", opacity: 1 }
              : kind === "scale"
                ? { scale: 1, y: 0, opacity: 1 }
                : kind === "row"
                  ? { x: 0, opacity: 1 }
                  : { y: 0, opacity: 1 };

        gsap.fromTo(el, from, {
          ...to,
          delay,
          duration: kind === "line" ? 0.9 : kind === "wipe" ? 0.85 : 0.75,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      /* Timeline chronology line draws with scroll. */
      gsap.utils.toArray<HTMLElement>("[data-timeline-line]").forEach((el) => {
        gsap.fromTo(el, { scaleY: 0 }, {
          scaleY: 1, ease: "none",
          scrollTrigger: { trigger: el.parentElement, start: "top 75%", end: "bottom 55%", scrub: 0.5 },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        const amount = Number(el.dataset.parallax ?? 24);
        gsap.fromTo(
          el,
          { y: amount },
          {
            y: -amount,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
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
