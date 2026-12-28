import { Link } from "react-router";
import { Badge } from "~/components/ui/Badge";
import { EmptyState } from "~/components/ui/EmptyState";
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
              to="/questions/new"
              className="inline-flex rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Ask a Question
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      {tags.map((tag) => (
        <Link
          key={tag.id}
          to={`/tags/${tag.slug}`}
          className="card-surface block p-5 transition-colors hover:border-accent"
        >
          <div className="flex items-center justify-between gap-2">
            <Badge tone="accent">#{tag.name}</Badge>
            <span className="text-xs font-medium text-muted">
              {tag.questionCount} {tag.questionCount === 1 ? "question" : "questions"}
            </span>
          </div>
          {tag.description && (
            <p className="mt-3 text-sm text-muted">{tag.description}</p>
          )}
        </Link>
      ))}
    </div>
  );
}
