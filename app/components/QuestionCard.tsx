import { Link } from "react-router";
import { formatDate } from "~/lib/http";
import { routes, withSearch } from "~/lib/routes";
import type { QuestionListItem } from "~/repositories/question/types";

export function QuestionCard({ question }: { question: QuestionListItem }) {
  return (
    <article className="py-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-xs text-muted">
        {question.tags.map((name) => (
          <Link
            key={name}
            to={withSearch(routes.home, { tag: name.toLowerCase() })}
            className="underline-offset-4 hover:text-accent hover:underline"
          >
            #{name}
          </Link>
        ))}
        {question.solvedAnswerId && (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 bg-success" />
            <span className="text-success">Solved</span>
          </span>
        )}
      </div>

      <h3 className="mt-2 font-display text-xl font-semibold leading-snug tracking-[-0.01em] sm:text-[22px]">
        <Link
          to={routes.questions.detail(question.id)}
          className="underline-offset-4 transition-colors hover:text-accent hover:underline"
        >
          {question.title}
        </Link>
      </h3>

      <p className="mt-2 line-clamp-2 max-w-[68ch] text-sm leading-relaxed text-muted">
        {question.body}
      </p>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <p>
          Asked by{" "}
          <Link
            to={routes.users.detail(question.authorId)}
            className="font-medium text-fg underline-offset-4 hover:text-accent hover:underline"
          >
            {question.authorName}
          </Link>
          {" · "}
          {formatDate(question.createdAt)}
        </p>
        <p className="font-mono text-[11px]">
          {question.voteScore} {question.voteScore === 1 ? "vote" : "votes"}
          {" · "}
          {question.answerCount} {question.answerCount === 1 ? "answer" : "answers"}
        </p>
      </div>
    </article>
  );
}
