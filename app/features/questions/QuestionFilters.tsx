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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] pb-3">
        <h2 className="font-display text-xl font-semibold">Questions</h2>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter questions">
          {questionFilters.map((item) => (
            <Link
              key={item.key}
              to={filterHref(item.key, search, tagSlug)}
              role="tab"
              aria-selected={filter === item.key}
              className={
                filter === item.key
                  ? "rounded-lg bg-[var(--color-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent-hover)]"
                  : "rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--color-muted)] transition hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-fg)]"
              }
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {(search || tagSlug) && (
        <p className="mt-3 text-xs text-[var(--color-muted)]">
          Filtering
          {search ? <> by <strong className="text-[var(--color-fg)]">“{search}”</strong></> : null}
          {tagSlug ? <> in <strong className="text-[var(--color-fg)]">#{tagSlug}</strong></> : null}
          {" · "}
          <Link to="/" className="text-[var(--color-accent-hover)] hover:underline">
            Clear filters
          </Link>
        </p>
      )}
    </>
  );
}
