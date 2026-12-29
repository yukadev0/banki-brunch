type SocketAttachment = {
  userId: string;
};

type SocketState = Pick<DurableObjectState, "getWebSockets">;

/**
 * Tracks connected clients using WebSocket attachments + ctx.getWebSockets(),
 * so membership survives Durable Object hibernation without an in-memory Map.
 */
export class SocketRegistry {
  constructor(private readonly state: SocketState) {}

  attach(socket: WebSocket, userId: string): void {
    socket.serializeAttachment({ userId } satisfies SocketAttachment);
  }

  detach(socket: WebSocket): void {
    // Clearing the attachment first keeps onlineUserIds() accurate even if
    // the runtime still lists the socket in getWebSockets() during close.
    try {
      socket.serializeAttachment(null);
    } catch {
      // Socket storage may already be gone.
    }
    try {
      socket.close();
    } catch {
      // Closing an already-closed socket is a no-op.
    }
  }

  activeSockets(): WebSocket[] {
    return this.state.getWebSockets().filter((socket) => this.userIdOf(socket) !== null);
  }

  onlineUserIds(): string[] {
    const ids = new Set<string>();
    for (const socket of this.activeSockets()) {
      const userId = this.userIdOf(socket);
      if (userId) ids.add(userId);
    }
    return Array.from(ids).sort();
  }

  private userIdOf(socket: WebSocket): string | null {
    try {
      const attachment = socket.deserializeAttachment() as SocketAttachment | null;
      return attachment && typeof attachment.userId === "string" ? attachment.userId : null;
    } catch {
      return null;
    }
  }
}
