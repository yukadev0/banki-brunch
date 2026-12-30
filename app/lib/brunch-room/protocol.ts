import { z } from "zod";

export const BRUNCH_ROOM_ID = "main";
export const BRUNCH_ROOM_TITLE = "Sunday Brunch Room";
export const BRUNCH_ROOM_WS_PATH = "/api/brunch-room/ws";

/** How long presenter keeps the seat after losing their last open socket. */
export const PRESENTER_GRACE_MS = 15_000;

export const roomQuestionStatusSchema = z.enum(["queued", "active", "answered"]);
export type RoomQuestionStatus = z.infer<typeof roomQuestionStatusSchema>;
export type RoomStatus = "open" | "closed";

export const participantItemSchema = z.object({
  userId: z.string(),
  name: z.string(),
  image: z.string().nullable(),
});
export type ParticipantItem = z.infer<typeof participantItemSchema>;

export const roomQuestionItemSchema = z.object({
  id: z.string(),
  authorId: z.string(),
  authorName: z.string(),
  body: z.string(),
  status: roomQuestionStatusSchema,
  createdAt: z.string(),
});
export type RoomQuestionItem = z.infer<typeof roomQuestionItemSchema>;

export const roomHintItemSchema = z.object({
  id: z.string(),
  roomQuestionId: z.string(),
  authorId: z.string(),
  authorName: z.string(),
  body: z.string(),
  createdAt: z.string(),
});
export type RoomHintItem = z.infer<typeof roomHintItemSchema>;

/** Shared room view pushed to every viewer. Viewer-specific flags (isPresenter) are derived locally. */
export const roomSessionSnapshotSchema = z.object({
  title: z.string(),
  presenter: participantItemSchema.nullable(),
  activeQuestion: roomQuestionItemSchema.nullable(),
  queue: z.array(roomQuestionItemSchema),
  answered: z.array(roomQuestionItemSchema),
  hintsByQuestion: z.record(z.string(), z.array(roomHintItemSchema)),
});
export type RoomSessionSnapshot = z.infer<typeof roomSessionSnapshotSchema>;

export type RoomHubSnapshot = {
  room: RoomSessionSnapshot | null;
  participants: ParticipantItem[];
};

export const roomHubSnapshotSchema = z.object({
  room: roomSessionSnapshotSchema.nullable(),
  participants: z.array(participantItemSchema),
});

const requestIdSchema = z.string().min(1).max(64);

export const clientCommandSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("room.open"), requestId: requestIdSchema }),
  z.object({ type: z.literal("room.close"), requestId: requestIdSchema }),
  z.object({ type: z.literal("presenter.claim"), requestId: requestIdSchema }),
  z.object({ type: z.literal("presenter.release"), requestId: requestIdSchema }),
  z.object({
    type: z.literal("question.ask"),
    requestId: requestIdSchema,
    body: z.string().max(20_000),
  }),
  z.object({
    type: z.literal("question.status"),
    requestId: requestIdSchema,
    questionId: z.string().min(1).max(100),
    status: z.string().max(32),
  }),
  z.object({
    type: z.literal("hint.add"),
    requestId: requestIdSchema,
    questionId: z.string().min(1).max(100),
    body: z.string().max(20_000),
  }),
]);
export type ClientCommand = z.infer<typeof clientCommandSchema>;

type OmitRequestId<T> = T extends { requestId: string } ? Omit<T, "requestId"> : never;
export type CommandInput = OmitRequestId<ClientCommand>;

export type CommandOutcome =
  | { ok: true; notice?: string }
  | { ok: false; error: string };

export type RoomCommandSender = (input: CommandInput) => Promise<CommandOutcome>;

export const serverEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("room.state"),
    room: roomSessionSnapshotSchema.nullable(),
    participants: z.array(participantItemSchema),
  }),
  z.object({
    type: z.literal("command.result"),
    requestId: z.string(),
    ok: z.boolean(),
    error: z.string().optional(),
    notice: z.string().optional(),
  }),
]);
export type ServerEvent = z.infer<typeof serverEventSchema>;

/** Persisted in the DO's own local storage (never in D1) and deleted when the room closes. */
export const persistedRoomSessionSchema = z.object({
  version: z.literal(1),
  title: z.string(),
  presenter: participantItemSchema.nullable(),
  disconnectDeadline: z.number().nullable(),
  questions: z.array(roomQuestionItemSchema),
  hints: z.array(roomHintItemSchema),
});
export type PersistedRoomSession = z.infer<typeof persistedRoomSessionSchema>;

export type SenderIdentity = {
  userId: string | null;
  name: string | null;
  image: string | null;
};

export const ANONYMOUS_SENDER: SenderIdentity = {
  userId: null,
  name: null,
  image: null,
};

export function parseClientCommand(raw: unknown): ClientCommand | null {
  if (typeof raw !== "string") return null;
  try {
    const result = clientCommandSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function parseServerEvent(raw: unknown): ServerEvent | null {
  if (typeof raw !== "string") return null;
  try {
    const result = serverEventSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
