import { repos } from "~/services/deps";
import { addRoomHint } from "~/services/room.service";
import type { RoomActionData, RoomActionInput } from "./types";

export async function addRoomHintAction({
  context,
  actor,
  raw,
}: RoomActionInput): Promise<RoomActionData> {
  const deps = { rooms: repos(context).rooms };
  const result = await addRoomHint(
    deps,
    actor,
    String(raw.roomQuestionId ?? ""),
    String(raw.body ?? ""),
  );
  if (!result.ok) return { error: result.error.message, notice: undefined };
  return { error: null, notice: "Hint added." };
}
