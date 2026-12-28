import { Badge } from "~/components/ui/Badge";
import type { TagSummary } from "~/repositories/tag/repository";

export function TagHeader({ tag }: { tag: TagSummary }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <h1 className="font-display text-3xl font-bold">
        <span className="text-[var(--color-accent-hover)]">#</span>
        {tag.name}
      </h1>
      <Badge tone="accent">
        {tag.questionCount} {tag.questionCount === 1 ? "question" : "questions"}
      </Badge>
      {tag.description && (
        <p className="mt-2 w-full text-sm text-[var(--color-muted)]">{tag.description}</p>
      )}
    </div>
  );
}
