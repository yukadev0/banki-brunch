import type { ParticipantItem } from "~/lib/brunch-room/protocol";

export type SocketIdentity = {
  userId: string;
  name: string;
  image: string | null;
};

type SocketState = Pick<DurableObjectState, "getWebSockets">;

const SOCKET_CONNECTING = 0;
const SOCKET_OPEN = 1;

/**
 * Tracks connected sockets through WebSocket attachments and ctx.getWebSockets()
 * instead of an in-memory Map, so membership survives DO hibernation.
 */
export class SocketRegistry {
  constructor(private readonly state: SocketState) {}

  attach(socket: WebSocket, identity: SocketIdentity | null): void {
    socket.serializeAttachment(identity);
  }

  detach(socket: WebSocket): void {
    // Clearing the attachment first keeps participants()/hasUser() accurate
    // even while the runtime still lists this socket during close.
    try {
      socket.serializeAttachment(null);
    } catch {
      // Attachment storage may already be gone.
    }
    try {
      if (socket.readyState === SOCKET_CONNECTING || socket.readyState === SOCKET_OPEN) {
        socket.close(1000, "Detached");
      }
    } catch {
      // Closing an already closed socket is a no-op.
    }
  }

  allSockets(): WebSocket[] {
    return this.state.getWebSockets();
  }

  identityOf(socket: WebSocket): SocketIdentity | null {
    try {
      const attachment = socket.deserializeAttachment() as SocketIdentity | null;
      if (!attachment || typeof attachment.userId !== "string" || !attachment.userId) {
        return null;
      }
      return {
        userId: attachment.userId,
        name: typeof attachment.name === "string" && attachment.name ? attachment.name : "Member",
        image: typeof attachment.image === "string" && attachment.image ? attachment.image : null,
      };
    } catch {
      return null;
    }
  }

  participants(): ParticipantItem[] {
    const byId = new Map<string, ParticipantItem>();
    for (const socket of this.state.getWebSockets()) {
      if (socket.readyState !== SOCKET_OPEN) continue;
      const identity = this.identityOf(socket);
      if (identity && !byId.has(identity.userId)) {
        byId.set(identity.userId, {
          userId: identity.userId,
          name: identity.name,
          image: identity.image,
        });
      }
    }
    return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  hasUser(userId: string): boolean {
    return this.participants().some((participant) => participant.userId === userId);
  }
}
