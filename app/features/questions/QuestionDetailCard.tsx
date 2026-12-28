import { Form, Link } from "react-router";
import { CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { Badge } from "~/components/ui/Badge";
import { VoteControl } from "~/components/VoteControl";
import { formatDate } from "~/lib/http";
import type { QuestionDetail } from "~/repositories/question/types";
import { TagLink } from "~/features/tags/TagLink";

type QuestionDetailCardProps = {
  question: QuestionDetail;
  viewerVote: -1 | 0 | 1;
  signedIn: boolean;
  canEdit: boolean;
};

export function QuestionDetailCard({
  question,
  viewerVote,
  signedIn,
  canEdit,
}: QuestionDetailCardProps) {
  return (
    <article className="card-surface mt-4 p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <VoteControl
          targetType="question"
          targetId={question.id}
          score={question.voteScore}
          viewerVote={viewerVote}
          signedIn={signedIn}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {question.solvedAnswerId && (
              <Badge tone="success">
                <CheckCircle2 size={12} strokeWidth={2} className="mr-1" aria-hidden="true" />
                Solved
              </Badge>
            )}
            {question.tags.map((name) => (
              <TagLink
                key={name}
                name={name}
                to={`/?tag=${encodeURIComponent(name.toLowerCase())}`}
              />
            ))}
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold leading-snug sm:text-3xl">
            {question.title}
          </h1>
          <p className="mt-2 text-xs text-[var(--color-muted)]">
            Asked by <strong className="font-medium text-[var(--color-fg)]">{question.authorName}</strong>
            {" · "}
            {formatDate(question.createdAt)}
          </p>
          <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed sm:text-base">
            {question.body}
          </div>

          {canEdit && (
            <div className="mt-6 flex items-center gap-3 border-t border-[var(--color-line)] pt-4">
              <Link
                to={`/questions/${question.id}/edit`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-accent-hover)]"
              >
                <Pencil size={13} aria-hidden="true" />
                Edit
              </Link>
              <Form method="post">
                <input type="hidden" name="intent" value="delete-question" />
                <button
                  type="submit"
                  onClick={(e) => {
                    if (!confirm("Delete this question and all its answers?")) e.preventDefault();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-danger)]"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Delete
                </button>
              </Form>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
