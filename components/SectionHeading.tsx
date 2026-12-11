export default function SectionHeading({
  index,
  title,
  intro,
  action,
  inverse = false,
}: {
  index: string;
  title: string;
  intro?: string;
  action?: React.ReactNode;
  inverse?: boolean;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-8">
        <p
          data-reveal="row"
          className={`eyebrow flex items-center gap-4 ${
            inverse ? "text-[#f0a37f]" : "text-accent-strong"
          }`}
        >
          <span aria-hidden className="h-px w-12 bg-current" />
          {index}
        </p>
        <h2
          data-reveal="wipe"
          className={`mt-5 max-w-4xl font-display text-[2.5rem] font-bold leading-[1.05] tracking-[-0.04em] sm:text-5xl ${
            inverse ? "text-paper" : "text-ink"
          }`}
        >
          {title}
        </h2>
      </div>
      <div className="lg:col-span-4 lg:pb-2">
        {intro && (
          <p
            data-reveal="rise"
            className={`max-w-md text-base leading-relaxed lg:ml-auto ${
              inverse ? "text-paper/78" : "text-muted"
            }`}
          >
            {intro}
          </p>
        )}
        {action && <div className="mt-4 lg:text-right">{action}</div>}
      </div>
      <div
        data-reveal="line"
        aria-hidden
        className={`h-px lg:col-span-12 ${
          inverse ? "bg-paper/25" : "bg-line"
        }`}
      />
    </div>
  );
}
