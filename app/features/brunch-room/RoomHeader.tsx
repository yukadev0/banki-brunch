import { Badge } from "~/components/ui/Badge";
import { cn } from "~/lib/utils";
import type { RoomStatus } from "~/repositories/room/repository";
import type { ConnectionState } from "./useRoomPolling";

type RoomHeaderProps = {
  title: string;
  status: RoomStatus;
  connection: ConnectionState;
};

export function RoomHeader({ title, status, connection }: RoomHeaderProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
          Live session
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em]">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Work through questions together, offer hints and keep the queue
          moving.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={status === "open" ? "success" : "default"}>
          {status === "open" ? "Room open" : "Room closed"}
        </Badge>
        <span
          role="status"
          className="inline-flex items-center gap-2 rounded-xs border border-line bg-transparent px-2 py-0.5 font-mono text-[11px] font-medium leading-none text-muted"
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-1.5 w-1.5",
              connection === "live"
                ? "bg-success"
                : connection === "reconnecting"
                  ? "bg-danger"
                  : "bg-line",
            )}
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
