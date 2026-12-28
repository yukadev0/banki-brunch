import { Radio } from "lucide-react";
import { Badge } from "~/components/ui/Badge";
import type { RoomStatus } from "~/repositories/room/repository";
import type { ConnectionState } from "./useRoomPolling";

type RoomHeaderProps = {
  title: string;
  status: RoomStatus;
  connection: ConnectionState;
};

export function RoomHeader({ title, status, connection }: RoomHeaderProps) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Live session
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold">{title}</h1>
        <p className="mt-1.5 text-sm text-muted">
          Work through questions together, offer hints and keep the queue moving.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Badge tone={status === "open" ? "success" : "default"}>
          {status === "open" ? "Room open" : "Room closed"}
        </Badge>
        <span
          role="status"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium text-muted"
        >
          <Radio
            size={13}
            aria-hidden="true"
            className={
              connection === "live"
                ? "text-success"
                : connection === "reconnecting"
                  ? "text-danger"
                  : ""
            }
          />
          {connection === "live"
            ? "Live · 2s"
            : connection === "reconnecting"
              ? "Reconnecting"
              : "Paused"}
        </span>
      </div>
    </div>
  );
}
