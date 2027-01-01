import { Link } from "react-router";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { EmptyState } from "~/components/ui/EmptyState";
import { Permission } from "~/components/ui/Permission";
import { routes } from "~/lib/routes";
import type { TagSummary } from "~/repositories/tag/repository";

export function TagGrid({ tags }: { tags: TagSummary[] }) {
  if (tags.length === 0) {
    return (
      <div className="mt-6">
        <EmptyState
          title="No tags yet"
          description="Tags appear as soon as someone asks a question with one."
          action={
            <Link
              to={routes.questions.new}
              className="inline-flex rounded-xs bg-accent px-5 py-2.5 text-sm font-medium text-on-accent hover:bg-accent-hover"
            >
              Ask a Question
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mt-8 grid border-t border-line sm:grid-cols-2 sm:gap-x-10">
      {tags.map((tag) => (
        <div key={tag.id} className="border-b border-line py-5">
          <div className="flex items-baseline justify-between gap-4">
            <Link
              to={routes.tags.detail(tag.slug)}
              className="font-display text-xl font-semibold tracking-tight hover:text-accent"
            >
              <span className="font-normal text-muted">#</span>
              {tag.name}
            </Link>
            <div className="flex shrink-0 items-center gap-4">
              <span className="font-mono text-xs text-muted">
                {tag.questionCount}{" "}
                {tag.questionCount === 1 ? "question" : "questions"}
              </span>
              <Permission resource="tag" action="delete">
                <ConfirmDialog
                  title={`Delete #${tag.name}?`}
                  description="This tag will be removed from every question that uses it. The questions themselves will not be deleted. This cannot be undone."
                  preview={`#${tag.name}`}
                  action={routes.tags.index}
                  fields={{ intent: "delete-tag", tagId: tag.id }}
                  triggerClassName="cursor-pointer font-mono text-xs text-muted underline-offset-4 hover:text-danger hover:underline"
                />
              </Permission>
            </div>
          </div>
          {tag.description && (
            <Link
              to={routes.tags.detail(tag.slug)}
              className="mt-2 block text-sm leading-relaxed text-muted hover:text-fg"
            >
              {tag.description}
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}
