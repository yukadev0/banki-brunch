import { Link } from "react-router";
import { Badge } from "~/components/ui/Badge";
import { formatDate } from "~/lib/http";
import { routes } from "~/lib/routes";
import type { ProfileData } from "~/services/profile.service";

type ProfileQuestionListProps = {
  questions: ProfileData["questions"];
};

export function ProfileQuestionList({ questions }: ProfileQuestionListProps) {
  return (
    <section aria-labelledby="my-questions" className="border-t-2 border-rule pt-4">
      <h2 id="my-questions" className="font-display text-xl font-semibold">
        Your questions
      </h2>
      {questions.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          You have not asked anything yet.{" "}
          <Link
            to={routes.questions.new}
            className="font-medium text-accent hover:underline"
          >
            Ask a question
          </Link>
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-b border-line">
          {questions.map((q) => (
            <li key={q.id} className="py-4">
              <Link
                to={routes.questions.detail(q.id)}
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
  );
}
