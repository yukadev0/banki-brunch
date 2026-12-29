import { DurableObject } from "cloudflare:workers";
import { RoomBroadcaster } from "./RoomBroadcaster";
import { SocketRegistry } from "./SocketRegistry";

/**
 * Realtime hub for the Brunch Room.
 *
 * Holds NO domain state (questions, queue, hints all live in D1 and are read
 * through the route loader). Identity is supplied by the authenticated Worker
 * via X-User-Id, never by a client message.
 */
export class RoomHub extends DurableObject<Env> {
  private readonly sockets: SocketRegistry;
  private readonly broadcaster: RoomBroadcaster;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sockets = new SocketRegistry(ctx);
    this.broadcaster = new RoomBroadcaster(this.sockets);
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected a WebSocket upgrade.", { status: 426 });
    }

    const userId = request.headers.get("X-User-Id");
    if (!userId) {
      return new Response("Missing authenticated user.", { status: 401 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // Hibernation API: idle connections do not keep the DO awake.
    this.ctx.acceptWebSocket(server);
    this.sockets.attach(server, userId);
    this.broadcaster.presenceChanged();

    return new Response(null, { status: 101, webSocket: client });
  }

  /** Typed RPC method invoked by Worker actions after a successful D1 write. */
  async publishRoomChanged(): Promise<void> {
    this.broadcaster.roomChanged();
  }

  /** Push-only channel: mutations go through HTTP actions, never socket frames. */
  webSocketMessage(): void {}

  async webSocketClose(ws: WebSocket): Promise<void> {
    this.sockets.detach(ws);
    this.broadcaster.presenceChanged();
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.sockets.detach(ws);
    this.broadcaster.presenceChanged();
  }
}
