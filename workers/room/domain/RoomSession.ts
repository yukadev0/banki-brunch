import { AppError, err, ok, type Result } from "~/lib/result";
import { roomHintSchema, roomQuestionSchema } from "~/lib/validation";
import {
  BRUNCH_ROOM_TITLE,
  PRESENTER_GRACE_MS,
  persistedRoomSessionSchema,
  type ParticipantItem,
  type PersistedRoomSession,
  type RoomHintItem,
  type RoomQuestionItem,
  type RoomQuestionStatus,
  type RoomSessionSnapshot,
} from "~/lib/brunch-room/protocol";
import { HintBoard } from "./HintBoard";
import { QuestionQueue } from "./QuestionQueue";

const QUESTION_STATUSES = new Set<string>(["queued", "active", "answered"]);

export type AuthorIdentity = {
  id: string;
  name: string;
};

/**
 * Aggregate root for one live Brunch Room session.
 *
 * Exists only while the room is open. Knows nothing about HTTP, WebSockets,
 * D1 or Cloudflare; it enforces domain invariants and serializes itself.
 */
export class RoomSession {
  private presenter: ParticipantItem | null;
  private disconnectDeadline: number | null;
  private readonly questions: QuestionQueue;
  private readonly hints: HintBoard;

  constructor(
    private readonly title: string = BRUNCH_ROOM_TITLE,
    state: {
      presenter?: ParticipantItem | null;
      disconnectDeadline?: number | null;
      questions?: RoomQuestionItem[];
      hints?: RoomHintItem[];
    } = {},
  ) {
    this.presenter = state.presenter ? { ...state.presenter } : null;
    this.disconnectDeadline = state.disconnectDeadline ?? null;
    this.questions = new QuestionQueue(state.questions ?? []);
    this.hints = new HintBoard(state.hints ?? []);
  }

  static create(): RoomSession {
    return new RoomSession(BRUNCH_ROOM_TITLE);
  }

  static fromPersisted(raw: unknown): RoomSession | null {
    const parsed = persistedRoomSessionSchema.safeParse(raw);
    if (!parsed.success) return null;
    const data = parsed.data;
    return new RoomSession(data.title, {
      presenter: data.presenter,
      disconnectDeadline: data.disconnectDeadline,
      questions: data.questions,
      hints: data.hints,
    });
  }

  toPersisted(): PersistedRoomSession {
    return {
      version: 1,
      title: this.title,
      presenter: this.presenter ? { ...this.presenter } : null,
      disconnectDeadline: this.disconnectDeadline,
      questions: this.questions.toArray(),
      hints: this.hints.toArray(),
    };
  }

  toSnapshot(): RoomSessionSnapshot {
    return {
      title: this.title,
      presenter: this.presenter ? { ...this.presenter } : null,
      activeQuestion: this.questions.active(),
      queue: this.questions.queued(),
      answered: this.questions.answered(),
      hintsByQuestion: this.hints.byQuestion(),
    };
  }

  get presenterUserId(): string | null {
    return this.presenter?.userId ?? null;
  }

  nextAlarmAt(): number | null {
    return this.disconnectDeadline;
  }

  claimPresenter(user: ParticipantItem): Result<null, AppError> {
    if (this.presenter) {
      return err(new AppError("A presenter is already leading the session.", "CONFLICT", 409));
    }
    this.presenter = { ...user };
    this.disconnectDeadline = null;
    return ok(null);
  }

  releasePresenter(userId: string): Result<null, AppError> {
    if (this.presenter?.userId !== userId) {
      return err(this.presenterRequiredError());
    }
    this.presenter = null;
    this.disconnectDeadline = null;
    return ok(null);
  }

  canClose(userId: string): Result<null, AppError> {
    if (this.presenter?.userId !== userId) {
      return err(this.presenterRequiredError());
    }
    return ok(null);
  }

  markPresenterOffline(nowMs: number): boolean {
    if (!this.presenter || this.disconnectDeadline !== null) return false;
    this.disconnectDeadline = nowMs + PRESENTER_GRACE_MS;
    return true;
  }

  markPresenterOnline(userId: string): boolean {
    if (this.presenter?.userId !== userId || this.disconnectDeadline === null) return false;
    this.disconnectDeadline = null;
    return true;
  }

  expirePresenterIfOffline(nowMs: number, isOnline: (userId: string) => boolean): boolean {
    if (!this.presenter || this.disconnectDeadline === null) return false;

    if (isOnline(this.presenter.userId)) {
      this.disconnectDeadline = null;
      return true;
    }
    if (nowMs < this.disconnectDeadline) return false;

    this.presenter = null;
    this.disconnectDeadline = null;
    return true;
  }

  askQuestion(author: AuthorIdentity, body: unknown, nowMs: number): Result<null, AppError> {
    const parsed = roomQuestionSchema.safeParse({ body });
    if (!parsed.success) {
      return err(this.validationError(parsed.error.issues[0]?.message ?? "Invalid question."));
    }
    this.questions.add({
      id: crypto.randomUUID(),
      authorId: author.id,
      authorName: author.name,
      body: parsed.data.body,
      createdAt: new Date(nowMs).toISOString(),
    });
    return ok(null);
  }

  addHint(
    author: AuthorIdentity,
    questionId: string,
    body: unknown,
    nowMs: number,
  ): Result<null, AppError> {
    if (this.presenter?.userId !== author.id) {
      return err(new AppError("Only the presenter can give hints.", "FORBIDDEN", 403));
    }
    const parsed = roomHintSchema.safeParse({ body });
    if (!parsed.success) {
      return err(this.validationError(parsed.error.issues[0]?.message ?? "Invalid hint."));
    }
    const question = this.questions.findById(questionId);
    if (!question) {
      return err(new AppError("Room question not found.", "NOT_FOUND", 404));
    }
    if (question.status === "answered") {
      return err(new AppError("That question is already answered.", "VALIDATION", 400));
    }
    this.hints.add({
      id: crypto.randomUUID(),
      roomQuestionId: question.id,
      authorId: author.id,
      authorName: author.name,
      body: parsed.data.body,
      createdAt: new Date(nowMs).toISOString(),
    });
    return ok(null);
  }

  setQuestionStatus(
    userId: string,
    questionId: string,
    status: unknown,
  ): Result<null, AppError> {
    if (this.presenter?.userId !== userId) {
      return err(this.presenterRequiredError());
    }
    if (typeof status !== "string" || !QUESTION_STATUSES.has(status)) {
      return err(this.validationError("Unknown question status."));
    }
    const changed = this.questions.setStatus(questionId, status as RoomQuestionStatus);
    if (!changed) {
      return err(new AppError("Room question not found.", "NOT_FOUND", 404));
    }
    return ok(null);
  }

  private presenterRequiredError(): AppError {
    return new AppError("Only the presenter can do that.", "FORBIDDEN", 403);
  }

  private validationError(message: string): AppError {
    return new AppError(message, "VALIDATION", 400);
  }
}
