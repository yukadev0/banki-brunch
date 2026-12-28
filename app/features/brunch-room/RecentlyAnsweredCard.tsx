import { CheckCircle2 } from "lucide-react";
import type { RoomQuestionListItem } from "~/repositories/room/repository";

export function RecentlyAnsweredCard({
  answered,
}: {
  answered: RoomQuestionListItem[];
}) {
  if (answered.length === 0) return null;

  return (
    <section aria-labelledby="answered-heading" className="card-surface p-6">
      <h2 id="answered-heading" className="font-display text-lg font-semibold">
        Recently answered ({answered.length})
      </h2>
      <ul className="mt-3 space-y-2">
        {answered.slice(0, 5).map((item) => (
          <li key={item.id} className="text-sm text-muted">
            <CheckCircle2
              size={14}
              aria-hidden="true"
              className="mr-1.5 inline text-success"
            />
            <span className="text-fg">{item.body}</span> — {item.authorName}
          </li>
        ))}
      </ul>
    </section>
  );
}
