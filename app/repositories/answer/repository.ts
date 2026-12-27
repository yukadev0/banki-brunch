import { eq, sql } from "drizzle-orm";
import type { Database } from "~/db/client";
import { answer, question, user } from "~/db/schemas";

export type AnswerListItem = {
  id: string;
  questionId: string;
  authorId: string;
  authorName: string;
  body: string;
  isAccepted: boolean;
  createdAt: Date;
  updatedAt: Date;
  voteScore: number;
  viewerVote: -1 | 0 | 1;
};

export type CreateAnswerInput = {
  questionId: string;
  authorId: string;
  body: string;
};

export class AnswerRepository {
  constructor(private readonly db: Database) {}

  async findByQuestionId(questionId: string, viewerId?: string): Promise<AnswerListItem[]> {
    const voteScore = sql<number>`(select coalesce(sum(v.value), 0) from vote v where v.target_type = 'answer' and v.target_id = "answer".id)`;
    const viewerVote = viewerId
      ? sql<number>`(select coalesce(sum(v.value), 0) from vote v where v.target_type = 'answer' and v.target_id = "answer".id and v.user_id = ${viewerId})`
      : sql<number>`0`;

    const rows = await this.db
      .select({
        id: answer.id,
        questionId: answer.questionId,
        authorId: answer.authorId,
        authorName: user.name,
        body: answer.body,
        isAccepted: answer.isAccepted,
        createdAt: answer.createdAt,
        updatedAt: answer.updatedAt,
        voteScore,
        viewerVote,
      })
      .from(answer)
      .innerJoin(user, eq(answer.authorId, user.id))
      .where(eq(answer.questionId, questionId))
      .orderBy(sql`${answer.isAccepted} desc`, voteScore, answer.createdAt);

    return rows.map((row) => ({ ...row, viewerVote: toVoteValue(row.viewerVote) }));
  }

  async findById(id: string, viewerId?: string): Promise<AnswerListItem | null> {
    const voteScore = sql<number>`(select coalesce(sum(v.value), 0) from vote v where v.target_type = 'answer' and v.target_id = "answer".id)`;
    const viewerVote = viewerId
      ? sql<number>`(select coalesce(sum(v.value), 0) from vote v where v.target_type = 'answer' and v.target_id = "answer".id and v.user_id = ${viewerId})`
      : sql<number>`0`;

    const rows = await this.db
      .select({
        id: answer.id,
        questionId: answer.questionId,
        authorId: answer.authorId,
        authorName: user.name,
        body: answer.body,
        isAccepted: answer.isAccepted,
        createdAt: answer.createdAt,
        updatedAt: answer.updatedAt,
        voteScore,
        viewerVote,
      })
      .from(answer)
      .innerJoin(user, eq(answer.authorId, user.id))
      .where(eq(answer.id, id))
      .limit(1);

    const row = rows[0];
    return row ? { ...row, viewerVote: toVoteValue(row.viewerVote) } : null;
  }

  async create(input: CreateAnswerInput): Promise<string> {
    const id = crypto.randomUUID();
    await this.db.insert(answer).values({
      id,
      questionId: input.questionId,
      authorId: input.authorId,
      body: input.body,
    });
    return id;
  }

  async update(id: string, body: string): Promise<void> {
    await this.db
      .update(answer)
      .set({ body, updatedAt: new Date() })
      .where(eq(answer.id, id));
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(answer).where(eq(answer.id, id));
  }

  async setAccepted(id: string, accepted: boolean): Promise<void> {
    await this.db.update(answer).set({ isAccepted: accepted }).where(eq(answer.id, id));
  }

  async findByAuthorId(authorId: string): Promise<ProfileAnswer[]> {
    return this.db
      .select({
        id: answer.id,
        questionId: answer.questionId,
        questionTitle: question.title,
        body: answer.body,
        isAccepted: answer.isAccepted,
        createdAt: answer.createdAt,
      })
      .from(answer)
      .innerJoin(question, eq(answer.questionId, question.id))
      .where(eq(answer.authorId, authorId))
      .orderBy(sql`"answer"."created_at" desc`);
  }
}

export type ProfileAnswer = {
  id: string;
  questionId: string;
  questionTitle: string;
  body: string;
  isAccepted: boolean;
  createdAt: Date;
};

export function toVoteValue(value: number): -1 | 0 | 1 {
  return value > 0 ? 1 : value < 0 ? -1 : 0;
}
