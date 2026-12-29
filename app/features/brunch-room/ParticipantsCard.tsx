import { Badge } from "~/components/ui/Badge";
import { cn } from "~/lib/utils";
import type { ParticipantListItem } from "~/repositories/room/repository";

type ParticipantsCardProps = {
  participants: ParticipantListItem[];
  onlineUserIds: string[];
  hostId: string;
};

export function ParticipantsCard({
  participants,
  onlineUserIds,
  hostId,
}: ParticipantsCardProps) {
  return (
    <section
      aria-labelledby="participants"
      className="border-t-2 border-rule pt-4"
    >
      <h2 id="participants" className="font-display text-lg font-semibold">
        {`In the room (${participants.length})`}
      </h2>
      <p className="mt-1 font-mono text-[11px] text-muted">
        {onlineUserIds.length} active in the last 2 minutes
      </p>
      {participants.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No one has joined yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {participants.map((p) => {
            const online = onlineUserIds.includes(p.userId);
            return (
              <li
                key={p.userId}
                className="flex items-center gap-2.5 py-2.5 text-sm"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-1.5 w-1.5 shrink-0",
                    online ? "bg-success" : "bg-line",
                  )}
                />
                {p.image && (
                  <img
                    src={p.image}
                    alt=""
                    className="h-6 w-6 rounded-xs object-cover"
                    referrerPolicy="no-referrer"
                  />
                )}
                <span className="truncate font-medium">{p.name}</span>
                {p.userId === hostId && (
                  <Badge tone="accent" className="ml-auto">
                    Host
                  </Badge>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
