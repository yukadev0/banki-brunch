import { roomQuestionSchema } from "~/lib/validation";
import { repos } from "~/services/deps";
import { askRoomQuestion } from "~/services/room.service";
import type { RoomActionData, RoomActionInput } from "./types";

export async function askRoomQuestionAction({
  context,
  actor,
  raw,
}: RoomActionInput): Promise<RoomActionData> {
  const body = String(raw.body ?? "");
  const parsed = roomQuestionSchema.safeParse({ body });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid question.",
      notice: undefined,
    };
  }

  const deps = { rooms: repos(context).rooms };
  const result = await askRoomQuestion(deps, actor, body);
  if (!result.ok) return { error: result.error.message, notice: undefined };
  return {
    error: null,
    notice:
      result.value.status === "active"
        ? "Your question is now on the table."
        : "Added to the queue.",
  };
}
