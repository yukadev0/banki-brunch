import { Form } from "react-router";
import { Badge } from "~/components/ui/Badge";
import { VoteControl } from "~/components/VoteControl";
import { formatDate } from "~/lib/http";
import { cn } from "~/lib/utils";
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
      className={cn(
        "py-6",
        answer.isAccepted
          ? "border-l-2 border-l-success bg-surface pl-4 pr-3 sm:pl-5"
          : "",
      )}
    >
      <div className="flex items-start gap-5">
        <VoteControl
          targetType="answer"
          targetId={answer.id}
          score={answer.voteScore}
          viewerVote={answer.viewerVote}
          signedIn={signedIn}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
              <strong className="font-medium text-fg">{answer.authorName}</strong>
              <span className="font-mono text-[11px]">{formatDate(answer.createdAt)}</span>
              {answer.isAccepted && <Badge tone="success">Accepted answer</Badge>}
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
                  className="text-xs font-medium text-accent underline-offset-4 hover:underline"
                >
                  {answer.isAccepted ? "Unmark solved" : "Mark as solved"}
                </button>
              </Form>
            )}
          </div>
          <div className="mt-3 whitespace-pre-wrap text-[15px] leading-[1.7] text-fg">
            {answer.body}
          </div>
          {canEditAnswer && (
            <div className="mt-3 flex items-center gap-3">
              <Form method="post">
                <input type="hidden" name="intent" value="delete-answer" />
                <input type="hidden" name="answerId" value={answer.id} />
                <button
                  type="submit"
                  onClick={(e) => {
                    if (!confirm("Delete this answer?")) e.preventDefault();
                  }}
                  className="text-xs text-muted underline-offset-4 hover:text-danger hover:underline"
                >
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
