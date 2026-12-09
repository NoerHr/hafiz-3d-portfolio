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
    <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-8">
        <p
          data-reveal="row"
          className={`eyebrow ${inverse ? "text-[#f0a37f]" : "text-accent-strong"}`}
        >
          {index}
        </p>
        <h2
          data-reveal="wipe"
          className={`mt-3 max-w-3xl font-display text-4xl font-semibold leading-[1.02] tracking-[-0.025em] sm:text-5xl lg:text-6xl ${
            inverse ? "text-[#f3efe4]" : "text-ink"
          }`}
        >
          {title}
        </h2>
      </div>
      <div className="lg:col-span-4">
        {intro && (
          <p
            data-reveal="rise"
            className={`max-w-md text-base leading-relaxed lg:ml-auto ${
              inverse ? "text-[#d8e2d8]" : "text-muted"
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
          inverse ? "bg-[#f3efe4]/25" : "bg-line"
        }`}
      />
    </div>
  );
}
