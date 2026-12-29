import { BRUNCH_ROOM_ID } from "../../app/lib/room-events";
import type { RoomHub } from "./RoomHub";

/**
 * Typed facade over the RoomHub Durable Object namespace so React Router
 * routes never deal with stub IDs, headers, or RPC calls directly.
 */
export class RoomHubClient {
  constructor(private readonly namespace: DurableObjectNamespace<RoomHub>) {}

  openSocket(request: Request, userId: string): Promise<Response> {
    const headers = new Headers(request.headers);
    headers.set("X-User-Id", userId);
    return this.hub.fetch(new Request(request, { headers }));
  }

  async publishRoomChanged(): Promise<void> {
    try {
      await this.hub.publishRoomChanged();
    } catch {
      // Push is best-effort; clients revalidate on reconnect and via fallback ticks.
    }
  }

  private get hub() {
    return this.namespace.getByName(BRUNCH_ROOM_ID);
  }
}
