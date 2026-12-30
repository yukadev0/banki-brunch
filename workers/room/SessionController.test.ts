import { describe, expect, it } from "vitest";
import {
  PRESENTER_GRACE_MS,
  parseServerEvent,
  type ClientCommand,
  type PersistedRoomSession,
  type ServerEvent,
} from "~/lib/brunch-room/protocol";
import { CommandDispatcher } from "./CommandDispatcher";
import { createCommandHandlers } from "./commands/room-handlers";
import { RoomBroadcaster } from "./RoomBroadcaster";
import { SessionController } from "./SessionController";
import type { SessionStore } from "./SessionStore";
import { SocketRegistry, type SocketIdentity } from "./SocketRegistry";

class FakeSocket {
  readyState = 1;
  attachment: SocketIdentity | null = null;
  sent: string[] = [];
  closed = false;

  serializeAttachment(value: unknown) {
    this.attachment = value as SocketIdentity | null;
  }
  deserializeAttachment() {
    return this.attachment;
  }
  send(payload: string) {
    this.sent.push(payload);
  }
  close() {
    this.readyState = 3;
    this.closed = true;
  }
  asWs(): WebSocket {
    return this as unknown as WebSocket;
  }
  events(): ServerEvent[] {
    return this.sent
      .map((raw) => parseServerEvent(raw))
      .filter((event): event is ServerEvent => event !== null);
  }
  lastState() {
    const states = this.events().filter((e) => e.type === "room.state");
    return states.at(-1);
  }
  lastResult() {
    const results = this.events().filter((e) => e.type === "command.result");
    return results.at(-1);
  }
}

class InMemorySessionStore implements SessionStore {
  data: PersistedRoomSession | null = null;
  alarm: number | null = null;
  clearCalls = 0;
  saveCalls = 0;

  async load() {
    return this.data ? structuredClone(this.data) : null;
  }
  async save(session: PersistedRoomSession) {
    this.saveCalls += 1;
    this.data = structuredClone(session);
  }
  async clear() {
    this.clearCalls += 1;
    this.data = null;
  }
  async getAlarm() {
    return this.alarm;
  }
  async setAlarm(at: number) {
    this.alarm = at;
  }
  async deleteAlarm() {
    this.alarm = null;
  }
}

function setup() {
  const sockets: FakeSocket[] = [];
  const store = new InMemorySessionStore();
  let now = 100_000;

  const socketRegistry = new SocketRegistry({
    getWebSockets: () => sockets.filter((s) => s.readyState === 1).map((s) => s.asWs()),
  });
  const broadcaster = new RoomBroadcaster(socketRegistry);
  const controller = new SessionController({
    store,
    broadcaster,
    sockets: socketRegistry,
    now: () => now,
  });
  const dispatcher = new CommandDispatcher(createCommandHandlers(), controller);

  async function connect(identity: SocketIdentity | null) {
    const fake = new FakeSocket();
    sockets.push(fake);
    socketRegistry.attach(fake.asWs(), identity);
    await controller.onSocketConnected();
    return fake;
  }

  async function disconnect(fake: FakeSocket) {
    socketRegistry.detach(fake.asWs());
    await controller.onSocketDisconnected();
  }

  async function send(fake: FakeSocket, input: Record<string, unknown>) {
    await dispatcher.dispatch(fake.asWs(), JSON.stringify(input));
  }

  return {
    store,
    controller,
    dispatcher,
    connect,
    disconnect,
    send,
    setNow: (value: number) => {
      now = value;
    },
    advance: (ms: number) => {
      now += ms;
    },
    now: () => now,
  };
}

const alice = { userId: "u1", name: "Alice", image: null };
const bob = { userId: "u2", name: "Bob", image: null };

