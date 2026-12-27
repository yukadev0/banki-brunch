import { describe, expect, it } from "vitest";
import type { Result } from "~/lib/result";
import type {
  RoomHintListItem,
  RoomQuestionListItem,
  RoomQuestionStatus,
  RoomRecord,
} from "~/repositories/room/repository";
import {
  addRoomHint,
  askRoomQuestion,
  getRoomSnapshot,
  setRoomQuestionStatus,
  setRoomStatus,
  type RoomServiceDeps,
} from "./room.service";

const now = new Date("2026-01-01T00:00:00Z");

function expectStatus<T>(result: Result<T>, status: number) {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error).toMatchObject({ status });
}

function createFakeRoom() {
  const room: RoomRecord = {
    id: "main",
    title: "Sunday Brunch Room",
    hostId: "u1",
    status: "open",
    createdAt: now,
  };
  let nextId = 1;
  const questions: RoomQuestionListItem[] = [];
  const hints: RoomHintListItem[] = [];
  const participants = new Map<string, { userId: string; name: string; image: null; lastSeenAt: Date }>();
  const names: Record<string, string> = { u1: "Alice", u2: "Bob", u3: "Carol" };

  const deps: RoomServiceDeps = {
    rooms: {
      findRoom: async (id = "main") => (room.id === id ? { ...room } : null),
      ensureRoom: async () => ({ ...room }),
      setRoomStatus: async (_id, status) => {
        room.status = status;
      },
      touchParticipant: async (_roomId, userId) => {
        participants.set(userId, { userId, name: names[userId] ?? userId, image: null, lastSeenAt: now });
      },
      listParticipants: async () => [...participants.values()],
      listQuestions: async () => questions.map((q) => ({ ...q })),
      findQuestion: async (id) => questions.find((q) => q.id === id) ?? null,
      createQuestion: async ({ roomId, authorId, body, status }) => {
        const id = `rq${nextId++}`;
        questions.push({
          id,
          roomId,
          authorId,
          authorName: names[authorId] ?? authorId,
          body,
          status,
          createdAt: now,
        });
        return id;
      },
      setQuestionStatus: async (id, status: RoomQuestionStatus) => {
        const target = questions.find((q) => q.id === id);
        if (target) target.status = status;
      },
      clearActiveQuestion: async () => {
        for (const q of questions) if (q.status === "active") q.status = "queued";
      },
      listHints: async () => hints.map((h) => ({ ...h })),
      createHint: async ({ roomQuestionId, authorId, body }) => {
        const id = `rh${nextId++}`;
        hints.push({
          id,
          roomQuestionId,
          authorId,
          authorName: names[authorId] ?? authorId,
          body,
          createdAt: now,
        });
        return id;
      },
      activeQuestionId: async () => questions.find((q) => q.status === "active")?.id ?? null,
    },
  };

  return { deps, room, questions, hints };
}

describe("room service", () => {
  it("activates the first question and queues the next one", async () => {
    const { deps } = createFakeRoom();
    const first = await askRoomQuestion(deps, { id: "u2" }, "What is the best way to learn SQL?");
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.value.status).toBe("active");

    const second = await askRoomQuestion(deps, { id: "u3" }, "How do I structure Drizzle schemas?");
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.value.status).toBe("queued");
  });

  it("requires sign-in and validates question and hint length", async () => {
    const { deps } = createFakeRoom();
    expectStatus(await askRoomQuestion(deps, null, "A sufficiently long question."), 401);
    expectStatus(await askRoomQuestion(deps, { id: "u2" }, "short"), 400);
    expectStatus(await addRoomHint(deps, { id: "u2" }, "rq1", "x"), 400);
  });

  it("groups hints by question and marks host status", async () => {
    const { deps } = createFakeRoom();
    const asked = await askRoomQuestion(deps, { id: "u2" }, "What is the best way to learn SQL?");
    if (!asked.ok) throw new Error("expected question");
    const hint = await addRoomHint(deps, { id: "u3" }, asked.value.id, "Try SQLite tutorials first.");
    expect(hint.ok).toBe(true);

    const snapshot = await getRoomSnapshot(deps, { id: "u1" });
    expect(snapshot.ok).toBe(true);
    if (snapshot.ok && snapshot.value) {
      expect(snapshot.value.isHost).toBe(true);
      expect(snapshot.value.activeQuestion?.id).toBe(asked.value.id);
      expect(snapshot.value.hintsByQuestion[asked.value.id]).toHaveLength(1);
      expect(snapshot.value.participants).toHaveLength(1);
    }
    const guest = await getRoomSnapshot(deps, null);
    expect(guest.ok).toBe(true);
    if (guest.ok) expect(guest.value?.isHost).toBe(false);
  });

  it("only lets the host manage the queue and room status", async () => {
    const { deps } = createFakeRoom();
    const asked = await askRoomQuestion(deps, { id: "u2" }, "What is the best way to learn SQL?");
    if (!asked.ok) throw new Error("expected question");

    expect((await setRoomQuestionStatus(deps, { id: "u2" }, asked.value.id, "answered")).ok).toBe(false);
    expect((await setRoomQuestionStatus(deps, { id: "u1" }, asked.value.id, "answered")).ok).toBe(true);
    expect((await setRoomStatus(deps, { id: "u2" }, "closed")).ok).toBe(false);
    expect((await setRoomStatus(deps, { id: "u1" }, "closed")).ok).toBe(true);

    expectStatus(await askRoomQuestion(deps, { id: "u3" }, "Another question for the room?"), 403);
  });

  it("rejects hints for answered questions", async () => {
    const { deps } = createFakeRoom();
    const asked = await askRoomQuestion(deps, { id: "u2" }, "What is the best way to learn SQL?");
    if (!asked.ok) throw new Error("expected question");
    await setRoomQuestionStatus(deps, { id: "u1" }, asked.value.id, "answered");
    expectStatus(await addRoomHint(deps, { id: "u3" }, asked.value.id, "Try SQLite tutorials first."), 400);
  });
});
