"use client";

import { useLang } from "@/components/LangProvider";
import SectionHeading from "@/components/SectionHeading";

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

export default function Footer() {
  const { t } = useLang();
  return (
    <footer id="contact" className="bg-surface pb-10 pt-24 lg:pt-36">
      <div className="section-shell">
        <SectionHeading
          index="05 / Contact"
          title={t.footerHeading}
          intro={t.footerNote}
        />

        <div className="mt-12 border-t border-line">
          {CONTACTS.map((contact, index) => (
            <a
              key={contact.label}
              href={contact.href}
              target={contact.external ? "_blank" : undefined}
              rel={contact.external ? "noopener noreferrer" : undefined}
              data-reveal="row"
              data-delay={index * 0.05}
              className="project-row grid min-h-20 gap-2 border-b border-line px-2 py-5 sm:grid-cols-[10rem_1fr_auto] sm:items-center sm:px-4"
            >
              <span className="eyebrow text-accent-strong">
                {String(index + 1).padStart(2, "0")} / {contact.label}
              </span>
              <span className="whitespace-nowrap font-display text-[clamp(1.15rem,5.4vw,1.875rem)] font-semibold leading-tight tracking-[-0.03em]">
                {contact.value}
              </span>
              <span className="text-sm font-extrabold text-muted">
                {contact.external ? "Open profile" : "Write email"}
              </span>
            </a>
          ))}
        </div>

        <div className="mt-16 grid gap-4 border-t border-line pt-6 text-sm font-bold text-muted sm:grid-cols-3">
          <p>© 2026 Hafiz Nur Rizki</p>
          <p className="sm:text-center">Bekasi, Indonesia</p>
          <p className="sm:text-right">{t.footerCredit}</p>
        </div>
      </div>
    </footer>
  );
}
