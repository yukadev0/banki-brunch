import { Badge } from "~/components/ui/Badge";
import type { ParticipantItem } from "~/lib/brunch-room/protocol";

type ParticipantsCardProps = {
  participants: ParticipantItem[];
  presenterId: string | null;
};

export function ParticipantsCard({ participants, presenterId }: ParticipantsCardProps) {
  return (
    <section aria-labelledby="participants" className="border-t-2 border-rule pt-4">
      <h2 id="participants" className="font-display text-lg font-semibold">
        {`In the room (${participants.length})`}
      </h2>
      <p className="mt-1 font-mono text-[11px] text-muted">
        {participants.length} online now
      </p>
      {participants.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No one is online right now.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {participants.map((p) => (
            <li key={p.userId} className="flex items-center gap-2.5 py-2.5 text-sm">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-success" />
              {p.image && (
                <img
                  src={p.image}
                  alt=""
                  className="h-6 w-6 rounded-xs object-cover"
                  referrerPolicy="no-referrer"
                />
              )}
              <span className="truncate font-medium">{p.name}</span>
              {p.userId === presenterId && (
                <Badge tone="accent" className="ml-auto">
                  Presenter
                </Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
