import { repos } from "~/services/deps";
import { setRoomStatus } from "~/services/room.service";
import type { RoomActionData, RoomActionInput } from "./types";

export async function setRoomStatusAction({
  context,
  actor,
  raw,
}: RoomActionInput): Promise<RoomActionData> {
  const deps = { rooms: repos(context).rooms };
  const result = await setRoomStatus(deps, actor, String(raw.status ?? ""));
  if (!result.ok) return { error: result.error.message, notice: undefined };
  return { error: null, notice: "Room status updated." };
}
