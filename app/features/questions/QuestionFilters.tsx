import { Link } from "react-router";
import type { QuestionFilter } from "~/repositories/question/types";

export const questionFilters: { key: QuestionFilter; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "unanswered", label: "Unanswered" },
  { key: "most_voted", label: "Most Voted" },
  { key: "solved", label: "Solved" },
];

export function filterHref(
  filter: QuestionFilter,
  search?: string,
  tagSlug?: string,
): string {
  const params = new URLSearchParams();
  if (filter !== "newest") params.set("filter", filter);
  if (search) params.set("q", search);
  if (tagSlug) params.set("tag", tagSlug);
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

type QuestionFiltersProps = {
  filter: QuestionFilter;
  search?: string;
  tagSlug?: string;
};

export function QuestionFilters({ filter, search, tagSlug }: QuestionFiltersProps) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line">
        <h2 className="pb-2.5 font-display text-xl font-semibold tracking-tight">
          Questions
        </h2>
        <div className="flex flex-wrap gap-5" role="tablist" aria-label="Filter questions">
          {questionFilters.map((item) => {
            const active = filter === item.key;
            return (
              <Link
                key={item.key}
                to={filterHref(item.key, search, tagSlug)}
                role="tab"
                aria-selected={active}
                className={
                  active
                    ? "-mb-px border-b-2 border-accent pb-2 text-xs font-medium text-fg"
                    : "-mb-px border-b-2 border-transparent pb-2 text-xs text-muted transition-colors hover:border-line hover:text-fg"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      {(search || tagSlug) && (
        <p className="mt-3 font-mono text-xs text-muted">
          Filtering
          {search ? <> by <strong className="font-medium text-fg">“{search}”</strong></> : null}
          {tagSlug ? <> in <strong className="font-medium text-fg">#{tagSlug}</strong></> : null}
          {" · "}
          <Link to="/" className="text-accent underline-offset-4 hover:underline">
            Clear filters
          </Link>
        </p>
      )}
    </>
  );
}
