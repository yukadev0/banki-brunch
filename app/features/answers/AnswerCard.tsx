import { Form, Link } from "react-router";
import { Badge } from "~/components/ui/Badge";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { Permission } from "~/components/ui/Permission";
import { VoteControl } from "~/components/VoteControl";
import { formatDate } from "~/lib/http";
import { routes } from "~/lib/routes";
import { cn } from "~/lib/utils";
import type { AnswerListItem } from "~/repositories/answer/repository";

type AnswerCardProps = {
  answer: AnswerListItem;
  questionAuthorId: string;
};

export function AnswerCard({ answer, questionAuthorId }: AnswerCardProps) {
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
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
              <Link
                to={routes.users.detail(answer.authorId)}
                className="font-medium text-fg underline-offset-4 hover:text-accent hover:underline"
              >
                {answer.authorName}
              </Link>
              <span className="font-mono text-[11px]">{formatDate(answer.createdAt)}</span>
              {answer.isAccepted && <Badge tone="success">Accepted answer</Badge>}
            </div>
            <Permission resource="question" action="accept" ownerId={questionAuthorId}>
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
            </Permission>
          </div>
          <div className="mt-3 whitespace-pre-wrap text-[15px] leading-[1.7] text-fg">
            {answer.body}
          </div>
          <Permission
            resource="answer"
            action="delete"
            ownerId={answer.authorId}
            className="mt-3 flex items-center gap-3"
          >
            <ConfirmDialog
              title="Delete this answer?"
              description="This answer and its votes will be permanently removed. This cannot be undone."
              preview={answer.body}
              fields={{ intent: "delete-answer", answerId: answer.id }}
              triggerClassName="cursor-pointer text-xs text-muted underline-offset-4 hover:text-danger hover:underline"
            />
          </Permission>
        </div>
      </div>
    </article>
  );
}
