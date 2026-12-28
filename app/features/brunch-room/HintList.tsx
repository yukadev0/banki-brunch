import { Lightbulb } from "lucide-react";
import type { RoomHintListItem } from "~/repositories/room/repository";

export function HintList({ hints }: { hints: RoomHintListItem[] }) {
  return (
    <div className="mt-5 border-t border-line pt-4">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold">
        <Lightbulb size={15} aria-hidden="true" className="text-accent" />
        Hints ({hints.length})
      </h3>
      {hints.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {hints.map((hint) => (
            <li
              key={hint.id}
              className="rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm"
            >
              <p className="whitespace-pre-wrap">{hint.body}</p>
              <p className="mt-1 text-xs text-muted">— {hint.authorName}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">
          No hints yet. Share a nudge without giving away the answer.
        </p>
      )}
    </div>
  );
}
