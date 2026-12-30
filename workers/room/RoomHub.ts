import { DurableObject } from "cloudflare:workers";
import type { RoomHubSnapshot } from "~/lib/brunch-room/protocol";
import { CommandDispatcher } from "./CommandDispatcher";
import { createCommandHandlers } from "./commands/room-handlers";
import { RoomBroadcaster } from "./RoomBroadcaster";
import { SessionController } from "./SessionController";
import { DoSessionStore } from "./SessionStore";
import { SocketRegistry, type SocketIdentity } from "./SocketRegistry";

const HEADER_USER_ID = "X-User-Id";
const HEADER_USER_NAME = "X-User-Name";
const HEADER_USER_IMAGE = "X-User-Image";

function decodeHeader(value: string | null): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Thin Durable Object shell for the live Brunch Room.
 *
 * Owns no rules itself: domain lives in RoomSession, orchestration in
 * SessionController, command routing in CommandDispatcher, sockets in
 * SocketRegistry. Session state lives in RAM backed by DO-local storage only
 * (never D1) and is wiped completely when the room closes.
 */
export class RoomHub extends DurableObject<Env> {
  private readonly sockets: SocketRegistry;
  private readonly controller: SessionController;
  private readonly dispatcher: CommandDispatcher;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);

    // Answers "ping" with "pong" at the edge without waking the DO.
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));

    this.sockets = new SocketRegistry(ctx);
    const broadcaster = new RoomBroadcaster(this.sockets);
    this.controller = new SessionController({
      store: new DoSessionStore(ctx.storage),
      broadcaster,
      sockets: this.sockets,
    });
    this.dispatcher = new CommandDispatcher(createCommandHandlers(), this.controller);

    this.ctx.blockConcurrencyWhile(() => this.controller.restore());
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected a WebSocket upgrade.", { status: 426 });
    }

    const userId = request.headers.get(HEADER_USER_ID)?.trim() ?? "";
    const identity: SocketIdentity | null = userId
      ? {
          userId,
          name: decodeHeader(request.headers.get(HEADER_USER_NAME)) || "Member",
          image: decodeHeader(request.headers.get(HEADER_USER_IMAGE)) || null,
        }
      : null;

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    this.sockets.attach(server, identity);
    await this.controller.onSocketConnected();

    return new Response(null, { status: 101, webSocket: client });
  }

  /** RPC used only by the initial SSR loader; live updates always go over WebSockets. */
  async getSnapshot(): Promise<RoomHubSnapshot> {
    return this.controller.getSnapshot();
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const raw = typeof message === "string" ? message : "";
    await this.dispatcher.dispatch(ws, raw);
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    this.sockets.detach(ws);
    await this.controller.onSocketDisconnected();
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.sockets.detach(ws);
    await this.controller.onSocketDisconnected();
  }

  async alarm(): Promise<void> {
    await this.controller.onAlarm();
  }
}
