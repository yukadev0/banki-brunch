import { parseClientCommand, type ClientCommand } from "~/lib/brunch-room/protocol";
import type { CommandHandler } from "./commands/types";
import type { SessionController } from "./SessionController";

/**
 * Maps a validated ClientCommand to its handler through a registry Map.
 * Adding a new command means registering one handler, never editing a switch.
 */
export class CommandDispatcher {
  private readonly handlers = new Map<ClientCommand["type"], CommandHandler>();

  constructor(
    handlers: CommandHandler[],
    private readonly controller: SessionController,
  ) {
    for (const handler of handlers) {
      this.handlers.set(handler.type, handler);
    }
  }

  async dispatch(socket: WebSocket, raw: unknown): Promise<void> {
    const command = parseClientCommand(raw);
    if (!command) return;
    await this.controller.handleCommand(socket, command, this.handlers.get(command.type));
  }
}
