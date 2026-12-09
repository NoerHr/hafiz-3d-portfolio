"use client";

import { useLang } from "@/components/LangProvider";
import SectionHeading from "@/components/SectionHeading";

export default function ChatSection() {
  const { t } = useLang();
  return (
    <section id="chat" className="py-24 lg:py-36">
      <div className="section-shell">
        <SectionHeading index="04 / Chat" title={t.chatHeading} />
        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          <div data-reveal="row" className="lg:col-span-7">
            <p className="eyebrow text-accent-strong">{t.chatStatus}</p>
            <p className="mt-5 max-w-2xl text-xl leading-relaxed text-ink/85">
              {t.chatBody}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="mailto:rzhafiz.n@gmail.com" className="btn-primary">
                {t.chatEmail}
              </a>
              <a
                href="https://github.com/NoerHr"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                {t.chatGithub}
              </a>
            </div>
          </div>
          <aside
            data-reveal="wipe"
            className="border-l-2 border-accent bg-surface p-6 lg:col-span-5 lg:p-8"
          >
            <p className="eyebrow text-accent-strong">Direct route</p>
            <a
              href="mailto:rzhafiz.n@gmail.com"
              className="mt-4 flex min-h-11 items-center whitespace-nowrap font-display text-[clamp(1.05rem,5.6vw,1.875rem)] font-semibold leading-tight tracking-[-0.03em] text-ink transition-colors hover:text-accent-strong"
            >
              rzhafiz.n@gmail.com
            </a>
            <p className="mt-4 leading-relaxed text-muted">
              Bekasi, Indonesia. Remote collaboration welcome.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
