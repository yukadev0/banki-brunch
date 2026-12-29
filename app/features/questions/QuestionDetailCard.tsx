import { Link } from "react-router";
import { Badge } from "~/components/ui/Badge";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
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
    <article className="mt-4 border-t-2 border-rule pt-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-xs text-muted">
        {question.tags.map((name) => (
          <TagLink
            key={name}
            name={name}
            to={`/?tag=${encodeURIComponent(name.toLowerCase())}`}
          />
        ))}
        {question.solvedAnswerId && <Badge tone="success">Solved</Badge>}
      </div>

      <h1 className="mt-3 font-display text-3xl font-semibold leading-[1.15] tracking-[-0.02em] sm:text-4xl">
        {question.title}
      </h1>
      <p className="mt-3 text-xs text-muted">
        Asked by <strong className="font-medium text-fg">{question.authorName}</strong>
        {" · "}
        {formatDate(question.createdAt)}
      </p>

      <div className="mt-6 flex items-start gap-5 border-y border-line py-6">
        <VoteControl
          targetType="question"
          targetId={question.id}
          score={question.voteScore}
          viewerVote={viewerVote}
          signedIn={signedIn}
        />
        <div className="min-w-0 flex-1 whitespace-pre-wrap text-[15px] leading-[1.75] text-fg sm:text-base">
          {question.body}
        </div>
      </div>

      {canEdit && (
        <div className="mt-3 flex items-center justify-end gap-4 text-xs">
          <Link
            to={`/questions/${question.id}/edit`}
            className="font-medium text-muted underline-offset-4 hover:text-accent hover:underline"
          >
            Edit
          </Link>
          <ConfirmDialog
            title="Delete this question?"
            description="This will permanently delete your question along with all of its answers and votes. This cannot be undone."
            preview={question.title}
            fields={{ intent: "delete-question" }}
            triggerClassName="cursor-pointer font-medium text-muted underline-offset-4 hover:text-danger hover:underline"
          />
        </div>
      )}
    </article>
  );
}
