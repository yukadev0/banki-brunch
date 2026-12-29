import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RoomSocket, type RoomSocketOptions } from "./RoomSocket";

class FakeWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 3;

  readyState = FakeWebSocket.CONNECTING;
  private listeners = new Map<string, Set<(event: unknown) => void>>();

  addEventListener(type: string, listener: (event: unknown) => void) {
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: (event: unknown) => void) {
    this.listeners.get(type)?.delete(listener);
  }

  close() {
    this.readyState = FakeWebSocket.CLOSED;
    this.emit("close", {});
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

  private emit(type: string, event: unknown) {
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }
}

function setup(overrides: Partial<RoomSocketOptions> = {}) {
  const sockets: FakeWebSocket[] = [];
  const events = {
    roomChanged: vi.fn(),
    presenceChanged: vi.fn(),
    statusChange: vi.fn(),
    fallbackTick: vi.fn(),
  };
  let visibilityListener: (() => void) | null = null;
  const unsubscribeVisible = vi.fn();

  const socketManager = new RoomSocket({
    url: "ws://localhost/api/brunch-room/ws",
    onRoomChanged: events.roomChanged,
    onPresenceChanged: events.presenceChanged,
    onStatusChange: events.statusChange,
    onFallbackTick: events.fallbackTick,
    createSocket: () => {
      const socket = new FakeWebSocket();
      sockets.push(socket);
      return socket as unknown as WebSocket;
    },
    isVisible: () => true,
    subscribeVisible: (listener) => {
      visibilityListener = listener;
      return unsubscribeVisible;
    },
    ...overrides,
  });

  return {
    socketManager,
    sockets,
    events,
    unsubscribeVisible,
    triggerVisible: () => visibilityListener?.(),
  };
}

describe("RoomSocket", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("debounces room change pushes into one invalidation callback", () => {
    const { socketManager, sockets, events } = setup();
    socketManager.start();
    sockets[0].open();

    events.roomChanged.mockClear();
    sockets[0].receive(JSON.stringify({ type: "room.changed" }));
    sockets[0].receive(JSON.stringify({ type: "room.changed" }));
    sockets[0].receive("garbage-not-json");

    expect(events.roomChanged).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(events.roomChanged).toHaveBeenCalledTimes(1);

    sockets[0].receive(
      JSON.stringify({ type: "presence.changed", onlineUserIds: ["u1", "u2"] }),
    );
    expect(events.presenceChanged).toHaveBeenCalledWith(["u1", "u2"]);
    socketManager.stop();
  });

  it("reconnects with backoff, runs fallback ticks while offline and recovers", () => {
    const { socketManager, sockets, events } = setup();
    socketManager.start();
    sockets[0].open();
    expect(events.statusChange).toHaveBeenLastCalledWith("live");

    sockets[0].drop();
    expect(events.statusChange).toHaveBeenLastCalledWith("reconnecting");

    vi.advanceTimersByTime(5_000);
    expect(events.fallbackTick).toHaveBeenCalledTimes(1);

    // First retry fires after 500ms.
    vi.advanceTimersByTime(500);
    expect(sockets.length).toBe(2);
    sockets[1].drop();

    // Next backoff is 1000ms, so 600ms is not enough yet.
    vi.advanceTimersByTime(600);
    expect(sockets.length).toBe(2);
    vi.advanceTimersByTime(400);
    expect(sockets.length).toBe(3);

    sockets[2].open();
    expect(events.statusChange).toHaveBeenLastCalledWith("live");
    const before = events.fallbackTick.mock.calls.length;
    vi.advanceTimersByTime(10_000);
    expect(events.fallbackTick.mock.calls.length).toBe(before);

    socketManager.stop();
  });

  it("stops all timers, sockets and visibility subscriptions on stop", () => {
    const { socketManager, sockets, events, unsubscribeVisible } = setup();
    socketManager.start();
    sockets[0].open();
    socketManager.stop();

    expect(sockets[0].readyState).toBe(FakeWebSocket.CLOSED);
    expect(unsubscribeVisible).toHaveBeenCalledTimes(1);

    events.roomChanged.mockClear();
    events.fallbackTick.mockClear();
    vi.advanceTimersByTime(60_000);
    expect(sockets.length).toBe(1);
    expect(events.roomChanged).not.toHaveBeenCalled();
    expect(events.fallbackTick).not.toHaveBeenCalled();
  });
});
