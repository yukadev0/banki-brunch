import { BRUNCH_ROOM_ID, type RoomHubSnapshot } from "../../app/lib/brunch-room/protocol";
import type { RoomHub } from "./RoomHub";

export type SocketUserIdentity = {
  userId: string;
  name: string;
  image: string | null;
};

/**
 * Typed facade over the RoomHub Durable Object namespace for the Worker entrypoint.
 * Authenticates identity from the Better Auth session and forwards it via internal
 * headers that clients can never spoof (any inbound X-User-* headers are stripped).
 */
export class RoomHubClient {
  constructor(private readonly namespace: DurableObjectNamespace<RoomHub>) {}

  openSocket(request: Request, identity: SocketUserIdentity | null): Promise<Response> {
    const headers = new Headers(request.headers);
    headers.delete("X-User-Id");
    headers.delete("X-User-Name");
    headers.delete("X-User-Image");

    if (identity) {
      headers.set("X-User-Id", identity.userId);
      headers.set("X-User-Name", encodeURIComponent(identity.name));
      headers.set("X-User-Image", encodeURIComponent(identity.image ?? ""));
    }

    return this.hub.fetch(new Request(request, { headers }));
  }

  async getSnapshot(): Promise<RoomHubSnapshot> {
    return this.hub.getSnapshot();
  }

  private get hub() {
    return this.namespace.getByName(BRUNCH_ROOM_ID);
  }
}
