import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RoomSessionSnapshot } from "~/lib/brunch-room/protocol";
import { RoomStore } from "./RoomStore";

class FakeWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 3;

  readyState = FakeWebSocket.CONNECTING;
  sent: string[] = [];
  private listeners = new Map<string, Set<(event: Record<string, unknown>) => void>>();

  addEventListener(type: string, listener: (event: Record<string, unknown>) => void) {
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: (event: Record<string, unknown>) => void) {
    this.listeners.get(type)?.delete(listener);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.readyState = FakeWebSocket.CLOSED;
  }

  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.emit("open", {});
  }

  receive(data: unknown) {
    this.emit("message", { data });
  }

  drop() {
    this.readyState = FakeWebSocket.CLOSED;
    this.emit("close", {});
  }

  private emit(type: string, event: Record<string, unknown>) {
    for (const listener of this.listeners.get(type) ?? []) {
      listener({ ...event, currentTarget: this });
    }
  }
}

function roomSnapshot(title = "Sunday Brunch Room"): RoomSessionSnapshot {
  return {
    title,
    presenter: null,
    activeQuestion: null,
    queue: [],
    answered: [],
    hintsByQuestion: {},
  };
}

function setup(overrides: Partial<ConstructorParameters<typeof RoomStore>[0]> = {}) {
  const sockets: FakeWebSocket[] = [];
  const store = new RoomStore({
    initial: { room: null, participants: [] },
    url: "ws://localhost/api/brunch-room/ws",
    createSocket: () => {
      const socket = new FakeWebSocket();
      sockets.push(socket);
      return socket as unknown as WebSocket;
    },
    ...overrides,
  });
  return { store, sockets };
}

describe("RoomStore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("applies full room.state snapshots pushed over WS without any loader revalidation", () => {
    const { store, sockets } = setup();
    const listener = vi.fn();
    store.subscribe(listener);
    store.start();
    expect(store.getSnapshot().connection).toBe("reconnecting");

    sockets[0].open();
    expect(store.getSnapshot().connection).toBe("live");

    const openRoom = roomSnapshot();
    sockets[0].receive(
      JSON.stringify({
        type: "room.state",
        room: openRoom,
        participants: [{ userId: "u1", name: "Alice", image: null }],
      }),
    );

    expect(store.getSnapshot().room).toEqual(openRoom);
    expect(store.getSnapshot().participants).toHaveLength(1);
    expect(listener).toHaveBeenCalled();

    // Malformed frames and keepalive pong are ignored without changing state.
    const prevRef = store.getSnapshot();
    sockets[0].receive("pong");
    sockets[0].receive("garbage{");
    expect(store.getSnapshot()).toBe(prevRef);

    // Closing the room pushes room: null to everyone.
    sockets[0].receive(
      JSON.stringify({ type: "room.state", room: null, participants: [] }),
    );
    expect(store.getSnapshot().room).toBeNull();
    store.stop();
  });

  it("correlates command results by requestId and resolves ok/error outcomes", async () => {
    const { store, sockets } = setup();
    store.start();
    sockets[0].open();

    const first = store.send({ type: "presenter.claim" });
    const second = store.send({
      type: "question.ask",
      body: "A valid question body",
    });

    const sentFrames = sockets[0].sent.map((raw) => JSON.parse(raw) as Record<string, unknown>);
    expect(sentFrames).toHaveLength(2);
    expect(sentFrames[0].type).toBe("presenter.claim");
    expect(sentFrames[1].type).toBe("question.ask");

    // Respond out of order to prove correlation is by requestId, not FIFO.
    sockets[0].receive(
      JSON.stringify({
        type: "command.result",
        requestId: sentFrames[1].requestId,
        ok: false,
        error: "Invalid question.",
      }),
    );
    sockets[0].receive(
      JSON.stringify({
        type: "command.result",
        requestId: sentFrames[0].requestId,
        ok: true,
        notice: "Claimed.",
      }),
    );

    await expect(first).resolves.toEqual({ ok: true, notice: "Claimed." });
    await expect(second).resolves.toEqual({ ok: false, error: "Invalid question." });
    store.stop();
  });

  it("returns immediate error when socket is not open, times out stalled requests and fails pending on drop", async () => {
    const { store, sockets } = setup({ commandTimeoutMs: 1_000 });
    store.start();

    await expect(store.send({ type: "presenter.claim" })).resolves.toMatchObject({ ok: false });

    sockets[0].open();
    const stalled = store.send({ type: "presenter.claim" });
    vi.advanceTimersByTime(1_000);
    await expect(stalled).resolves.toMatchObject({
      ok: false,
      error: "The room did not respond in time. Please try again.",
    });

    const pendingBeforeDrop = store.send({ type: "presenter.claim" });
    sockets[0].drop();
    await expect(pendingBeforeDrop).resolves.toMatchObject({ ok: false });
    expect(store.getSnapshot().connection).toBe("reconnecting");
    store.stop();
  });

  it("reconnects with backoff, cleans up timers on stop and restores live state on reopen", () => {
    const { store, sockets } = setup();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.start();
    sockets[0].open();

    sockets[0].drop();
    expect(store.getSnapshot().connection).toBe("reconnecting");
    vi.advanceTimersByTime(500);
    expect(sockets).toHaveLength(2);
    expect(store.getSnapshot().connection).toBe("reconnecting");

    sockets[1].open();
    expect(store.getSnapshot().connection).toBe("live");

    // Server pushes fresh room.state right after reconnect; store reflects it.
    const restored = roomSnapshot("Restored Room");
    sockets[1].receive(
      JSON.stringify({ type: "room.state", room: restored, participants: [] }),
    );
    expect(store.getSnapshot().room?.title).toBe("Restored Room");

    store.stop();
    unsubscribe();
    vi.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(2);
    expect(sockets[1].readyState).toBe(FakeWebSocket.CLOSED);
  });
});
