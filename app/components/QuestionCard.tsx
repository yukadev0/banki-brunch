import { Link } from "react-router";
import { CheckCircle2, MessageSquare, ThumbsUp } from "lucide-react";
import { Badge } from "~/components/ui/Badge";
import { formatDate } from "~/lib/http";
import type { QuestionListItem } from "~/repositories/question/types";

export function QuestionCard({ question }: { question: QuestionListItem }) {
  return (
    <article className="card-surface p-5 transition-colors hover:border-[var(--color-accent)]">
      <div className="flex items-start justify-between gap-3">
        <Link
          to={`/questions/${question.id}`}
          className="font-display text-lg font-semibold leading-snug hover:text-[var(--color-accent-hover)]"
        >
          {question.title}
        </Link>
        {question.solvedAnswerId && (
          <Badge tone="success" className="shrink-0">
            <CheckCircle2 size={12} strokeWidth={2} className="mr-1" aria-hidden="true" />
            Solved
          </Badge>
        )}
      </div>

      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--color-muted)]">
        {question.body}
      </p>

      {question.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {question.tags.map((name) => (
            <Link key={name} to={`/?tag=${encodeURIComponent(name.toLowerCase())}`}>
              <Badge>#{name}</Badge>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-line)] pt-3 text-xs text-[var(--color-muted)]">
        <span>
          Asked by <strong className="font-medium text-[var(--color-fg)]">{question.authorName}</strong>
          {" · "}
          {formatDate(question.createdAt)}
        </span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1" title="Votes">
            <ThumbsUp size={14} strokeWidth={1.75} aria-hidden="true" />
            {question.voteScore}
          </span>
          <span className="inline-flex items-center gap-1" title="Answers">
            <MessageSquare size={14} strokeWidth={1.75} aria-hidden="true" />
            {question.answerCount}
          </span>
        </div>
      </div>
    </article>
  );
}
