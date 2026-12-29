import type { RoomServerMessage } from "../../app/lib/room-events";
import type { SocketRegistry } from "./SocketRegistry";

/**
 * Serializes room events to JSON and pushes them to connected sockets.
 * Knows nothing about questions, D1, or Durable Object routing.
 */
export class RoomBroadcaster {
  constructor(private readonly registry: SocketRegistry) {}

  roomChanged(): void {
    this.broadcast({ type: "room.changed" });
  }

  presenceChanged(): void {
    this.broadcast({
      type: "presence.changed",
      onlineUserIds: this.registry.onlineUserIds(),
    });
  }

  private broadcast(message: RoomServerMessage): void {
    const payload = JSON.stringify(message);
    for (const socket of this.registry.activeSockets()) {
      try {
        socket.send(payload);
      } catch {
        this.registry.detach(socket);
      }
    }
  }
}