describe("SessionController + CommandDispatcher", () => {
  it("lets guests receive live room.state pushes read-only while rejecting their commands privately", async () => {
    const h = setup();
    const guest = await h.connect(null);
    const aliceSock = await h.connect(alice);

    expect(guest.lastState()).toMatchObject({ type: "room.state", room: null });

    await h.send(guest, { type: "room.open", requestId: "r1" });
    expect(guest.lastResult()).toMatchObject({
      type: "command.result",
      requestId: "r1",
      ok: false,
      error: "Sign in to continue.",
    });
    expect(h.controller.getSnapshot().room).toBeNull();
    // Alice did not receive an error result or a bogus open state.
    expect(aliceSock.lastResult()).toBeUndefined();
    expect(aliceSock.lastState()).toMatchObject({ room: null });
  });

  it("opens room with vacant presenter, enforces single presenter and never auto-opens from socket connect", async () => {
    const h = setup();
    await h.connect(alice);
    // Merely connecting (like old ensureRoom) must NOT open the room.
    expect(h.controller.getSnapshot().room).toBeNull();
    expect(h.store.data).toBeNull();

    const bobSock = await h.connect(bob);
    await h.send(bobSock, { type: "room.open", requestId: "open-1" });
    expect(h.controller.getSnapshot().room?.presenter).toBeNull();
    expect(h.store.data).not.toBeNull();

    // Even the person who opened the room has no special close right while not presenter.
    await h.send(bobSock, { type: "room.close", requestId: "close-fail" });
    expect(bobSock.lastResult()).toMatchObject({
      requestId: "close-fail",
      ok: false,
      error: "Only the presenter can do that.",
    });
    expect(h.controller.getSnapshot().room).not.toBeNull();
  });

  it("supports claim, rejected concurrent claim, release and re-claim by another user", async () => {
    const h = setup();
    const a = await h.connect(alice);
    const b = await h.connect(bob);

    await h.send(a, { type: "room.open", requestId: "open" });
    await h.send(a, { type: "presenter.claim", requestId: "claim-a" });
    expect(a.lastResult()).toMatchObject({ requestId: "claim-a", ok: true });
    expect(h.controller.getSnapshot().room?.presenter?.userId).toBe("u1");

    await h.send(b, { type: "presenter.claim", requestId: "claim-b" });
    expect(b.lastResult()).toMatchObject({
      requestId: "claim-b",
      ok: false,
      error: "A presenter is already leading the session.",
    });
    // Conflict error is only sent to the requester.
    expect(a.lastResult()).toMatchObject({ requestId: "claim-a" });

    await h.send(a, { type: "presenter.release", requestId: "rel-a" });
    expect(h.controller.getSnapshot().room?.presenter).toBeNull();

    await h.send(b, { type: "presenter.claim", requestId: "claim-b2" });
    expect(h.controller.getSnapshot().room?.presenter?.userId).toBe("u2");
  });

  it("survives hibernation/restart via pocket note and wipes pocket note on close", async () => {
    const h = setup();
    const a = await h.connect(alice);

    await h.send(a, { type: "room.open", requestId: "open" });
    await h.send(a, { type: "presenter.claim", requestId: "claim" });
    await h.send(a, { type: "question.ask", requestId: "ask", body: "Question stored only in DO note" });

    // Simulate a brand new controller instance (fresh DO RAM after eviction/deploy).
    const controller2 = new SessionController({
      store: h.store,
      broadcaster: new RoomBroadcaster({
        allSockets: () => [],
      }),
      sockets: {
        participants: () => [alice],
        hasUser: (id: string) => id === alice.userId,
        identityOf: () => alice,
      },
      now: () => h.now(),
    });
    await controller2.restore();

    expect(controller2.getSnapshot().room?.activeQuestion?.body).toBe(
      "Question stored only in DO note",
    );
    expect(controller2.getSnapshot().room?.presenter?.userId).toBe("u1");

    await h.send(a, { type: "room.close", requestId: "close" });
    expect(h.store.data).toBeNull();
    expect(h.store.alarm).toBeNull();
    expect(h.store.clearCalls).toBe(1);
    expect(h.controller.getSnapshot().room).toBeNull();

    // Reopening starts completely empty — nothing survives from the old session.
    await h.send(a, { type: "room.open", requestId: "reopen" });
    expect(h.controller.getSnapshot().room).toMatchObject({
      activeQuestion: null,
      queue: [],
      answered: [],
      presenter: null,
    });
  });

  it("enforces question and hint rules over commands and never persists failed commands", async () => {
    const h = setup();
    const a = await h.connect(alice);
    const b = await h.connect(bob);

    await h.send(b, { type: "question.ask", requestId: "closed-ask", body: "Closed room question" });
    expect(b.lastResult()).toMatchObject({ ok: false, error: "The Brunch Room is not open yet." });

    await h.send(a, { type: "room.open", requestId: "open" });
    await h.send(b, { type: "question.ask", requestId: "q1", body: "First question from Bob" });
    const qid = h.controller.getSnapshot().room!.activeQuestion!.id;

    // Non-presenter cannot change status or add hints.
    const savesBefore = h.store.saveCalls;
    await h.send(b, { type: "question.status", requestId: "st-fail", questionId: qid, status: "answered" });
    expect(b.lastResult()).toMatchObject({ ok: false, error: "Only the presenter can do that." });
    await h.send(b, { type: "hint.add", requestId: "hint-no-presenter", questionId: qid, body: "Hint without presenter" });
    expect(b.lastResult()).toMatchObject({ ok: false, error: "Only the presenter can give hints." });
    expect(h.store.saveCalls).toBe(savesBefore);

    await h.send(a, { type: "presenter.claim", requestId: "claim" });
    const savesAfterClaim = h.store.saveCalls;

    // Even after a presenter is chosen, another user still cannot add hints.
    await h.send(b, { type: "hint.add", requestId: "hint-non-presenter", questionId: qid, body: "Bob's hint" });
    expect(b.lastResult()).toMatchObject({ ok: false, error: "Only the presenter can give hints." });
    expect(h.store.saveCalls).toBe(savesAfterClaim);

    // Presenter can add hints; once answered, hints are closed even for presenter.
    await h.send(a, { type: "hint.add", requestId: "hint-ok", questionId: qid, body: "Presenter's hint" });
    expect(a.lastResult()).toMatchObject({ requestId: "hint-ok", ok: true });
    expect(h.controller.getSnapshot().room?.hintsByQuestion[qid]).toHaveLength(1);

    await h.send(a, { type: "question.status", requestId: "st-ok", questionId: qid, status: "answered" });
    await h.send(a, { type: "hint.add", requestId: "hint-late", questionId: qid, body: "Too late hint" });
    expect(a.lastResult()).toMatchObject({ ok: false, error: "That question is already answered." });
  });

  it("holds presenter for 15s grace on last socket drop, cancels on reconnect and ignores multiple tabs", async () => {
    const h = setup();
    const tab1 = await h.connect(alice);
    const tab2 = await h.connect(alice);

    await h.send(tab1, { type: "room.open", requestId: "open" });
    await h.send(tab1, { type: "presenter.claim", requestId: "claim" });

    // Closing one of two tabs must NOT start the grace timer.
    await h.disconnect(tab1);
    expect(h.store.alarm).toBeNull();
    expect(h.controller.getSnapshot().room?.presenter?.userId).toBe("u1");

    // Closing the last tab starts the 15s countdown; room stays intact.
    await h.disconnect(tab2);
    const deadline = h.now() + PRESENTER_GRACE_MS;
    expect(h.store.alarm).toBe(deadline);
    expect(h.controller.getSnapshot().room?.presenter?.userId).toBe("u1");

    // Reconnects 10s later -> timer cancelled.
    h.advance(10_000);
    const tab3 = await h.connect(alice);
    expect(h.store.alarm).toBeNull();

    // Original deadline passes: stale alarm firing must not clear presenter.
    h.advance(6_000);
    await h.controller.onAlarm();
    expect(h.controller.getSnapshot().room?.presenter?.userId).toBe("u1");

    // Drops again and does not return within 15s -> seat clears, questions survive.
    await h.send(tab3, { type: "question.ask", requestId: "ask", body: "Question before disconnect" });
    await h.disconnect(tab3);
    h.advance(PRESENTER_GRACE_MS);
    await h.controller.onAlarm();

    expect(h.controller.getSnapshot().room?.presenter).toBeNull();
    expect(h.controller.getSnapshot().room?.activeQuestion?.body).toBe(
      "Question before disconnect",
    );
    expect(h.store.alarm).toBeNull();
  });

  it("ignores malformed frames and non-string messages without broadcasting", async () => {
    const h = setup();
    const a = await h.connect(alice);
    const countBefore = a.sent.length;

    await h.dispatcher.dispatch(a.asWs(), "not json");
    await h.dispatcher.dispatch(a.asWs(), new ArrayBuffer(4));
    await h.dispatcher.dispatch(a.asWs(), JSON.stringify({ type: "unknown.cmd", requestId: "x" }));

    expect(a.sent.length).toBe(countBefore);
    expect(h.controller.getSnapshot().room).toBeNull();
  });
});

describe("types smoke", () => {
  it("ClientCommand type matches protocol", () => {
    const cmd: ClientCommand = { type: "presenter.claim", requestId: "1" };
    expect(cmd.type).toBe("presenter.claim");
  });
});
