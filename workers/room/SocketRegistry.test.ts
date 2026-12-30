import { describe, expect, it } from "vitest";
import { RoomBroadcaster } from "./RoomBroadcaster";
import { SocketRegistry } from "./SocketRegistry";

function createFakeSocket(readyState = 1) {
  let attachment: unknown = null;
  const sent: string[] = [];
  const socket = {
    readyState,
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
      socket.readyState = 3;
    },
  } as unknown as WebSocket & { readyState: number };

  return { socket, sent, raw: socket };
}

describe("SocketRegistry", () => {
  it("deduplicates participants across tabs, separates guests and ignores closing sockets", () => {
    const aliceTab1 = createFakeSocket();
    const aliceTab2 = createFakeSocket();
    const bob = createFakeSocket();
    const guest = createFakeSocket();
    const closingAlice = createFakeSocket(2);

    const all = [aliceTab1, aliceTab2, bob, guest, closingAlice].map((s) => s.socket);
    const registry = new SocketRegistry({ getWebSockets: () => all });

    registry.attach(aliceTab1.socket, { userId: "u1", name: "Alice", image: null });
    registry.attach(aliceTab2.socket, { userId: "u1", name: "Alice", image: null });
    registry.attach(bob.socket, { userId: "u2", name: "Bob", image: null });
    registry.attach(guest.socket, null);
    registry.attach(closingAlice.socket, { userId: "u3", name: "Carol", image: null });

    expect(registry.participants().map((p) => p.userId)).toEqual(["u1", "u2"]);
    expect(registry.hasUser("u1")).toBe(true);
    expect(registry.hasUser("u3")).toBe(false);
    expect(registry.identityOf(guest.socket)).toBeNull();

    registry.detach(aliceTab1.socket);
    expect(registry.hasUser("u1")).toBe(true);
    registry.detach(aliceTab2.socket);
    expect(registry.hasUser("u1")).toBe(false);
    expect(registry.allSockets()).toHaveLength(5);
  });
});

describe("RoomBroadcaster", () => {
  it("sends targeted events to one socket and broadcasts to open sockets including guests", () => {
    const a = createFakeSocket();
    const guest = createFakeSocket();
    const closing = createFakeSocket(2);
    const registry = new SocketRegistry({
      getWebSockets: () => [a.socket, guest.socket, closing.socket],
    });
    registry.attach(a.socket, { userId: "u1", name: "Alice", image: null });

    const broadcaster = new RoomBroadcaster(registry);
    broadcaster.send(a.socket, { type: "command.result", requestId: "r1", ok: true });
    expect(a.sent).toHaveLength(1);
    expect(guest.sent).toHaveLength(0);

    broadcaster.broadcast({ type: "room.state", room: null, participants: [] });
    expect(a.sent).toHaveLength(2);
    expect(guest.sent).toHaveLength(1);
    expect(closing.sent).toHaveLength(0);
  });
});
