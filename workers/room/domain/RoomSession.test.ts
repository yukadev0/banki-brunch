import { describe, expect, it } from "vitest";
import { PRESENTER_GRACE_MS } from "~/lib/brunch-room/protocol";
import { HintBoard } from "./HintBoard";
import { QuestionQueue } from "./QuestionQueue";
import { RoomSession } from "./RoomSession";

const alice = { userId: "u1", name: "Alice", image: null };
const bob = { userId: "u2", name: "Bob", image: null };

describe("QuestionQueue", () => {
  it("makes the first question active, queues the rest and promotes by demoting active to queued", () => {
    const queue = new QuestionQueue();
    const q1 = queue.add({
      id: "q1",
      authorId: "u1",
      authorName: "Alice",
      body: "First question?",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    const q2 = queue.add({
      id: "q2",
      authorId: "u2",
      authorName: "Bob",
      body: "Second question?",
      createdAt: "2026-01-01T00:00:01.000Z",
    });

    expect(q1.status).toBe("active");
    expect(q2.status).toBe("queued");
    expect(queue.active()?.id).toBe("q1");
    expect(queue.queued().map((q) => q.id)).toEqual(["q2"]);

    expect(queue.setStatus("q2", "active")).toBe(true);
    expect(queue.active()?.id).toBe("q2");
    expect(queue.queued().map((q) => q.id)).toEqual(["q1"]);
    expect(queue.setStatus("missing", "active")).toBe(false);

    queue.setStatus("q2", "answered");
    queue.setStatus("q1", "answered");
    expect(queue.answered().map((q) => q.id)).toEqual(["q2", "q1"]);
  });
});

describe("HintBoard", () => {
  it("groups hints by question without leaking internal references", () => {
    const board = new HintBoard();
    board.add({
      id: "h1",
      roomQuestionId: "q1",
      authorId: "u1",
      authorName: "Alice",
      body: "Check bindings",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    const grouped = board.byQuestion();
    grouped.q1[0].body = "mutated";
    expect(board.byQuestion().q1[0].body).toBe("Check bindings");
  });
});

describe("RoomSession", () => {
  it("starts with an empty presenter seat and lets anyone claim only when vacant", () => {
    const session = RoomSession.create();
    expect(session.presenterUserId).toBeNull();

    expect(session.claimPresenter(alice).ok).toBe(true);
    const duplicate = session.claimPresenter(bob);
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) expect(duplicate.error.message).toBe("A presenter is already leading the session.");
    expect(session.presenterUserId).toBe("u1");
  });

  it("release clears the seat without closing the room or losing questions", () => {
    const session = RoomSession.create();
    session.claimPresenter(alice);
    expect(session.askQuestion({ id: "u1", name: "Alice" }, "How do I test a Durable Object session?", 1_000).ok).toBe(true);

    const nonPresenterRelease = session.releasePresenter("u2");
    expect(nonPresenterRelease.ok).toBe(false);

    expect(session.releasePresenter("u1").ok).toBe(true);
    expect(session.presenterUserId).toBeNull();
    expect(session.toSnapshot().activeQuestion?.body).toBe("How do I test a Durable Object session?");
    expect(session.claimPresenter(bob).ok).toBe(true);
  });

  it("enforces presenter-only status changes and closing", () => {
    const session = RoomSession.create();
    session.claimPresenter(alice);
    session.askQuestion({ id: "u2", name: "Bob" }, "Why does my queue stop after one question?", 1_000);
    const qid = session.toSnapshot().activeQuestion!.id;

    const forbidden = session.setQuestionStatus("u2", qid, "answered");
    expect(forbidden.ok).toBe(false);
    if (!forbidden.ok) expect(forbidden.error.message).toBe("Only the presenter can do that.");

    expect(session.canClose("u2").ok).toBe(false);
    expect(session.canClose("u1").ok).toBe(true);
    expect(session.setQuestionStatus("u1", qid, "answered").ok).toBe(true);
    expect(session.toSnapshot().answered.map((q) => q.id)).toEqual([qid]);
  });

  it("allows only the presenter to add hints and rejects hints on answered questions", () => {
    const session = RoomSession.create();
    expect(session.askQuestion({ id: "u1", name: "Alice" }, "short", 1_000).ok).toBe(false);
    expect(session.askQuestion({ id: "u1", name: "Alice" }, "A valid question about Workers?", 1_000).ok).toBe(true);
    const qid = session.toSnapshot().activeQuestion!.id;

    // Without a presenter, nobody can add hints.
    const noPresenter = session.addHint({ id: "u1", name: "Alice" }, qid, "Valid hint text", 1_500);
    expect(noPresenter.ok).toBe(false);
    if (!noPresenter.ok) expect(noPresenter.error.message).toBe("Only the presenter can give hints.");

    session.claimPresenter(alice);

    // Non-presenter is rejected even when signed in and question is open.
    const nonPresenter = session.addHint({ id: "u2", name: "Bob" }, qid, "Valid hint text", 2_000);
    expect(nonPresenter.ok).toBe(false);
    if (!nonPresenter.ok) expect(nonPresenter.error.message).toBe("Only the presenter can give hints.");
    expect(session.toSnapshot().hintsByQuestion[qid]).toBeUndefined();

    // Presenter is still subject to validation rules.
    expect(session.addHint({ id: "u1", name: "Alice" }, qid, "ok", 2_000).ok).toBe(false);
    expect(session.addHint({ id: "u1", name: "Alice" }, qid, "Check ctx.storage.put()", 2_000).ok).toBe(true);
    expect(session.toSnapshot().hintsByQuestion[qid]).toHaveLength(1);

    session.setQuestionStatus("u1", qid, "answered");
    const hintAfterAnswer = session.addHint({ id: "u1", name: "Alice" }, qid, "Another hint", 3_000);
    expect(hintAfterAnswer.ok).toBe(false);
    if (!hintAfterAnswer.ok) expect(hintAfterAnswer.error.message).toBe("That question is already answered.");
  });

  it("holds presenter seat for grace period across disconnects and expires only after deadline", () => {
    const session = RoomSession.create();
    session.claimPresenter(alice);
    const start = 100_000;

    expect(session.markPresenterOffline(start)).toBe(true);
    const deadline = session.nextAlarmAt()!;
    expect(deadline).toBe(start + PRESENTER_GRACE_MS);

    // Second socket drop or alarm before deadline must not clear presenter.
    expect(session.expirePresenterIfOffline(start + 5_000, () => false)).toBe(false);
    expect(session.presenterUserId).toBe("u1");

    // Reconnect before deadline cancels the timer.
    expect(session.markPresenterOnline("u1")).toBe(true);
    expect(session.nextAlarmAt()).toBeNull();
    expect(session.expirePresenterIfOffline(deadline + 10_000, () => false)).toBe(false);

    // New disconnect reaches deadline while offline -> cleared, questions untouched.
    session.askQuestion({ id: "u2", name: "Bob" }, "Question that should survive disconnect", start);
    session.markPresenterOffline(deadline + 20_000);
    expect(session.expirePresenterIfOffline(deadline + 34_999, () => false)).toBe(false);
    expect(session.expirePresenterIfOffline(deadline + 35_000, () => false)).toBe(true);
    expect(session.presenterUserId).toBeNull();
    expect(session.toSnapshot().activeQuestion?.body).toBe("Question that should survive disconnect");
  });

  it("keeps presenter when alarm fires but a socket is already back online", () => {
    const session = RoomSession.create();
    session.claimPresenter(alice);
    session.markPresenterOffline(1_000);
    const deadline = session.nextAlarmAt()!;

    expect(session.expirePresenterIfOffline(deadline + 1_000, (id) => id === "u1")).toBe(true);
    expect(session.presenterUserId).toBe("u1");
    expect(session.nextAlarmAt()).toBeNull();
  });

  it("round-trips through persistence and ignores corrupted snapshots", () => {
    const session = RoomSession.create();
    session.claimPresenter(alice);
    session.askQuestion({ id: "u1", name: "Alice" }, "Round-trip serialization question?", 5_000);
    const qid = session.toSnapshot().activeQuestion!.id;
    session.addHint({ id: "u1", name: "Alice" }, qid, "Serialization hint", 6_000);
    session.markPresenterOffline(10_000);

    const restored = RoomSession.fromPersisted(JSON.parse(JSON.stringify(session.toPersisted())));
    expect(restored).not.toBeNull();
    expect(restored!.toPersisted()).toEqual(session.toPersisted());
    expect(restored!.nextAlarmAt()).toBe(session.nextAlarmAt());

    expect(RoomSession.fromPersisted({ version: 99 })).toBeNull();
    expect(RoomSession.fromPersisted(null)).toBeNull();
  });
});
