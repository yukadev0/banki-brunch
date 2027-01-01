import { Link } from "react-router";
import { Badge } from "~/components/ui/Badge";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { Permission } from "~/components/ui/Permission";
import { VoteControl } from "~/components/VoteControl";
import { TagLink } from "~/features/tags/TagLink";
import { formatDate } from "~/lib/http";
import { routes, withSearch } from "~/lib/routes";
import type { QuestionDetail } from "~/repositories/question/types";

type QuestionDetailCardProps = {
  question: QuestionDetail;
  viewerVote: -1 | 0 | 1;
};

export function QuestionDetailCard({
  question,
  viewerVote,
}: QuestionDetailCardProps) {
  return (
    <article className="mt-4 border-t-2 border-rule pt-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-xs text-muted">
        {question.tags.map((name) => (
          <TagLink
            key={name}
            name={name}
            to={withSearch(routes.home, { tag: name.toLowerCase() })}
          />
        ))}
        {question.solvedAnswerId && <Badge tone="success">Solved</Badge>}
      </div>

      <h1 className="mt-3 font-display text-3xl font-semibold leading-[1.15] tracking-[-0.02em] sm:text-4xl">
        {question.title}
      </h1>
      <p className="mt-3 text-xs text-muted">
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

      <div className="mt-6 flex items-start gap-5 border-y border-line py-6">
        <VoteControl
          targetType="question"
          targetId={question.id}
          score={question.voteScore}
          viewerVote={viewerVote}
        />
        <div className="min-w-0 flex-1 whitespace-pre-wrap text-[15px] leading-[1.75] text-fg sm:text-base">
          {question.body}
        </div>
      </div>

      <Permission
        resource="question"
        action="update"
        ownerId={question.authorId}
        className="mt-3 flex items-center justify-end gap-4 text-xs"
      >
        <Link
          to={routes.questions.edit(question.id)}
          className="font-medium text-muted underline-offset-4 hover:text-accent hover:underline"
        >
          Edit
        </Link>
        <Permission resource="question" action="delete" ownerId={question.authorId}>
          <ConfirmDialog
            title="Delete this question?"
            description="This will permanently delete your question along with all of its answers and votes. This cannot be undone."
            preview={question.title}
            fields={{ intent: "delete-question" }}
            triggerClassName="cursor-pointer font-medium text-muted underline-offset-4 hover:text-danger hover:underline"
          />
        </Permission>
      </Permission>
    </article>
  );
}
