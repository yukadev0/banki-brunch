import type { QuestionDetail } from "~/repositories/question/types";

export function QuestionMetaPanel({ question }: { question: QuestionDetail }) {
  return (
    <aside className="space-y-4" aria-label="Question details">
      <div className="card-surface p-5">
        <h3 className="font-display text-base font-semibold">About this question</h3>
        <dl className="mt-3 space-y-2 text-xs text-[var(--color-muted)]">
          <div className="flex justify-between gap-2">
            <dt>Author</dt>
            <dd className="font-medium text-[var(--color-fg)]">{question.authorName}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Answers</dt>
            <dd className="font-medium text-[var(--color-fg)]">{question.answerCount}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Score</dt>
            <dd className="font-medium text-[var(--color-fg)]">{question.voteScore}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Status</dt>
            <dd className="font-medium text-[var(--color-fg)]">
              {question.solvedAnswerId ? "Solved" : "Open"}
            </dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
