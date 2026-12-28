import type { TagSummary } from "~/repositories/tag/repository";
import { TagLink } from "./TagLink";

export function PopularTagsCard({ tags }: { tags: TagSummary[] }) {
  return (
    <div className="card-surface p-5">
      <h3 className="font-display text-base font-semibold">Popular Tags</h3>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {tags.length === 0 ? (
          <p className="text-xs text-[var(--color-muted)]">No tags yet.</p>
        ) : (
          tags.map((t) => (
            <TagLink
              key={t.id}
              name={t.name}
              to={`/?tag=${encodeURIComponent(t.slug)}`}
            />
          ))
        )}
      </div>
    </div>
  );
}
