import { and, desc, eq, sql } from "drizzle-orm";
import type { Database } from "~/db/client";
import { answer, question, questionTag, tag, user } from "~/db/schemas";
import { AppError } from "~/lib/result";
import { TagRepository } from "~/repositories/tag/repository";
import type {
  CreateQuestionInput,
  ListQuestionsOptions,
  QuestionDetail,
  QuestionListItem,
  UpdateQuestionInput,
} from "./types";

export class QuestionRepository {
  private readonly tags: TagRepository;

  constructor(private readonly db: Database) {
    this.tags = new TagRepository(db);
  }

  private async loadTags(): Promise<Map<string, string[]>> {
    const rows = await this.db
      .select({ questionId: questionTag.questionId, name: tag.name })
      .from(questionTag)
      .innerJoin(tag, eq(questionTag.tagId, tag.id));

    const map = new Map<string, string[]>();
    for (const row of rows) {
      const list = map.get(row.questionId) ?? [];
      list.push(row.name);
      map.set(row.questionId, list);
    }
    return map;
  }

  async findMany(options: ListQuestionsOptions = {}): Promise<QuestionListItem[]> {
    const conditions = [];
    if (options.authorId) conditions.push(eq(question.authorId, options.authorId));
    if (options.search) {
      const pattern = `%${options.search}%`;
      conditions.push(sql`(${question.title} like ${pattern} or ${question.body} like ${pattern})`);
    }
    if (options.filter === "unanswered") {
      conditions.push(sql`(select count(*) from answer a where a.question_id = "question".id) = 0`);
    }
    if (options.filter === "solved") {
      conditions.push(sql`"question".solved_answer_id is not null`);
    }
    if (options.tagSlug) {
      const ids = await this.tags.getQuestionIdsForSlug(options.tagSlug);
      if (ids.length === 0) return [];
      conditions.push(sql`"question".id in (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})`);
    }

    const voteScore = sql<number>`(select coalesce(sum(v.value), 0) from vote v where v.target_type = 'question' and v.target_id = "question".id)`;
    const answerCount = sql<number>`(select count(*) from answer a where a.question_id = "question".id)`;

    const orderBy =
      options.filter === "most_voted" ? desc(voteScore) : desc(question.createdAt);

    const rows = await this.db
      .select({
        id: question.id,
        title: question.title,
        body: question.body,
        authorId: question.authorId,
        authorName: user.name,
        solvedAnswerId: question.solvedAnswerId,
        createdAt: question.createdAt,
        updatedAt: question.updatedAt,
        answerCount,
        voteScore,
      })
      .from(question)
      .innerJoin(user, eq(question.authorId, user.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(orderBy);

    const tagsByQuestion = await this.loadTags();
    return rows.map((row) => ({
      ...row,
      tags: tagsByQuestion.get(row.id) ?? [],
    }));
  }

  async findById(id: string): Promise<QuestionDetail | null> {
    const voteScore = sql<number>`(select coalesce(sum(v.value), 0) from vote v where v.target_type = 'question' and v.target_id = "question".id)`;
    const answerCount = sql<number>`(select count(*) from answer a where a.question_id = "question".id)`;

    const rows = await this.db
      .select({
        id: question.id,
        title: question.title,
        body: question.body,
        authorId: question.authorId,
        authorName: user.name,
        authorEmail: user.email,
        solvedAnswerId: question.solvedAnswerId,
        createdAt: question.createdAt,
        updatedAt: question.updatedAt,
        answerCount,
        voteScore,
      })
      .from(question)
      .innerJoin(user, eq(question.authorId, user.id))
      .where(eq(question.id, id))
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    const tagsByQuestion = await this.loadTags();
    return { ...row, tags: tagsByQuestion.get(row.id) ?? [] };
  }

  private async replaceTags(questionId: string, tagSlugs: string[]): Promise<void> {
    const unique = [...new Set(tagSlugs.map((s) => s.trim().toLowerCase()).filter(Boolean))];
    const found = await this.tags.findBySlugs(unique);
    const idBySlug = new Map(found.map((row) => [row.slug, row.id]));
    if (unique.some((slug) => !idBySlug.has(slug))) {
      throw new AppError("Only existing tags can be selected.", "VALIDATION", 400);
    }

    await this.db.delete(questionTag).where(eq(questionTag.questionId, questionId));
    for (const slug of unique) {
      await this.db
        .insert(questionTag)
        .values({ questionId, tagId: idBySlug.get(slug)! })
        .onConflictDoNothing();
    }
  }

  async create(input: CreateQuestionInput): Promise<string> {
    const id = crypto.randomUUID();
    await this.db.insert(question).values({
      id,
      authorId: input.authorId,
      title: input.title,
      body: input.body,
    });
    await this.replaceTags(id, input.tagSlugs);
    return id;
  }

  async update(id: string, input: UpdateQuestionInput): Promise<void> {
    const fields: Partial<typeof question.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.title !== undefined) fields.title = input.title;
    if (input.body !== undefined) fields.body = input.body;
    await this.db.update(question).set(fields).where(eq(question.id, id));
    if (input.tagSlugs !== undefined) await this.replaceTags(id, input.tagSlugs);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(question).where(eq(question.id, id));
  }

  async setSolvedAnswer(id: string, answerId: string | null): Promise<void> {
    await this.db
      .update(question)
      .set({ solvedAnswerId: answerId, updatedAt: new Date() })
      .where(eq(question.id, id));
    await this.db.update(answer).set({ isAccepted: false }).where(eq(answer.questionId, id));
    if (answerId) {
      await this.db.update(answer).set({ isAccepted: true }).where(eq(answer.id, answerId));
    }
  }

  async getAnswerIdsForQuestion(id: string): Promise<string[]> {
    const rows = await this.db.select({ id: answer.id }).from(answer).where(eq(answer.questionId, id));
    return rows.map((row) => row.id);
  }
}
