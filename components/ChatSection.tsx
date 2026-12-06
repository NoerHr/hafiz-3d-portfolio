"use client";

import { useLang } from "@/components/LangProvider";

export default function ChatSection() {
  const { t } = useLang();
  return (
    <section id="chat" className="bg-ground px-6 py-24 lg:px-12 lg:py-32">
      <div className="mx-auto max-w-7xl">
        <h2
          data-reveal
          className="border-b border-white/10 pb-6 font-display text-3xl text-offwhite sm:text-4xl"
        >
          <span className="mr-3 font-mono text-sm font-bold text-spider">
            04
          </span>
          {t.chatHeading}
        </h2>
        <div data-reveal className="mt-6 max-w-3xl rounded-3xl border border-white/10 bg-navy-card p-6">
          <span className="inline-block rounded-full bg-amber px-3 py-1 text-xs font-bold tracking-widest text-on-accent">
            {t.chatBadge}
          </span>
          <p className="mt-4 text-base leading-relaxed text-offwhite/85">
            {t.chatBody}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              disabled
              aria-disabled="true"
              placeholder={t.chatPlaceholder}
              className="min-h-12 flex-1 rounded-full border border-white/15 bg-white/5 px-5 text-base text-offwhite/60 placeholder:text-offwhite/40"
            />
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="flex min-h-12 cursor-not-allowed items-center justify-center rounded-full bg-white/10 px-6 text-base font-bold text-offwhite/50"
            >
              {t.chatSend}
            </button>
          </div>
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="mt-3 flex min-h-12 cursor-not-allowed items-center rounded-full border border-white/15 px-6 text-base font-bold text-offwhite/50"
          >
            {t.chatLogin}
          </button>
        </div>
      </div>
    </section>
  );
}
