import { Users } from "lucide-react";
import { Badge } from "~/components/ui/Badge";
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
    <section aria-labelledby="participants" className="card-surface p-6">
      <h2
        id="participants"
        className="flex items-center gap-2 font-display text-lg font-semibold"
      >
        <Users size={17} aria-hidden="true" className="text-accent" />
        In the room ({participants.length})
      </h2>
      <p className="mt-1 text-xs text-muted">
        {onlineUserIds.length} active in the last 2 minutes
      </p>
      {participants.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No one has joined yet.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {participants.map((p) => {
            const online = onlineUserIds.includes(p.userId);
            return (
              <li key={p.userId} className="flex items-center gap-2.5 text-sm">
                <span
                  aria-hidden="true"
                  className={
                    online
                      ? "h-2 w-2 rounded-full bg-success"
                      : "h-2 w-2 rounded-full bg-line"
                  }
                />
                {p.image && (
                  <img
                    src={p.image}
                    alt=""
                    className="h-6 w-6 rounded-full object-cover"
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
