"use client";

import { useLang } from "@/components/LangProvider";

export default function Footer() {
  const { t } = useLang();
  return (
    <footer id="contact" className="bg-ground px-6 pb-10 pt-24 lg:px-12 lg:pt-32">
      <div className="mx-auto max-w-7xl">
        <h2
          data-reveal
          className="border-b border-white/10 pb-6 font-display text-3xl text-offwhite sm:text-4xl"
        >
          <span className="mr-3 font-mono text-sm font-bold text-spider">
            05
          </span>
          {t.footerHeading}
        </h2>
        <p data-reveal className="mt-3 max-w-2xl text-base text-muted">
          {t.footerNote}
        </p>
        <div data-reveal className="mt-8 grid gap-4 sm:grid-cols-3">
          <a
            href="mailto:rzhafiz.n@gmail.com"
            className="flex min-h-14 flex-col justify-center rounded-2xl border border-white/10 bg-navy-card px-5 py-4 transition-colors hover:border-amber/60"
          >
            <span className="text-xs font-bold tracking-widest text-amber-text">
              EMAIL
            </span>
            <span className="mt-1 break-all text-base font-semibold text-offwhite">
              rzhafiz.n@gmail.com
            </span>
          </a>
          <a
            href="https://github.com/NoerHr"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 flex-col justify-center rounded-2xl border border-white/10 bg-navy-card px-5 py-4 transition-colors hover:border-amber/60"
          >
            <span className="text-xs font-bold tracking-widest text-amber-text">
              GITHUB
            </span>
            <span className="mt-1 text-base font-semibold text-offwhite">
              github.com/NoerHr ↗
            </span>
          </a>
          <a
            href="https://www.linkedin.com/in/hafiznrizki"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 flex-col justify-center rounded-2xl border border-white/10 bg-navy-card px-5 py-4 transition-colors hover:border-amber/60"
          >
            <span className="text-xs font-bold tracking-widest text-amber-text">
              LINKEDIN
            </span>
            <span className="mt-1 text-base font-semibold text-offwhite">
              linkedin.com/in/hafiznrizki ↗
            </span>
          </a>
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-sm text-muted sm:flex-row sm:items-center">
          <p>© 2026 Hafiz Nur Rizki — Bekasi, Indonesia</p>
          <p>{t.footerCredit}</p>
        </div>
      </div>
    </footer>
  );
}
