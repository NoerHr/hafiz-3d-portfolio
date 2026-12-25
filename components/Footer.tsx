"use client";

import { useLang } from "@/components/LangProvider";
import SectionHeading from "@/components/SectionHeading";
import { scrollToSection } from "@/lib/scroll";

const CONTACTS = [
  {
    label: "Email",
    value: "rzhafiz.n@gmail.com",
    href: "mailto:rzhafiz.n@gmail.com",
    external: false,
  },
  {
    label: "GitHub",
    value: "github.com/NoerHr",
    href: "https://github.com/NoerHr",
    external: true,
  },
  {
    label: "LinkedIn",
    value: "linkedin.com/in/hafiznrizki",
    href: "https://www.linkedin.com/in/hafiznrizki",
    external: true,
  },
] as const;

const EXPLORE = [
  { id: "about", key: "navAbout" },
  { id: "works", key: "navWorks" },
  { id: "playground", key: "navPlayground" },
  { id: "chat", key: "navChat" },
] as const;

export default function Footer() {
  const { t } = useLang();
  return (
    <footer id="contact" className="overflow-hidden bg-pine-deep pb-10 pt-24 text-paper lg:pt-36">
      <div className="section-shell">
        <SectionHeading
          index="05 / Contact"
          title={t.footerHeading}
          intro={t.footerNote}
          inverse
        />

        {/* Large Brand footer (25 Dec 2026, pola referensi @kaveen.xz +
            Nami): kolom Explore/Find me dan CTA di atas, nama raksasa
            sebagai penutup yang diingat, bar bawah untuk copyright.
            Forest + terracotta dari palet sendiri, bukan hitam generik. */}
        <div className="mt-14 grid gap-12 border-t border-paper/25 pt-12 md:grid-cols-[1fr_1.4fr_auto]">
          <nav aria-label={t.footerExplore}>
            <p className="eyebrow text-[#f0a37f]">{t.footerExplore}</p>
            <ul className="mt-4">
              {EXPLORE.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    className="flex min-h-11 min-w-11 items-center font-grotesk text-lg font-bold text-paper/85 transition-colors hover:text-paper"
                  >
                    {t[link.key]}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="eyebrow text-[#f0a37f]">{t.footerFindMe}</p>
            <ul className="mt-4">
              {CONTACTS.map((contact, index) => (
                <li key={contact.label}>
                  <a
                    href={contact.href}
                    target={contact.external ? "_blank" : undefined}
                    rel={contact.external ? "noopener noreferrer" : undefined}
                    data-reveal="row"
                    data-delay={index * 0.05}
                    className="group flex min-h-11 items-baseline gap-x-3 py-1"
                  >
                    <span className="eyebrow w-20 shrink-0 text-paper/60">
                      {contact.label}
                    </span>
                    <span className="contact-row-value whitespace-nowrap font-display text-lg font-bold leading-tight tracking-[-0.02em] xl:text-xl">
                      {contact.value}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:justify-self-end">
            <a
              href="mailto:rzhafiz.n@gmail.com"
              className="inline-flex min-h-12 items-center rounded-full bg-paper px-6 font-grotesk text-base font-bold text-pine-deep transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
            >
              {t.footerLetsTalk} <span aria-hidden className="ml-2">↗</span>
            </a>
            <p className="mt-5 max-w-56 text-sm font-medium leading-relaxed text-paper/70">
              {t.footerRole}
            </p>
          </div>
        </div>

        <p
          aria-hidden
          data-reveal="wipe"
          className="mt-16 select-none whitespace-nowrap font-display font-bold leading-[0.85] tracking-[-0.03em] text-paper"
          style={{ fontSize: "clamp(4.5rem, 20vw, 17rem)" }}
        >
          HAFIZ<span className="text-accent">.</span>
        </p>
        <span className="sr-only">Hafiz Nur Rizki</span>

        <div className="mt-10 grid items-center gap-4 border-t border-paper/25 pt-6 text-sm font-bold text-paper/70 sm:grid-cols-[1fr_auto_1fr]">
          <p>© 2026 Hafiz Nur Rizki</p>
          <p className="sm:text-center">{t.footerCredit}</p>
          <button
            type="button"
            onClick={() => scrollToSection("top")}
            className="flex min-h-11 items-center gap-2 justify-self-start text-paper/85 transition-colors hover:text-paper sm:justify-self-end"
          >
            {t.footerBackToTop} <span aria-hidden>↑</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
