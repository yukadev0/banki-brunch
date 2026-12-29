import type { RoomHintListItem } from "~/repositories/room/repository";

export function HintList({ hints }: { hints: RoomHintListItem[] }) {
  return (
    <div className="mt-6 border-t border-line pt-4">
      <h3 className="font-display text-base font-semibold">
        Hints <span className="font-mono text-xs font-normal text-muted">({hints.length})</span>
      </h3>
      {hints.length > 0 ? (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {hints.map((hint) => (
            <li key={hint.id} className="py-3 text-sm">
              <p className="whitespace-pre-wrap leading-relaxed">{hint.body}</p>
              <p className="mt-1.5 font-mono text-[11px] text-muted">— {hint.authorName}</p>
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
