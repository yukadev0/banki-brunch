import type { ClientCommand, CommandOutcome } from "~/lib/brunch-room/protocol";
import type { Result } from "~/lib/result";
import type { AppError } from "~/lib/result";
import type { RoomSession } from "../domain/RoomSession";

export type CommandSender = {
  userId: string;
  name: string;
  image: string | null;
};

export type HandlerContext = {
  now: number;
  sender: CommandSender;
  getSession(): RoomSession | null;
  openSession(): RoomSession;
  closeSession(): void;
};

export type HandlerResult = {
  outcome: CommandOutcome;
  changed: boolean;
};

export interface CommandHandler<
  TType extends ClientCommand["type"] = ClientCommand["type"],
> {
  readonly type: TType;
  handle(ctx: HandlerContext, command: Extract<ClientCommand, { type: TType }>): HandlerResult;
}

export function toHandlerResult(
  result: Result<null, AppError>,
  notice?: string,
): HandlerResult {
  if (!result.ok) {
    return { changed: false, outcome: { ok: false, error: result.error.message } };
  }
  return {
    changed: true,
    outcome: notice ? { ok: true, notice } : { ok: true },
  };
}

export function missingSessionResult(): HandlerResult {
  return {
    changed: false,
    outcome: { ok: false, error: "The Brunch Room is not open yet." },
  };
}
