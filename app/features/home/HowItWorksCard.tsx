const steps = [
  "Ask a clear question with a bit of context.",
  "Answer others and vote up helpful replies.",
  "Mark the answer that solved it.",
];

export function HowItWorksCard() {
  return (
    <div className="border-t border-line pt-5">
      <h3 className="font-display text-lg font-semibold">How it works</h3>
      <ol className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3">
            <span className="font-mono text-xs leading-6 text-accent">
              0{index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
