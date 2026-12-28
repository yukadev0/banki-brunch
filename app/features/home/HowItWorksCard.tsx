const steps = [
  "Ask a clear question with a bit of context.",
  "Answer others and vote up helpful replies.",
  "Mark the answer that solved it.",
];

export function HowItWorksCard() {
  return (
    <div className="card-surface p-5">
      <h3 className="font-display text-base font-semibold">How it works</h3>
      <ol className="mt-3 space-y-3 text-sm text-[var(--color-muted)]">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-xs font-semibold text-[var(--color-accent-hover)]">
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}
