type ProfileStatsProps = {
  stats: {
    questions: number;
    answers: number;
    acceptedAnswers: number;
    solvedQuestions: number;
  };
};

const items = [
  { key: "questions", label: "Questions" },
  { key: "answers", label: "Answers" },
  { key: "acceptedAnswers", label: "Accepted answers" },
  { key: "solvedQuestions", label: "Solved questions" },
] as const;

const cellClasses = [
  "py-5 pr-4 sm:pr-5",
  "border-l border-line py-5 pl-4 sm:pl-5",
  "border-t border-line py-5 pr-4 sm:border-t-0 sm:border-l sm:pr-5 sm:pl-5",
  "border-t border-l border-line py-5 pl-4 sm:border-t-0 sm:pl-5",
] as const;

export function ProfileStats({ stats }: ProfileStatsProps) {
  return (
    <section
      aria-label="Your stats"
      className="grid grid-cols-2 border-y border-line sm:grid-cols-4"
    >
      {items.map(({ key, label }, index) => (
        <div key={key} className={cellClasses[index]}>
          <p className="font-display text-3xl font-semibold tabular-nums">
            {stats[key]}
          </p>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-wide text-muted">
            {label}
          </p>
        </div>
      ))}
    </section>
  );
}
