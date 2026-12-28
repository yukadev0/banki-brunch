import { CheckCircle2, CircleHelp, MessageSquare } from "lucide-react";

type ProfileStatsProps = {
  stats: {
    questions: number;
    answers: number;
    acceptedAnswers: number;
    solvedQuestions: number;
  };
};

const items = [
  { key: "questions", label: "Questions", icon: CircleHelp },
  { key: "answers", label: "Answers", icon: MessageSquare },
  { key: "acceptedAnswers", label: "Accepted answers", icon: CheckCircle2 },
  { key: "solvedQuestions", label: "Solved questions", icon: CheckCircle2 },
] as const;

export function ProfileStats({ stats }: ProfileStatsProps) {
  return (
    <section aria-label="Your stats" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ key, label, icon: Icon }) => (
        <div key={key} className="card-surface p-5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
            <Icon size={15} aria-hidden="true" className="text-[var(--color-accent)]" />
            {label}
          </div>
          <p className="mt-2 font-display text-3xl font-bold">{stats[key]}</p>
        </div>
      ))}
    </section>
  );
}
