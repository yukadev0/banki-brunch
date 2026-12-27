import { assertCanModify, assertSignedIn, type Actor } from "~/lib/permissions";
import { AppError, err, ok, type Result } from "~/lib/result";
import { roomHintSchema, roomQuestionSchema } from "~/lib/validation";
import type {
  ParticipantListItem,
  RoomHintListItem,
  RoomQuestionListItem,
  RoomQuestionStatus,
  RoomRecord,
  RoomRepository,
  RoomStatus,
} from "~/repositories/room/repository";

export type RoomSnapshot = {
  room: RoomRecord;
  activeQuestion: RoomQuestionListItem | null;
  queue: RoomQuestionListItem[];
  answered: RoomQuestionListItem[];
  hintsByQuestion: Record<string, RoomHintListItem[]>;
  participants: ParticipantListItem[];
  isHost: boolean;
};

export type RoomServiceDeps = {
  rooms: Pick<
    RoomRepository,
    | "findRoom"
    | "ensureRoom"
    | "setRoomStatus"
    | "touchParticipant"
    | "listParticipants"
    | "listQuestions"
    | "findQuestion"
    | "createQuestion"
    | "setQuestionStatus"
    | "clearActiveQuestion"
    | "listHints"
    | "createHint"
    | "activeQuestionId"
  >;
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  return new AppError("Something went wrong. Please try again.", "INTERNAL", 500);
}

function validationError(message: string): AppError {
  return new AppError(message, "VALIDATION", 400);
}

const questionStatuses = new Set<RoomQuestionStatus>(["queued", "active", "answered"]);
const roomStatuses = new Set<RoomStatus>(["open", "closed"]);

export async function getRoomSnapshot(
  deps: RoomServiceDeps,
  actor: Actor | null | undefined,
): Promise<Result<RoomSnapshot | null>> {
  try {
    const room = actor ? await deps.rooms.ensureRoom(actor.id) : await deps.rooms.findRoom();
    if (!room) return ok(null);
    if (actor) await deps.rooms.touchParticipant(room.id, actor.id);

    const [questions, hints, participants] = await Promise.all([
      deps.rooms.listQuestions(room.id),
      deps.rooms.listHints(room.id),
      deps.rooms.listParticipants(room.id),
    ]);

    const hintsByQuestion: Record<string, RoomHintListItem[]> = {};
    for (const hint of hints) {
      const list = hintsByQuestion[hint.roomQuestionId] ?? [];
      list.push(hint);
      hintsByQuestion[hint.roomQuestionId] = list;
    }

    const activeQuestion = questions.find((q) => q.status === "active") ?? null;
    return ok({
      room,
      activeQuestion,
      queue: questions.filter((q) => q.status === "queued"),
      answered: questions.filter((q) => q.status === "answered").reverse(),
      hintsByQuestion,
      participants,
      isHost: Boolean(actor && (actor.id === room.hostId || actor.role === "admin")),
    });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function askRoomQuestion(
  deps: RoomServiceDeps,
  actor: Actor | null | undefined,
  body: unknown,
): Promise<Result<{ id: string; status: RoomQuestionStatus }>> {
  try {
    assertSignedIn(actor);
    const parsed = roomQuestionSchema.safeParse({ body });
    if (!parsed.success) {
      return err(validationError(parsed.error.issues[0]?.message ?? "Invalid question."));
    }
    const room = await deps.rooms.ensureRoom(actor.id);
    if (room.status !== "open") {
      return err(new AppError("This Brunch Room is closed.", "FORBIDDEN", 403));
    }
    const activeId = await deps.rooms.activeQuestionId(room.id);
    const status: RoomQuestionStatus = activeId ? "queued" : "active";
    const id = await deps.rooms.createQuestion({
      roomId: room.id,
      authorId: actor.id,
      body: parsed.data.body,
      status,
    });
    return ok({ id, status });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function addRoomHint(
  deps: RoomServiceDeps,
  actor: Actor | null | undefined,
  roomQuestionId: string,
  body: unknown,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    const parsed = roomHintSchema.safeParse({ body });
    if (!parsed.success) {
      return err(validationError(parsed.error.issues[0]?.message ?? "Invalid hint."));
    }
    const room = await deps.rooms.ensureRoom(actor.id);
    if (room.status !== "open") {
      return err(new AppError("This Brunch Room is closed.", "FORBIDDEN", 403));
    }
    const question = await deps.rooms.findQuestion(roomQuestionId);
    if (!question || question.roomId !== room.id) {
      return err(new AppError("Room question not found.", "NOT_FOUND", 404));
    }
    if (question.status === "answered") {
      return err(new AppError("That question is already answered.", "VALIDATION", 400));
    }
    const id = await deps.rooms.createHint({
      roomQuestionId,
      authorId: actor.id,
      body: parsed.data.body,
    });
    return ok({ id });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function setRoomQuestionStatus(
  deps: RoomServiceDeps,
  actor: Actor | null | undefined,
  roomQuestionId: string,
  status: unknown,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    if (typeof status !== "string" || !questionStatuses.has(status as RoomQuestionStatus)) {
      return err(validationError("Unknown question status."));
    }
    const nextStatus = status as RoomQuestionStatus;
    const question = await deps.rooms.findQuestion(roomQuestionId);
    if (!question) return err(new AppError("Room question not found.", "NOT_FOUND", 404));
    const room = await deps.rooms.findRoom(question.roomId);
    if (!room) return err(new AppError("Brunch Room not found.", "NOT_FOUND", 404));
    assertCanModify(actor, room.hostId);

    if (nextStatus === "active") {
      await deps.rooms.clearActiveQuestion(room.id);
    }
    await deps.rooms.setQuestionStatus(roomQuestionId, nextStatus);
    return ok({ id: roomQuestionId });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function setRoomStatus(
  deps: RoomServiceDeps,
  actor: Actor | null | undefined,
  status: unknown,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    if (typeof status !== "string" || !roomStatuses.has(status as RoomStatus)) {
      return err(validationError("Unknown room status."));
    }
    const room = await deps.rooms.ensureRoom(actor.id);
    assertCanModify(actor, room.hostId);
    await deps.rooms.setRoomStatus(room.id, status as RoomStatus);
    return ok({ id: room.id });
  } catch (error) {
    return err(toAppError(error));
  }
}
