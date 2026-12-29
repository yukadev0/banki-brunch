export const BRUNCH_ROOM_ID = "main";
export const BRUNCH_ROOM_WS_PATH = "/api/brunch-room/ws";

export type RoomServerMessage =
  | { type: "room.changed" }
  | { type: "presence.changed"; onlineUserIds: string[] };

export function parseRoomServerMessage(raw: unknown): RoomServerMessage | null {
  if (typeof raw !== "string") return null;

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!data || typeof data !== "object" || !("type" in data)) return null;

  if (data.type === "room.changed") {
    return { type: "room.changed" };
  }

  if (
    data.type === "presence.changed" &&
    "onlineUserIds" in data &&
    Array.isArray(data.onlineUserIds) &&
    data.onlineUserIds.every((id) => typeof id === "string")
  ) {
    return { type: "presence.changed", onlineUserIds: data.onlineUserIds };
  }

  return null;
}
