import { and, asc, desc, eq } from "drizzle-orm";
import type { Database } from "~/db/client";
import { brunchRoom, roomHint, roomParticipant, roomQuestion, user } from "~/db/schemas";

export type RoomRecord = typeof brunchRoom.$inferSelect;
export type RoomStatus = RoomRecord["status"];
export type RoomQuestionStatus = typeof roomQuestion.$inferSelect["status"];

export type ParticipantListItem = {
  userId: string;
  name: string;
  image: string | null;
  lastSeenAt: Date;
};

export type RoomQuestionListItem = {
  id: string;
  roomId: string;
  authorId: string;
  authorName: string;
  body: string;
  status: RoomQuestionStatus;
  createdAt: Date;
};

export type RoomHintListItem = {
  id: string;
  roomQuestionId: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: Date;
};

export const MAIN_ROOM_ID = "main";
export const MAIN_ROOM_TITLE = "Sunday Brunch Room";

export class RoomRepository {
  constructor(private readonly db: Database) {}

  async findRoom(roomId = MAIN_ROOM_ID): Promise<RoomRecord | null> {
    const rows = await this.db
      .select()
      .from(brunchRoom)
      .where(eq(brunchRoom.id, roomId))
      .limit(1);
    return rows[0] ?? null;
  }

  async ensureRoom(hostId: string): Promise<RoomRecord> {
    await this.db
      .insert(brunchRoom)
      .values({ id: MAIN_ROOM_ID, title: MAIN_ROOM_TITLE, hostId })
      .onConflictDoNothing();
    const room = await this.findRoom();
    if (!room) throw new Error("Failed to initialize Brunch Room.");
    return room;
  }

  async setRoomStatus(roomId: string, status: RoomStatus): Promise<void> {
    await this.db.update(brunchRoom).set({ status }).where(eq(brunchRoom.id, roomId));
  }

  async touchParticipant(roomId: string, userId: string): Promise<void> {
    const now = new Date();
    await this.db
      .insert(roomParticipant)
      .values({ roomId, userId, joinedAt: now, lastSeenAt: now })
      .onConflictDoUpdate({
        target: [roomParticipant.roomId, roomParticipant.userId],
        set: { lastSeenAt: now },
      });
  }

  async listParticipants(roomId: string): Promise<ParticipantListItem[]> {
    return this.db
      .select({
        userId: roomParticipant.userId,
        name: user.name,
        image: user.image,
        lastSeenAt: roomParticipant.lastSeenAt,
      })
      .from(roomParticipant)
      .innerJoin(user, eq(roomParticipant.userId, user.id))
      .where(eq(roomParticipant.roomId, roomId))
      .orderBy(desc(roomParticipant.lastSeenAt));
  }

  async listQuestions(roomId: string): Promise<RoomQuestionListItem[]> {
    return this.db
      .select({
        id: roomQuestion.id,
        roomId: roomQuestion.roomId,
        authorId: roomQuestion.authorId,
        authorName: user.name,
        body: roomQuestion.body,
        status: roomQuestion.status,
        createdAt: roomQuestion.createdAt,
      })
      .from(roomQuestion)
      .innerJoin(user, eq(roomQuestion.authorId, user.id))
      .where(eq(roomQuestion.roomId, roomId))
      .orderBy(asc(roomQuestion.createdAt));
  }

  async findQuestion(id: string): Promise<RoomQuestionListItem | null> {
    const rows = await this.db
      .select({
        id: roomQuestion.id,
        roomId: roomQuestion.roomId,
        authorId: roomQuestion.authorId,
        authorName: user.name,
        body: roomQuestion.body,
        status: roomQuestion.status,
        createdAt: roomQuestion.createdAt,
      })
      .from(roomQuestion)
      .innerJoin(user, eq(roomQuestion.authorId, user.id))
      .where(eq(roomQuestion.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async createQuestion(input: {
    roomId: string;
    authorId: string;
    body: string;
    status: RoomQuestionStatus;
  }): Promise<string> {
    const id = crypto.randomUUID();
    await this.db.insert(roomQuestion).values({ id, ...input });
    return id;
  }

  async setQuestionStatus(id: string, status: RoomQuestionStatus): Promise<void> {
    await this.db.update(roomQuestion).set({ status }).where(eq(roomQuestion.id, id));
  }

  async clearActiveQuestion(roomId: string): Promise<void> {
    await this.db
      .update(roomQuestion)
      .set({ status: "queued" })
      .where(and(eq(roomQuestion.roomId, roomId), eq(roomQuestion.status, "active")));
  }

  async listHints(roomId: string): Promise<RoomHintListItem[]> {
    return this.db
      .select({
        id: roomHint.id,
        roomQuestionId: roomHint.roomQuestionId,
        authorId: roomHint.authorId,
        authorName: user.name,
        body: roomHint.body,
        createdAt: roomHint.createdAt,
      })
      .from(roomHint)
      .innerJoin(roomQuestion, eq(roomHint.roomQuestionId, roomQuestion.id))
      .innerJoin(user, eq(roomHint.authorId, user.id))
      .where(eq(roomQuestion.roomId, roomId))
      .orderBy(asc(roomHint.createdAt));
  }

  async createHint(input: {
    roomQuestionId: string;
    authorId: string;
    body: string;
  }): Promise<string> {
    const id = crypto.randomUUID();
    await this.db.insert(roomHint).values({ id, ...input });
    return id;
  }

  async activeQuestionId(roomId: string): Promise<string | null> {
    const rows = await this.db
      .select({ id: roomQuestion.id })
      .from(roomQuestion)
      .where(and(eq(roomQuestion.roomId, roomId), eq(roomQuestion.status, "active")))
      .limit(1);
    return rows[0]?.id ?? null;
  }
}
