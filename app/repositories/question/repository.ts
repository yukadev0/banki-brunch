import { and, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { Database } from "~/db/client";
import { answer, question, questionTag, tag, user, vote } from "~/db/schemas";
import { AppError } from "~/lib/result";
import { TagRepository } from "~/repositories/tag/repository";
import {
  QUESTIONS_PAGE_SIZE,
  type CreateQuestionInput,
  type ListQuestionPageOptions,
  type ListQuestionsOptions,
  type QuestionDetail,
  type QuestionListItem,
  type QuestionPage,
  type UpdateQuestionInput,
} from "./types";

const voteScoreSql = sql<number>`(select coalesce(sum(v.value), 0) from vote v where v.target_type = 'question' and v.target_id = "question".id)`;
const answerCountSql = sql<number>`(select count(*) from answer a where a.question_id = "question".id)`;

type TagRow = { questionId: string; name: string };

function groupTags(rows: TagRow[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const row of rows) {
    const list = map.get(row.questionId) ?? [];
    list.push(row.name);
    map.set(row.questionId, list);
  }
  return map;
}

export class QuestionRepository {
  private readonly tags: TagRepository;

  constructor(private readonly db: Database) {
    this.tags = new TagRepository(db);
  }

  private async loadTags(questionIds: string[]): Promise<Map<string, string[]>> {
    if (questionIds.length === 0) return new Map();
    const rows = await this.db
      .select({ questionId: questionTag.questionId, name: tag.name })
      .from(questionTag)
      .innerJoin(tag, eq(questionTag.tagId, tag.id))
      .where(inArray(questionTag.questionId, questionIds));
    return groupTags(rows);
  }

  private buildFilters(options: ListQuestionsOptions): {
    where: SQL | undefined;
    orderBy: SQL;
  } {
    const conditions: SQL[] = [];
    if (options.authorId) conditions.push(eq(question.authorId, options.authorId));
    if (options.search) {
      const pattern = `%${options.search}%`;
      conditions.push(sql`(${question.title} like ${pattern} or ${question.body} like ${pattern})`);
    }
    if (options.filter === "unanswered") {
      conditions.push(sql`(select count(*) from answer a where a.question_id = "question".id) = 0`);
    }
    if (options.filter === "solved") {
      conditions.push(sql`${question.solvedAnswerId} is not null`);
    }
    if (options.tagSlug) {
      conditions.push(
        inArray(
          question.id,
          this.db
            .select({ id: questionTag.questionId })
            .from(questionTag)
            .innerJoin(tag, eq(questionTag.tagId, tag.id))
            .where(eq(tag.slug, options.tagSlug)),
        ),
      );
    }

    const orderBy =
      options.filter === "most_voted" ? desc(voteScoreSql) : desc(question.createdAt);
    return { where: conditions.length > 0 ? and(...conditions) : undefined, orderBy };
  }

  private listQuery(where: SQL | undefined, orderBy: SQL) {
    return this.db
      .select({
        id: question.id,
        title: question.title,
        body: question.body,
        authorId: question.authorId,
        authorName: user.name,
        solvedAnswerId: question.solvedAnswerId,
        createdAt: question.createdAt,
        updatedAt: question.updatedAt,
        answerCount: answerCountSql,
        voteScore: voteScoreSql,
      })
      .from(question)
      .innerJoin(user, eq(question.authorId, user.id))
      .where(where)
      .orderBy(orderBy)
      .$dynamic();
  }

  async findMany(options: ListQuestionsOptions = {}): Promise<QuestionListItem[]> {
    const { where, orderBy } = this.buildFilters(options);
    const rows = await this.listQuery(where, orderBy);
    const tagsByQuestion = await this.loadTags(rows.map((row) => row.id));
    return rows.map((row) => ({ ...row, tags: tagsByQuestion.get(row.id) ?? [] }));
  }

  async findPage(options: ListQuestionPageOptions = {}): Promise<QuestionPage> {
    const { where, orderBy } = this.buildFilters(options);
    const pageSize = Math.max(1, options.pageSize ?? QUESTIONS_PAGE_SIZE);
    const requestedPage = Math.max(1, Math.floor(options.page ?? 1));

    const [countRows, initialRows] = await this.db.batch([
      this.db.select({ total: sql<number>`count(*)` }).from(question).where(where),
      this.listQuery(where, orderBy)
        .limit(pageSize)
        .offset((requestedPage - 1) * pageSize),
    ]);

    const total = Number(countRows[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedPage, totalPages);

    // Re-query only when clamping moved the requested page (e.g. out-of-range ?page=).
    const rows =
      page === requestedPage
        ? initialRows
        : await this.listQuery(where, orderBy).limit(pageSize).offset((page - 1) * pageSize);
    const tagsByQuestion = await this.loadTags(rows.map((row) => row.id));

    return {
      items: rows.map((row) => ({ ...row, tags: tagsByQuestion.get(row.id) ?? [] })),
      page,
      pageSize,
      total,
      totalPages,
    };
  }

  async findById(id: string): Promise<QuestionDetail | null> {
    const [rows, tagRows] = await this.db.batch([
      this.db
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
          answerCount: answerCountSql,
          voteScore: voteScoreSql,
        })
        .from(question)
        .innerJoin(user, eq(question.authorId, user.id))
        .where(eq(question.id, id))
        .limit(1),
      this.db
        .select({ questionId: questionTag.questionId, name: tag.name })
        .from(questionTag)
        .innerJoin(tag, eq(questionTag.tagId, tag.id))
        .where(eq(questionTag.questionId, id)),
    ]);

    const row = rows[0];
    if (!row) return null;
    return { ...row, tags: groupTags(tagRows).get(row.id) ?? [] };
  }

  private async resolveTagIds(tagSlugs: string[]): Promise<string[]> {
    const unique = [...new Set(tagSlugs.map((s) => s.trim().toLowerCase()).filter(Boolean))];
    if (unique.length === 0) return [];
    const found = await this.tags.findBySlugs(unique);
    const idBySlug = new Map(found.map((row) => [row.slug, row.id]));
    if (unique.some((slug) => !idBySlug.has(slug))) {
      throw new AppError("Only existing tags can be selected.", "VALIDATION", 400);
    }
    return unique.map((slug) => idBySlug.get(slug)!);
  }

  private insertTagStatements(
    questionId: string,
    tagIds: string[],
  ): BatchItem<"sqlite">[] {
    return tagIds.map((tagId) =>
      this.db
        .insert(questionTag)
        .values({ questionId, tagId })
        .onConflictDoNothing(),
    );
  }

  private replaceTagStatements(
    questionId: string,
    tagIds: string[],
  ): BatchItem<"sqlite">[] {
    return [
      this.db.delete(questionTag).where(eq(questionTag.questionId, questionId)),
      ...this.insertTagStatements(questionId, tagIds),
    ];
  }

  async create(input: CreateQuestionInput): Promise<string> {
    const id = crypto.randomUUID();
    const tagIds = await this.resolveTagIds(input.tagSlugs);
    await this.db.batch([
      this.db.insert(question).values({
        id,
        authorId: input.authorId,
        title: input.title,
        body: input.body,
      }),
      ...this.insertTagStatements(id, tagIds),
    ]);
    return id;
  }

  async update(id: string, input: UpdateQuestionInput): Promise<void> {
    const fields: Partial<typeof question.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.title !== undefined) fields.title = input.title;
    if (input.body !== undefined) fields.body = input.body;

    const tagStatements: BatchItem<"sqlite">[] =
      input.tagSlugs !== undefined
        ? this.replaceTagStatements(id, await this.resolveTagIds(input.tagSlugs))
        : [];

    await this.db.batch([
      this.db.update(question).set(fields).where(eq(question.id, id)),
      ...tagStatements,
    ]);
  }

  async delete(id: string): Promise<void> {
    // vote.targetId is polymorphic (no FK), so clean up question and answer votes explicitly.
    await this.db.batch([
      this.db
        .delete(vote)
        .where(and(eq(vote.targetType, "question"), eq(vote.targetId, id))),
      this.db
        .delete(vote)
        .where(
          and(
            eq(vote.targetType, "answer"),
            inArray(
              vote.targetId,
              this.db
                .select({ id: answer.id })
                .from(answer)
                .where(eq(answer.questionId, id)),
            ),
          ),
        ),
      this.db.delete(question).where(eq(question.id, id)),
    ]);
  }

  async setSolvedAnswer(id: string, answerId: string | null): Promise<void> {
    const acceptStatements: BatchItem<"sqlite">[] = answerId
      ? [
          this.db
            .update(answer)
            .set({ isAccepted: true })
            .where(and(eq(answer.id, answerId), eq(answer.questionId, id))),
        ]
      : [];

    await this.db.batch([
      this.db
        .update(question)
        .set({ solvedAnswerId: answerId, updatedAt: new Date() })
        .where(eq(question.id, id)),
      this.db
        .update(answer)
        .set({ isAccepted: false })
        .where(eq(answer.questionId, id)),
      ...acceptStatements,
    ]);
  }

  async getAnswerIdsForQuestion(id: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: answer.id })
      .from(answer)
      .where(eq(answer.questionId, id));
    return rows.map((row) => row.id);
  }

  async findSitemapEntries(
    limit = 50_000,
  ): Promise<{ id: string; updatedAt: Date }[]> {
    return this.db
      .select({ id: question.id, updatedAt: question.updatedAt })
      .from(question)
      .orderBy(desc(question.createdAt))
      .limit(limit);
  }

  async getStats(): Promise<{ questions: number; answers: number; solved: number }> {
    const [questionRows, answerRows, solvedRows] = await this.db.batch([
      this.db.select({ total: sql<number>`count(*)` }).from(question),
      this.db.select({ total: sql<number>`count(*)` }).from(answer),
      this.db
        .select({ total: sql<number>`count(*)` })
        .from(question)
        .where(sql`${question.solvedAnswerId} is not null`),
    ]);
    return {
      questions: Number(questionRows[0]?.total ?? 0),
      answers: Number(answerRows[0]?.total ?? 0),
      solved: Number(solvedRows[0]?.total ?? 0),
    };
  }
}
