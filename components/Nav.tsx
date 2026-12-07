"use client";

import { useEffect, useState } from "react";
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

/**
 * Nav — dark, always (7 Des 2026, hafiz: the white bar was the ugliest
 * part of the redesign). The header is NOT themed: it hardcodes the
 * hero's flat #0B0B0F so it blends with the dark hero in BOTH themes
 * (the old version used theme tokens — bg-ground/text-offwhite — which
 * flip to off-white/navy in light mode and produced the white bar).
 * Slim (64px) ala Blocksy Persona: logo left, 13px links, one red CTA
 * pill right. No emoji anywhere — minimal inline SVG icons (stroke,
 * currentColor). Sound / theme / language features are unchanged,
 * only restyled. Mobile menu is dark too.
 */

function Icon({
  d,
  label,
}: {
  d: React.ReactNode;
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden={label ? undefined : true}
    >
      {d}
    </svg>
  );
}

export default function Nav() {
  const { lang, t, setLang } = useLang();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);

  // Sound: shared mute state with the game (gameAudio.ts, same
  // localStorage key "hafiz-3d-portfolio:game-muted"). Starts muted
  // (SPEC.md §9: default off on mobile). Synced in an effect so the
  // server render never mismatches the stored value on hydration.
  const [soundOn, setSoundOnState] = useState(false);
  useEffect(() => {
    setSoundOnState(!isMuted());
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOnState(next);
    setMuted(!next); // also stops the game engine hum when muting
    if (next) {
      ensureAudio(); // user gesture — unlocks the AudioContext
      blip(); // soft confirmation blip (SPEC.md §9)
    }
  };

  const go = (id: string) => {
    setOpen(false);
    scrollToSection(id);
  };

  // Dark tokens, hardcoded (never the theme variables): the header must
  // stay #0B0B0F in both themes.
  const iconBtn =
    "flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[rgba(255,255,255,0.15)] text-[#f5f5f2]/85 transition-colors hover:bg-[rgba(255,255,255,0.1)] hover:text-[#f5f5f2]";

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[rgba(255,255,255,0.1)] bg-[rgba(11,11,15,0.85)] backdrop-blur-md">
      <nav
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-12"
        aria-label="Main"
      >
        <button
          type="button"
          onClick={() => go("top")}
          className="flex min-h-11 items-center gap-2"
          aria-label="Hafiz Nur Rizki — back to top"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#c8102e] font-display text-base text-[#f5f5f2]">
            H.
          </span>
          <span className="font-display text-sm tracking-wide text-[#f5f5f2]">
            HAFIZ
          </span>
        </button>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => go(l.id)}
              className="min-h-11 rounded-full px-3 text-[13px] font-medium text-[#f5f5f2]/85 transition-colors hover:bg-[rgba(255,255,255,0.1)] hover:text-[#f5f5f2]"
            >
              {t[l.key]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundOn}
            aria-label={`${t.soundLabel} (${soundOn ? "on" : t.soundOffNote})`}
            title={`${t.soundLabel} — ${t.soundOffNote}`}
            className={iconBtn}
          >
            {soundOn ? (
              <Icon
                d={
                  <>
                    <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </>
                }
              />
            ) : (
              <Icon
                d={
                  <>
                    <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                    <line x1="22" x2="16" y1="9" y2="15" />
                    <line x1="16" x2="22" y1="9" y2="15" />
                  </>
                }
              />
            )}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={theme === "light"}
            aria-label={`${t.themeLabel}: ${theme === "dark" ? t.themeDark : t.themeLight}`}
            title={`${t.themeLabel} — ${theme === "dark" ? t.themeLight : t.themeDark}`}
            className={iconBtn}
          >
            {theme === "dark" ? (
              <Icon
                d={
                  <>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2" />
                    <path d="M12 20v2" />
                    <path d="m4.93 4.93 1.41 1.41" />
                    <path d="m17.66 17.66 1.41 1.41" />
                    <path d="M2 12h2" />
                    <path d="M20 12h2" />
                    <path d="m6.34 17.66-1.41 1.41" />
                    <path d="m19.07 4.93-1.41 1.41" />
                  </>
                }
              />
            ) : (
              <Icon
                d={<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />}
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "id" : "en")}
            aria-label={`${t.langLabel}: ${lang === "en" ? "English" : "Bahasa Indonesia"}`}
            className="flex min-h-11 items-center rounded-full border border-[rgba(255,255,255,0.15)] px-3 text-sm font-semibold text-[#f5f5f2] transition-colors hover:bg-[rgba(255,255,255,0.1)]"
          >
            {lang === "en" ? "EN · ID" : "ID · EN"}
          </button>
          <button
            type="button"
            onClick={() => go("chat")}
            className="hidden min-h-11 items-center rounded-full bg-[#c8102e] px-5 text-sm font-bold text-white transition-transform hover:scale-[1.03] md:flex"
          >
            {t.heroCtaChat}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? t.navCloseMenu : t.navMenu}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[rgba(255,255,255,0.15)] text-[#f5f5f2] md:hidden"
          >
            {open ? (
              <Icon
                d={
                  <>
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </>
                }
              />
            ) : (
              <Icon
                d={
                  <>
                    <line x1="4" x2="20" y1="6" y2="6" />
                    <line x1="4" x2="20" y1="12" y2="12" />
                    <line x1="4" x2="20" y1="18" y2="18" />
                  </>
                }
              />
            )}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-[rgba(255,255,255,0.1)] bg-[#0b0b0f] px-6 py-2 md:hidden">
          {LINKS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => go(l.id)}
              className="block w-full rounded-lg px-3 py-3 text-left text-base font-medium text-[#f5f5f2] hover:bg-[rgba(255,255,255,0.1)]"
            >
              {t[l.key]}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
