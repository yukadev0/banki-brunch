import { Link } from "react-router";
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
        <Link
          key={tag.id}
          to={`/tags/${tag.slug}`}
          className="group block border-b border-line py-5"
        >
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-display text-xl font-semibold tracking-tight group-hover:text-accent">
              <span className="font-normal text-muted">#</span>
              {tag.name}
            </span>
            <span className="shrink-0 font-mono text-xs text-muted">
              {tag.questionCount}{" "}
              {tag.questionCount === 1 ? "question" : "questions"}
            </span>
          </div>
          {tag.description && (
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {tag.description}
            </p>
          )}
        </Link>
      ))}
    </div>
  );
}
