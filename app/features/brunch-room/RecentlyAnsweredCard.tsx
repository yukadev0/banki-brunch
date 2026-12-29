import type { RoomQuestionListItem } from "~/repositories/room/repository";

export function RecentlyAnsweredCard({
  answered,
}: {
  answered: RoomQuestionListItem[];
}) {
  if (answered.length === 0) return null;

  return (
    <section aria-labelledby="answered-heading" className="border-t border-line pt-5">
      <h2 id="answered-heading" className="font-display text-lg font-semibold">
        Recently answered ({answered.length})
      </h2>
      <ul className="mt-3 divide-y divide-line">
        {answered.slice(0, 5).map((item) => (
          <li key={item.id} className="flex items-baseline gap-2.5 py-2.5 text-sm text-muted">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-success" />
            <span>
              <span className="text-fg">{item.body}</span>
              {" — "}
              <span className="font-mono text-xs">{item.authorName}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
