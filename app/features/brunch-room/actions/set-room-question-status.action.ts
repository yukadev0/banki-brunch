import { repos } from "~/services/deps";
import { setRoomQuestionStatus } from "~/services/room.service";
import type { RoomActionData, RoomActionInput } from "./types";

export async function setRoomQuestionStatusAction({
  context,
  actor,
  raw,
}: RoomActionInput): Promise<RoomActionData> {
  const deps = { rooms: repos(context).rooms };
  const result = await setRoomQuestionStatus(
    deps,
    actor,
    String(raw.roomQuestionId ?? ""),
    String(raw.status ?? ""),
  );
  if (!result.ok) return { error: result.error.message, notice: undefined };
  return { error: null, notice: "Question updated." };
}
