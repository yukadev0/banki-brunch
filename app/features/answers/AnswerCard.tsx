import { Form } from "react-router";
import { CheckCircle2, Trash2 } from "lucide-react";
import { Badge } from "~/components/ui/Badge";
import { VoteControl } from "~/components/VoteControl";
import { formatDate } from "~/lib/http";
import type { AnswerListItem } from "~/repositories/answer/repository";

type AnswerCardProps = {
  answer: AnswerListItem;
  signedIn: boolean;
  canEditQuestion: boolean;
  canEditAnswer: boolean;
};

export function AnswerCard({
  answer,
  signedIn,
  canEditQuestion,
  canEditAnswer,
}: AnswerCardProps) {
  return (
    <article
      className={
        answer.isAccepted
          ? "card-surface border-[var(--color-success)] p-5"
          : "card-surface p-5"
      }
    >
      <div className="flex items-start gap-4">
        <VoteControl
          targetType="answer"
          targetId={answer.id}
          score={answer.voteScore}
          viewerVote={answer.viewerVote}
          signedIn={signedIn}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
              <strong className="font-medium text-[var(--color-fg)]">{answer.authorName}</strong>
              <span>· {formatDate(answer.createdAt)}</span>
              {answer.isAccepted && (
                <Badge tone="success">
                  <CheckCircle2 size={12} strokeWidth={2} className="mr-1" aria-hidden="true" />
                  Accepted answer
                </Badge>
              )}
            </div>
            {canEditQuestion && (
              <Form method="post">
                <input type="hidden" name="intent" value="accept-answer" />
                <input
                  type="hidden"
                  name="answerId"
                  value={answer.isAccepted ? "" : answer.id}
                />
                <button
                  type="submit"
                  className="text-xs font-semibold text-[var(--color-accent-hover)] hover:underline"
                >
                  {answer.isAccepted ? "Unmark solved" : "Mark as solved"}
                </button>
              </Form>
            )}
          </div>
          <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">
            {answer.body}
          </div>
          {canEditAnswer && (
            <div className="mt-4 flex items-center gap-3 border-t border-[var(--color-line)] pt-3">
              <Form method="post">
                <input type="hidden" name="intent" value="delete-answer" />
                <input type="hidden" name="answerId" value={answer.id} />
                <button
                  type="submit"
                  onClick={(e) => {
                    if (!confirm("Delete this answer?")) e.preventDefault();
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
