import type { TagSummary } from "~/repositories/tag/repository";

export function TagHeader({ tag }: { tag: TagSummary }) {
  return (
    <div className="mt-4 border-b border-rule pb-6">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          <span className="font-normal text-accent">#</span>
          {tag.name}
        </h1>
        <span className="font-mono text-xs text-muted">
          {tag.questionCount} {tag.questionCount === 1 ? "question" : "questions"}
        </span>
      </div>
      {tag.description && (
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{tag.description}</p>
      )}
    </div>
  );
}
