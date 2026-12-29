import { describe, expect, it } from "vitest";
import { parseRoomServerMessage } from "./room-events";

describe("parseRoomServerMessage", () => {
  it("parses supported room events", () => {
    expect(parseRoomServerMessage(JSON.stringify({ type: "room.changed" }))).toEqual({
      type: "room.changed",
    });
    expect(
      parseRoomServerMessage(
        JSON.stringify({ type: "presence.changed", onlineUserIds: ["u1", "u2"] }),
      ),
    ).toEqual({ type: "presence.changed", onlineUserIds: ["u1", "u2"] });
  });

  it("rejects malformed payloads and unknown message types", () => {
    expect(parseRoomServerMessage("not json")).toBeNull();
    expect(parseRoomServerMessage({ type: "room.changed" })).toBeNull();
    expect(parseRoomServerMessage("null")).toBeNull();
    expect(parseRoomServerMessage(JSON.stringify({ type: "identify", userId: "spoof" }))).toBeNull();
    expect(
      parseRoomServerMessage(JSON.stringify({ type: "presence.changed", onlineUserIds: [42] })),
    ).toBeNull();
  });
});
