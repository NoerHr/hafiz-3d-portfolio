"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { useTheme } from "@/components/ThemeProvider";
import {
  blip,
  ensureAudio,
  isMuted,
  setMuted,
} from "@/components/game/gameAudio";
import { scrollToSection } from "@/lib/scroll";

const LINKS = [
  { id: "about", key: "navAbout" },
  { id: "works", key: "navWorks" },
  { id: "playground", key: "navPlayground" },
  { id: "chat", key: "navChat" },
  { id: "contact", key: "navContact" },
] as const;

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export default function Nav() {
  const { lang, t, setLang } = useLang();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("top");
  const [soundOn, setSoundOnState] = useState(false);
  const [progress, setProgress] = useState(0);
  /* Sliding active underline: one indicator measured from the active
     link, so moving between sections reads as travel, not blink. */
  const linksRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ x: 0, w: 0, on: false });
  useEffect(() => {
    const measure = () => {
      const wrap = linksRef.current;
      if (!wrap) return;
      const el = wrap.querySelector<HTMLElement>(`[data-nav-id="${active}"]`);
      if (!el) { setIndicator((v) => ({ ...v, on: false })); return; }
      setIndicator({ x: el.offsetLeft + 12, w: el.offsetWidth - 24, on: true });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active, lang]);

  useEffect(() => {
    setSoundOnState(!isMuted());

    const update = () => {
      setScrolled(window.scrollY > 24);

      /* Reading progress: fraction of the page scrolled, shown as a
         3px accent rule under the nav. It answers "how far am I"
         without adding another element to the page. */
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);

      const ids = ["top", ...LINKS.map((link) => link.id)];
      const marker = window.scrollY + window.innerHeight * 0.38;
      let current = "top";

      ids.forEach((id) => {
        const element = document.getElementById(id);
        if (!element) return;
        const top = element.getBoundingClientRect().top + window.scrollY;
        if (top <= marker) current = id;
      });

      const nearBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 4;
      setActive(nearBottom ? "contact" : current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOnState(next);
    setMuted(!next);
    if (next) {
      ensureAudio();
      blip();
    }
  };

  const go = (id: string) => {
    setOpen(false);
    setActive(id);
    scrollToSection(id);
  };

  const onCover = false;
  const iconBtn = `flex min-h-11 min-w-11 items-center justify-center transition-all hover:text-accent-strong active:scale-90 ${
    onCover ? "text-paper/85" : "text-ink/75"
  }`;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow] duration-300 ${
        scrolled || open
          ? "border-b border-line bg-canvas/95 text-ink shadow-[0_10px_30px_rgb(23_32_29/0.08)] backdrop-blur"
          : "border-b border-transparent bg-transparent text-ink"
      }`}
    >
      <nav
        className="section-shell flex h-16 items-center justify-between gap-4"
        aria-label="Main"
      >
        <div
          aria-hidden
          className="scroll-progress"
          style={{ transform: `scaleX(${progress})` }}
        />
        <button
          type="button"
          onClick={() => go("top")}
          className="flex min-h-11 min-w-11 items-center gap-3 text-left"
          aria-label="Hafiz Nur Rizki, back to top"
        >
          <span className="font-display text-xl font-bold tracking-[-0.02em]">
            Hafiz Nur Rizki
          </span>
        </button>

        <div ref={linksRef} className="relative hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => go(link.id)}
              data-nav-id={link.id}
              aria-current={active === link.id ? "true" : undefined}
              className={`relative min-h-11 px-3 font-grotesk text-sm font-bold transition-colors ${
                onCover
                  ? active === link.id
                    ? "text-paper"
                    : "text-paper/65 hover:text-paper"
                  : active === link.id
                    ? "text-ink"
                    : "text-muted hover:text-ink"
              }`}
            >
              {t[link.key]}
            </button>
          ))}
          <span
            aria-hidden
            className="nav-indicator pointer-events-none absolute bottom-1 left-0 h-0.5 bg-accent"
            style={{
              width: indicator.w,
              opacity: indicator.on ? 1 : 0,
              transform: `translateX(${indicator.x}px)`,
            }}
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundOn}
            aria-label={`${t.soundLabel} (${soundOn ? "on" : t.soundOffNote})`}
            title={`${t.soundLabel}: ${soundOn ? "on" : t.soundOffNote}`}
            className={`${iconBtn} hidden sm:flex`}
          >
            <span key={soundOn ? "on" : "off"} className="icon-swap">
            {soundOn ? (
              <Icon>
                <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M18.5 5.5a9 9 0 0 1 0 13" />
              </Icon>
            ) : (
              <Icon>
                <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                <path d="m22 9-6 6M16 9l6 6" />
              </Icon>
            )}
            </span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={theme === "dark"}
            aria-label={`${t.themeLabel}: ${theme === "dark" ? t.themeDark : t.themeLight}`}
            title={`${t.themeLabel}: ${theme === "dark" ? t.themeLight : t.themeDark}`}
            className={`${iconBtn} hidden sm:flex`}
          >
            <span key={theme} className="icon-swap">
            {theme === "dark" ? (
              <Icon>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" />
              </Icon>
            ) : (
              <Icon>
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </Icon>
            )}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "id" : "en")}
            aria-label={`${t.langLabel}: ${lang === "en" ? "English" : "Bahasa Indonesia"}`}
            className={`flex min-h-11 min-w-11 items-center justify-center px-2 font-grotesk text-sm font-extrabold transition-colors hover:text-accent-strong active:scale-90 ${
              onCover ? "text-paper/85" : "text-ink/75"
            }`}
          >
            <span key={lang} className="icon-swap">
              {lang === "en" ? "EN" : "ID"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={open ? t.navCloseMenu : t.navMenu}
            className={`${iconBtn} lg:hidden`}
          >
            {open ? (
              <Icon><path d="M18 6 6 18M6 6l12 12" /></Icon>
            ) : (
              <Icon><path d="M4 7h16M4 12h16M4 17h16" /></Icon>
            )}
          </button>
        </div>
      </nav>

      <div
        className={`grid overflow-hidden border-line bg-canvas transition-[grid-template-rows,border-color] duration-300 lg:hidden ${
          open ? "grid-rows-[1fr] border-t" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0">
          <div className="section-shell py-3">
            {LINKS.map((link, index) => (
              <button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                style={{ transitionDelay: open ? `${index * 45}ms` : "0ms" }}
                className={`flex min-h-12 w-full items-center border-b border-line py-3 text-left text-base font-bold transition-all duration-300 last:border-b-0 ${
                  open ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"
                }`}
              >
                <span>{t[link.key]}</span>
              </button>
            ))}
            <div className="flex gap-2 py-3 sm:hidden">
              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={theme === "dark"}
                className="min-h-11 flex-1 border border-line px-3 text-sm font-bold"
              >
                {t.themeLabel}: {theme === "dark" ? t.themeDark : t.themeLight}
              </button>
              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={soundOn}
                className="min-h-11 flex-1 border border-line px-3 text-sm font-bold"
              >
                {t.soundLabel}: {soundOn ? "on" : t.soundOffNote}
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
