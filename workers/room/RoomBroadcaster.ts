import type { ServerEvent } from "~/lib/brunch-room/protocol";

type SocketSource = {
  allSockets(): WebSocket[];
};

const SOCKET_OPEN = 1;

/**
 * Serializes ServerEvents to JSON and delivers them over WebSockets.
 * Knows nothing about session rules, storage or commands.
 */
export class RoomBroadcaster {
  constructor(private readonly sockets: SocketSource) {}

  send(socket: WebSocket, event: ServerEvent): void {
    this.deliver(socket, JSON.stringify(event));
  }

  broadcast(event: ServerEvent): void {
    const payload = JSON.stringify(event);
    for (const socket of this.sockets.allSockets()) {
      if (socket.readyState === SOCKET_OPEN) {
        this.deliver(socket, payload);
      }
    }
  }

  private deliver(socket: WebSocket, payload: string): void {
    try {
      socket.send(payload);
    } catch {
      try {
        socket.close();
      } catch {
        // Already closed.
      }
    }
  }
}
