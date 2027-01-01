import { Link } from "react-router";
import { routes } from "~/lib/routes";
import type { QuestionDetail } from "~/repositories/question/types";

export function QuestionMetaPanel({ question }: { question: QuestionDetail }) {
  return (
    <aside
      className="border-t-2 border-rule pt-4 lg:border-t-0 lg:pt-0"
      aria-label="Question details"
    >
      <div className="lg:border-l lg:border-line lg:pl-6">
        <h3 className="font-display text-base font-semibold">
          About this question
        </h3>
        <dl className="mt-4 divide-y divide-line text-xs">
          <div className="flex justify-between gap-2 py-2.5">
            <dt className="text-muted">Author</dt>
            <dd className="font-medium text-fg">
              <Link
                to={routes.users.detail(question.authorId)}
                className="underline-offset-4 hover:text-accent hover:underline"
              >
                {question.authorName}
              </Link>
            </dd>
          </div>
          <div className="flex justify-between gap-2 py-2.5">
            <dt className="text-muted">Answers</dt>
            <dd className="font-mono text-fg">{question.answerCount}</dd>
          </div>
          <div className="flex justify-between gap-2 py-2.5">
            <dt className="text-muted">Score</dt>
            <dd className="font-mono text-fg">{question.voteScore}</dd>
          </div>
          <div className="flex justify-between gap-2 py-2.5">
            <dt className="text-muted">Status</dt>
            <dd className="font-medium text-fg">
              {question.solvedAnswerId ? "Solved" : "Open"}
            </dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
