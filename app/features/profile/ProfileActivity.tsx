import { Link } from "react-router";
import { Badge } from "~/components/ui/Badge";
import { formatDate } from "~/lib/http";
import type { ProfileData } from "~/services/profile.service";

export function ProfileActivity({
  questions,
  answers,
}: Pick<ProfileData, "questions" | "answers">) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="my-questions" className="card-surface p-6">
        <h2 id="my-questions" className="font-display text-xl font-semibold">
          Your questions
        </h2>
        {questions.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--color-muted)]">
            You have not asked anything yet.{" "}
            <Link to="/questions/new" className="font-semibold text-[var(--color-accent-hover)] hover:underline">
              Ask a question
            </Link>
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--color-line)]">
            {questions.map((q) => (
              <li key={q.id} className="py-3 first:pt-0 last:pb-0">
                <Link
                  to={`/questions/${q.id}`}
                  className="font-medium hover:text-[var(--color-accent-hover)] hover:underline"
                >
                  {q.title}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
                  <span>{formatDate(q.createdAt)}</span>
                  <span>·</span>
                  <span>{q.answerCount} answers</span>
                  {q.solvedAnswerId && <Badge tone="success">Solved</Badge>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="my-answers" className="card-surface p-6">
        <h2 id="my-answers" className="font-display text-xl font-semibold">
          Your answers
        </h2>
        {answers.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--color-muted)]">
            You have not answered any questions yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--color-line)]">
            {answers.map((a) => (
              <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                <Link
                  to={`/questions/${a.questionId}`}
                  className="font-medium hover:text-[var(--color-accent-hover)] hover:underline"
                >
                  {a.questionTitle}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm text-[var(--color-muted)]">{a.body}</p>
                <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-muted)]">
                  <span>{formatDate(a.createdAt)}</span>
                  {a.isAccepted && <Badge tone="success">Accepted</Badge>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
