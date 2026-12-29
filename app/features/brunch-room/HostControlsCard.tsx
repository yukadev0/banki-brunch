import { Form } from "react-router";
import { Button } from "~/components/ui/Button";
import type { RoomStatus } from "~/repositories/room/repository";

export function HostControlsCard({ roomStatus }: { roomStatus: RoomStatus }) {
  return (
    <section className="border-t border-line pt-5">
      <h2 className="font-display text-lg font-semibold">Host controls</h2>
      <Form method="post" className="mt-3">
        <input type="hidden" name="intent" value="room-status" />
        <input
          type="hidden"
          name="status"
          value={roomStatus === "open" ? "closed" : "open"}
        />
        <Button type="submit" variant="secondary" size="sm" className="w-full">
          {roomStatus === "open" ? "Close room" : "Reopen room"}
        </Button>
      </Form>
    </section>
  );
}
