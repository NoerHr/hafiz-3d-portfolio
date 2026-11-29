"use client";

import { useState } from "react";
import { useLang } from "@/components/LangProvider";
import { scrollToSection } from "@/lib/scroll";

const LINKS = [
  { id: "about", key: "navAbout" },
  { id: "works", key: "navWorks" },
  { id: "playground", key: "navPlayground" },
  { id: "chat", key: "navChat" },
  { id: "contact", key: "navContact" },
] as const;

export default function Nav() {
  const { lang, t, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  const go = (id: string) => {
    setOpen(false);
    scrollToSection(id);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-navy-deep/85 backdrop-blur-md">
      <nav
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6"
        aria-label="Main"
      >
        <button
          type="button"
          onClick={() => go("top")}
          className="flex min-h-11 items-center gap-2"
          aria-label="Hafiz Nur Rizki — back to top"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-red font-display text-lg text-offwhite">
            H.
          </span>
          <span className="font-display text-sm tracking-wide text-offwhite">
            HAFIZ
          </span>
        </button>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => go(l.id)}
              className="min-h-11 rounded-full px-3 text-sm font-medium text-offwhite/85 transition-colors hover:bg-white/10 hover:text-offwhite"
            >
              {t[l.key]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-pressed={soundOn}
            aria-label={`${t.soundLabel} (${soundOn ? "on" : t.soundOffNote})`}
            title={`${t.soundLabel} — ${t.soundOffNote}`}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/15 px-2 text-sm text-offwhite/85 transition-colors hover:bg-white/10"
          >
            {soundOn ? "🔊" : "🔇"}
          </button>
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "id" : "en")}
            aria-label={`${t.langLabel}: ${lang === "en" ? "English" : "Bahasa Indonesia"}`}
            className="flex min-h-11 items-center rounded-full border border-white/15 px-3 text-sm font-semibold text-offwhite transition-colors hover:bg-white/10"
          >
            {lang === "en" ? "EN · ID" : "ID · EN"}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? t.navCloseMenu : t.navMenu}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/15 text-offwhite md:hidden"
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-white/10 bg-navy-deep px-4 py-2 md:hidden">
          {LINKS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => go(l.id)}
              className="block w-full rounded-lg px-3 py-3 text-left text-base font-medium text-offwhite hover:bg-white/10"
            >
              {t[l.key]}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
