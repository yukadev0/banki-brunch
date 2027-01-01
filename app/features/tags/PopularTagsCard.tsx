import { routes, withSearch } from "~/lib/routes";
import type { TagSummary } from "~/repositories/tag/repository";
import { TagLink } from "./TagLink";

export function PopularTagsCard({ tags }: { tags: TagSummary[] }) {
  return (
    <div className="border-t-2 border-rule pt-4">
      <h3 className="font-display text-lg font-semibold">Popular tags</h3>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
        {tags.length === 0 ? (
          <p className="text-xs text-muted">No tags yet.</p>
        ) : (
          tags.map((t) => (
            <TagLink
              key={t.id}
              name={t.name}
              to={withSearch(routes.home, { tag: t.slug })}
            />
          ))
        )}
      </div>
    </div>
  );
}
