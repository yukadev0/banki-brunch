import { describe, expect, it } from "vitest";
import { RoomBroadcaster } from "./RoomBroadcaster";
import { SocketRegistry } from "./SocketRegistry";

function createFakeSocket(userId: string | null = null) {
  let attachment: unknown = userId ? { userId } : null;
  const sent: string[] = [];
  let closed = false;

  const socket = {
    serializeAttachment(value: unknown) {
      attachment = value;
    },
    deserializeAttachment() {
      return attachment;
    },
    send(payload: string) {
      sent.push(payload);
    },
    close() {
      closed = true;
    },
  } as unknown as WebSocket;

  return { socket, sent, isClosed: () => closed };
}

describe("SocketRegistry", () => {
  it("deduplicates online users across tabs and drops detached sockets", () => {
    const tab1 = createFakeSocket();
    const tab2 = createFakeSocket();
    const other = createFakeSocket();
    const sockets = [tab1.socket, tab2.socket, other.socket];
    const registry = new SocketRegistry({ getWebSockets: () => sockets });

    registry.attach(tab1.socket, "u1");
    registry.attach(tab2.socket, "u1");
    registry.attach(other.socket, "u2");
    expect(registry.onlineUserIds()).toEqual(["u1", "u2"]);

    registry.detach(tab1.socket);
    expect(registry.onlineUserIds()).toEqual(["u1", "u2"]);

    registry.detach(tab2.socket);
    expect(registry.onlineUserIds()).toEqual(["u2"]);
    expect(tab2.isClosed()).toBe(true);
  });
});

describe("RoomBroadcaster", () => {
  it("serializes messages once and detaches sockets that fail to send", () => {
    const broken = createFakeSocket();
    const healthy = createFakeSocket();
    broken.socket.send = () => {
      throw new Error("broken pipe");
    };
    healthy.socket.deserializeAttachment = () => ({ userId: "u2" });

    const registry = new SocketRegistry({
      getWebSockets: () => [broken.socket, healthy.socket],
    });
    registry.attach(broken.socket, "u1");
    registry.attach(healthy.socket, "u2");

    const broadcaster = new RoomBroadcaster(registry);
    broadcaster.roomChanged();

    expect(broken.isClosed()).toBe(true);
    expect(healthy.sent).toEqual([JSON.stringify({ type: "room.changed" })]);

    broadcaster.presenceChanged();
    expect(JSON.parse(healthy.sent.at(-1)!)).toEqual({
      type: "presence.changed",
      onlineUserIds: ["u2"],
    });
  });
});
