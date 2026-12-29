import { Link } from "react-router";
import { Badge } from "~/components/ui/Badge";
import { formatDate } from "~/lib/http";
import type { ProfileData } from "~/services/profile.service";

export function ProfileActivity({
  questions,
  answers,
}: Pick<ProfileData, "questions" | "answers">) {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section aria-labelledby="my-questions" className="border-t-2 border-rule pt-4">
        <h2 id="my-questions" className="font-display text-xl font-semibold">
          Your questions
        </h2>
        {questions.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            You have not asked anything yet.{" "}
            <Link to="/questions/new" className="font-medium text-accent hover:underline">
              Ask a question
            </Link>
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-b border-line">
            {questions.map((q) => (
              <li key={q.id} className="py-4">
                <Link
                  to={`/questions/${q.id}`}
                  className="font-display text-lg font-semibold leading-snug hover:text-accent"
                >
                  {q.title}
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted">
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

      <section aria-labelledby="my-answers" className="border-t-2 border-rule pt-4">
        <h2 id="my-answers" className="font-display text-xl font-semibold">
          Your answers
        </h2>
        {answers.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            You have not answered any questions yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-b border-line">
            {answers.map((a) => (
              <li key={a.id} className="py-4">
                <Link
                  to={`/questions/${a.questionId}`}
                  className="font-display text-base font-semibold leading-snug hover:text-accent"
                >
                  {a.questionTitle}
                </Link>
                <p className="mt-1.5 line-clamp-2 text-sm text-muted">{a.body}</p>
                <div className="mt-2 flex items-center gap-3 font-mono text-[11px] text-muted">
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
