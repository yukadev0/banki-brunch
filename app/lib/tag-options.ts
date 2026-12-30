export type TagOption = {
  slug: string;
  name: string;
  description?: string | null;
  questionCount?: number;
};

/**
 * Filters existing tags by name/slug and ranks prefix matches first, then by
 * popularity (questionCount) and name. Already-selected tags are omitted.
 */
export function filterTagOptions(
  options: TagOption[],
  query: string,
  selectedSlugs: string[],
  limit = 8,
): TagOption[] {
  if (limit <= 0) return [];
  const selected = new Set(selectedSlugs);
  const q = query.trim().toLowerCase();

  const scored: Array<{ tag: TagOption; rank: number }> = [];
  for (const tag of options) {
    if (selected.has(tag.slug)) continue;
    const name = tag.name.toLowerCase();
    const slug = tag.slug.toLowerCase();

    let rank: number;
    if (!q || name.startsWith(q) || slug.startsWith(q)) {
      rank = 0;
    } else if (name.includes(q) || slug.includes(q)) {
      rank = 1;
    } else {
      continue;
    }
    scored.push({ tag, rank });
  }

  scored.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    const countDiff = (b.tag.questionCount ?? 0) - (a.tag.questionCount ?? 0);
    if (countDiff !== 0) return countDiff;
    return a.tag.name.localeCompare(b.tag.name);
  });

  return scored.slice(0, limit).map((entry) => entry.tag);
}
