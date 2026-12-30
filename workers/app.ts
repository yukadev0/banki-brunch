import { createRequestHandler } from "react-router";
import { createDb } from "../app/db/client";
import { createAuth } from "../app/lib/auth.server";
import { BRUNCH_ROOM_WS_PATH } from "../app/lib/brunch-room/protocol";
import { RoomHubClient } from "./room/RoomHubClient";

export { RoomHub } from "./room/RoomHub";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: {
      env: Env;
      ctx: ExecutionContext;
    };
    db: ReturnType<typeof createDb>;
    roomHub: RoomHubClient;
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request, env, ctx) {
    const roomHub = new RoomHubClient(env.ROOM_HUB);

    if (new URL(request.url).pathname === BRUNCH_ROOM_WS_PATH) {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("Expected a WebSocket upgrade.", { status: 426 });
      }
      // Guests may subscribe read-only; signed-in identity comes only from Better Auth.
      const session = await createAuth(env).api.getSession({
        headers: request.headers,
      });
      const identity = session
        ? {
            userId: session.user.id,
            name: session.user.name,
            image: session.user.image ?? null,
          }
        : null;
      return roomHub.openSocket(request, identity);
    }

    const db = createDb(env.banki_brunch_db);

    return requestHandler(request, {
      db,
      roomHub,
      cloudflare: { env, ctx },
    });
  },
} satisfies ExportedHandler<Env>;
