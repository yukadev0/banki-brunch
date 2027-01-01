import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "~/db/client";
import * as schema from "~/db/schemas";
import { answer, question, questionTag, tag, user, vote } from "~/db/schemas";
import { AppError } from "~/lib/result";
import { AnswerRepository } from "~/repositories/answer/repository";
import { QuestionRepository } from "~/repositories/question/repository";
import { TagRepository } from "~/repositories/tag/repository";
import { UserRepository } from "~/repositories/user/repository";

type QueryMethod = "run" | "all" | "values" | "get";
type BuiltQuery = { sql: string; params: unknown[]; method: QueryMethod };

function createTestDb() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");

  const migrationsDir = join(process.cwd(), "drizzle", "migrations");
  const files = readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files) {
    sqlite.exec(readFileSync(join(migrationsDir, file), "utf-8"));
  }

  const batchCalls: BuiltQuery[][] = [];
  let singleWrites = 0;

  const runQuery = (sql: string, params: unknown[], method: QueryMethod) => {
    const stmt = sqlite.prepare(sql);
    stmt.setReturnArrays(true);
    if (method === "run") {
      stmt.run(...(params as never[]));
      return { rows: [] };
    }
    if (method === "get") {
      const row = stmt.get(...(params as never[]));
      return { rows: row ? [row] : [] };
    }
    return { rows: stmt.all(...(params as never[])) };
  };

  const db = drizzle(
    async (sql, params, method) => {
      if (method === "run") singleWrites += 1;
      return runQuery(sql, params, method);
    },
    async (queries) => {
      batchCalls.push(queries);
      sqlite.exec("BEGIN");
      try {
        const results = queries.map((q) => runQuery(q.sql, q.params, q.method));
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    { schema },
  ) as unknown as Database;

  return {
    db,
    close: () => sqlite.close(),
    batchCalls,
    resetCounts: () => {
      batchCalls.length = 0;
      singleWrites = 0;
    },
    getSingleWrites: () => singleWrites,
  };
}

type TestDb = ReturnType<typeof createTestDb>;

async function seedUser(t: TestDb, id: string, role: "user" | "admin" = "user") {
  await t.db.insert(user).values({
    id,
    name: `User ${id}`,
    email: `${id}@example.com`,
    role,
  });
}

async function seedTag(t: TestDb, slug: string) {
  const id = `tag-${slug}`;
  await t.db.insert(tag).values({ id, name: slug, slug });
  return id;
}

async function seedQuestion(
  t: TestDb,
  id: string,
  authorId: string,
  overrides: Partial<typeof question.$inferInsert> = {},
) {
  await t.db.insert(question).values({
    id,
    authorId,
    title: `Question ${id}`,
    body: `Body ${id}`,
    createdAt: new Date(Date.UTC(2026, 0, 1) + id.charCodeAt(id.length - 1) * 1000),
    ...overrides,
  });
}

describe("question and answer repositories (sqlite)", () => {
  let t: TestDb;
  let questions: QuestionRepository;
  let answers: AnswerRepository;
  let tags: TagRepository;
  let users: UserRepository;

  beforeEach(async () => {
    t = createTestDb();
    questions = new QuestionRepository(t.db);
    answers = new AnswerRepository(t.db);
    tags = new TagRepository(t.db);
    users = new UserRepository(t.db);
    await seedUser(t, "u1");
    await seedUser(t, "u2");
    await seedTag(t, "react");
    await seedTag(t, "cloudflare");
  });

  afterEach(() => {
    t?.close();
  });

  it("creates a question with its tags in one batch", async () => {
    t.resetCounts();
    const id = await questions.create({
      authorId: "u1",
      title: "How to query D1?",
      body: "Using Drizzle ORM",
      tagSlugs: ["react", "cloudflare", "react"],
    });

    expect(t.batchCalls).toHaveLength(1);
    expect(t.getSingleWrites()).toBe(0);

    const detail = await questions.findById(id);
    expect(detail?.title).toBe("How to query D1?");
    expect([...detail!.tags].sort()).toEqual(["cloudflare", "react"]);
  });

  it("rejects unknown tags without leaving partial rows behind", async () => {
    await expect(
      questions.create({
        authorId: "u1",
        title: "Orphan?",
        body: "Should not persist",
        tagSlugs: ["react", "missing-tag"],
      }),
    ).rejects.toBeInstanceOf(AppError);

    expect(await questions.findMany({ authorId: "u1" })).toHaveLength(0);
  });

  it("replaces tags on update atomically and leaves tags untouched when omitted", async () => {
    const id = await questions.create({
      authorId: "u1",
      title: "Original",
      body: "Body",
      tagSlugs: ["react", "cloudflare"],
    });

    t.resetCounts();
    await questions.update(id, { title: "Updated title", tagSlugs: ["cloudflare"] });
    expect(t.batchCalls).toHaveLength(1);
    expect(t.getSingleWrites()).toBe(0);

    let detail = await questions.findById(id);
    expect(detail?.title).toBe("Updated title");
    expect(detail?.tags).toEqual(["cloudflare"]);

    await expect(
      questions.update(id, { title: "Should not stick", tagSlugs: ["nope"] }),
    ).rejects.toBeInstanceOf(AppError);

    detail = await questions.findById(id);
    expect(detail?.title).toBe("Updated title");
    expect(detail?.tags).toEqual(["cloudflare"]);
  });

  it("deletes an answer's votes together with the answer in one batch", async () => {
    const qId = await questions.create({
      authorId: "u1",
      title: "Q1",
      body: "B1",
      tagSlugs: [],
    });
    const a1 = await answers.create({ questionId: qId, authorId: "u1", body: "A1" });
    const a2 = await answers.create({ questionId: qId, authorId: "u2", body: "A2" });

    await t.db.insert(vote).values([
      { id: "v-q", userId: "u2", targetType: "question", targetId: qId, value: 1 },
      { id: "v-a1-u1", userId: "u1", targetType: "answer", targetId: a1, value: 1 },
      { id: "v-a1-u2", userId: "u2", targetType: "answer", targetId: a1, value: 1 },
      { id: "v-a2-u1", userId: "u1", targetType: "answer", targetId: a2, value: -1 },
    ]);

    t.resetCounts();
    await answers.delete(a1);

    expect(t.batchCalls).toHaveLength(1);
    expect(t.getSingleWrites()).toBe(0);
    expect(await answers.findById(a1)).toBeNull();

    const remainingVotes = await t.db.select().from(vote);
    expect(remainingVotes.map((v) => v.id).sort()).toEqual(["v-a2-u1", "v-q"]);
  });

  it("deletes a question's votes and all of its answers' votes while preserving other questions", async () => {
    const q1 = await questions.create({
      authorId: "u1",
      title: "Q1",
      body: "B1",
      tagSlugs: ["react"],
    });
    const q2 = await questions.create({
      authorId: "u2",
      title: "Q2",
      body: "B2",
      tagSlugs: ["react"],
    });
    const a1 = await answers.create({ questionId: q1, authorId: "u2", body: "A1" });
    const a2 = await answers.create({ questionId: q1, authorId: "u1", body: "A2" });
    const a3 = await answers.create({ questionId: q2, authorId: "u1", body: "A3" });

    await t.db.insert(vote).values([
      { id: "v-q1", userId: "u2", targetType: "question", targetId: q1, value: 1 },
      { id: "v-q2", userId: "u1", targetType: "question", targetId: q2, value: 1 },
      { id: "v-a1", userId: "u1", targetType: "answer", targetId: a1, value: 1 },
      { id: "v-a2", userId: "u2", targetType: "answer", targetId: a2, value: -1 },
      { id: "v-a3", userId: "u2", targetType: "answer", targetId: a3, value: 1 },
    ]);

    t.resetCounts();
    await questions.delete(q1);

    expect(t.batchCalls).toHaveLength(1);
    expect(t.getSingleWrites()).toBe(0);
    expect(await questions.findById(q1)).toBeNull();

    const remainingAnswers = await t.db.select().from(answer);
    expect(remainingAnswers.map((a) => a.id)).toEqual([a3]);

    const remainingTags = await t.db.select().from(questionTag);
    expect(remainingTags).toEqual([{ questionId: q2, tagId: "tag-react" }]);

    const remainingVotes = await t.db.select().from(vote);
    expect(remainingVotes.map((v) => v.id).sort()).toEqual(["v-a3", "v-q2"]);
  });

  it("cleans up votes for questions with many answers in a single small batch", async () => {
    const qId = await questions.create({
      authorId: "u1",
      title: "Popular thread",
      body: "B",
      tagSlugs: [],
    });
    const answerIds = Array.from({ length: 150 }, (_, i) => `a-${i}`);
    await t.db.insert(answer).values(
      answerIds.map((id) => ({
        id,
        questionId: qId,
        authorId: "u2",
        body: `Answer ${id}`,
      })),
    );
    await t.db.insert(vote).values([
      { id: "v-q", userId: "u2", targetType: "question", targetId: qId, value: 1 },
      ...answerIds.map((id, i) => ({
        id: `v-${id}`,
        userId: "u1",
        targetType: "answer" as const,
        targetId: id,
        value: (i % 2 === 0 ? 1 : -1) as 1 | -1,
      })),
    ]);

    t.resetCounts();
    await questions.delete(qId);

    expect(t.batchCalls).toHaveLength(1);
    expect(t.getSingleWrites()).toBe(0);
    expect(await t.db.select().from(vote)).toHaveLength(0);
    expect(await t.db.select().from(answer)).toHaveLength(0);
  });

  it("updates solved answer and accepted flags in a single batch", async () => {
    const qId = await questions.create({
      authorId: "u1",
      title: "Solve me",
      body: "B",
      tagSlugs: [],
    });
    const a1 = await answers.create({ questionId: qId, authorId: "u2", body: "A1" });
    const a2 = await answers.create({ questionId: qId, authorId: "u2", body: "A2" });

    t.resetCounts();
    await questions.setSolvedAnswer(qId, a1);
    expect(t.batchCalls).toHaveLength(1);
    expect(t.getSingleWrites()).toBe(0);

    let detail = await questions.findById(qId);
    let answerRows = await answers.findByQuestionId(qId);
    expect(detail?.solvedAnswerId).toBe(a1);
    expect(answerRows.filter((a) => a.isAccepted).map((a) => a.id)).toEqual([a1]);

    await questions.setSolvedAnswer(qId, a2);
    detail = await questions.findById(qId);
    answerRows = await answers.findByQuestionId(qId);
    expect(detail?.solvedAnswerId).toBe(a2);
    expect(answerRows.filter((a) => a.isAccepted).map((a) => a.id)).toEqual([a2]);

    await questions.setSolvedAnswer(qId, null);
    detail = await questions.findById(qId);
    answerRows = await answers.findByQuestionId(qId);
    expect(detail?.solvedAnswerId).toBeNull();
    expect(answerRows.every((a) => !a.isAccepted)).toBe(true);
  });

  it("loads user profile records and sitemap question entries newest-first", async () => {
    expect(await users.findById("u1")).toEqual({
      id: "u1",
      name: "User u1",
      email: "u1@example.com",
      image: null,
      createdAt: expect.any(Date),
    });
    expect(await users.findById("missing")).toBeNull();

    const base = Date.UTC(2026, 0, 1);
    await t.db.insert(question).values([
      {
        id: "q-old",
        authorId: "u1",
        title: "Old",
        body: "B",
        createdAt: new Date(base),
        updatedAt: new Date(base + 1_000),
      },
      {
        id: "q-new",
        authorId: "u1",
        title: "New",
        body: "B",
        createdAt: new Date(base + 60_000),
        updatedAt: new Date(base + 120_000),
      },
    ]);

    const entries = await questions.findSitemapEntries();
    expect(entries.map((e) => e.id)).toEqual(["q-new", "q-old"]);
    expect(await questions.findSitemapEntries(1)).toHaveLength(1);
  });

  it("deletes a tag and its question links atomically", async () => {
    const qId = await questions.create({
      authorId: "u1",
      title: "Tagged",
      body: "B",
      tagSlugs: ["react", "cloudflare"],
    });

    t.resetCounts();
    await tags.deleteById("tag-react");
    expect(t.batchCalls).toHaveLength(1);
    expect(t.getSingleWrites()).toBe(0);

    expect(await tags.findById("tag-react")).toBeNull();
    const links = await t.db.select().from(questionTag).where(eq(questionTag.questionId, qId));
    expect(links).toEqual([{ questionId: qId, tagId: "tag-cloudflare" }]);
    expect(await questions.findById(qId)).not.toBeNull();
  });

  it("paginates newest questions and clamps out-of-range pages", async () => {
    const base = Date.UTC(2026, 0, 1);
    const rows = Array.from({ length: 25 }, (_, i) => ({
      id: `q-${String(i).padStart(2, "0")}`,
      authorId: i % 2 === 0 ? "u1" : "u2",
      title: `Question number ${i}`,
      body: "body",
      createdAt: new Date(base + i * 60_000),
    }));
    await t.db.insert(question).values(rows);

    const page1 = await questions.findPage({ page: 1 });
    expect(page1).toMatchObject({ page: 1, pageSize: 10, total: 25, totalPages: 3 });
    expect(page1.items).toHaveLength(10);
    expect(page1.items[0]?.id).toBe("q-24");

    const page2 = await questions.findPage({ page: 2 });
    expect(page2.page).toBe(2);
    expect(page2.items[0]?.id).toBe("q-14");
    expect(page2.items.at(-1)?.id).toBe("q-05");
    const pageIds = new Set([
      ...page1.items.map((r) => r.id),
      ...page2.items.map((r) => r.id),
    ]);
    expect(pageIds.size).toBe(20);

    const page3 = await questions.findPage({ page: 3 });
    expect(page3.page).toBe(3);
    expect(page3.items).toHaveLength(5);
    expect(page3.items.at(-1)?.id).toBe("q-00");

    const clampedHigh = await questions.findPage({ page: 99 });
    expect(clampedHigh.page).toBe(3);
    expect(clampedHigh.items.map((r) => r.id)).toEqual(page3.items.map((r) => r.id));

    const clampedLow = await questions.findPage({ page: 0 });
    expect(clampedLow.page).toBe(1);
  });

  it("paginates filtered, searched, and tag-scoped lists and handles empty tag matches", async () => {
    expect(await tags.findBySlug("react")).toBeTruthy();

    const base = Date.UTC(2026, 0, 1);
    const rows = Array.from({ length: 14 }, (_, i) => ({
      id: `q-${i}`,
      authorId: "u1",
      title: i < 12 ? `Drizzle topic ${i}` : `Unrelated ${i}`,
      body: "body",
      createdAt: new Date(base + i * 60_000),
      solvedAnswerId: i === 0 ? "ans-x" : null,
    }));
    await t.db.insert(question).values(rows);

    // Link the first 11 questions to react, then give q-0 a solved accepted answer.
    await t.db.insert(questionTag).values(
      rows.slice(0, 11).map((r) => ({ questionId: r.id, tagId: "tag-react" })),
    );
    await t.db.insert(answer).values({
      id: "ans-x",
      questionId: "q-0",
      authorId: "u2",
      body: "solved",
      isAccepted: true,
    });

    const taggedPage1 = await questions.findPage({ tagSlug: "react", page: 1, pageSize: 10 });
    expect(taggedPage1.total).toBe(11);
    expect(taggedPage1.totalPages).toBe(2);
    expect(taggedPage1.items).toHaveLength(10);

    const taggedPage2 = await questions.findPage({ tagSlug: "react", page: 2, pageSize: 10 });
    expect(taggedPage2.items).toHaveLength(1);
    for (const item of [...taggedPage1.items, ...taggedPage2.items]) {
      expect(item.tags).toEqual(["react"]);
    }

    const missingTag = await questions.findPage({ tagSlug: "does-not-exist" });
    expect(missingTag).toEqual({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
    });

    const unanswered = await questions.findPage({ filter: "unanswered", pageSize: 50 });
    expect(unanswered.total).toBe(13);

    const solved = await questions.findPage({ filter: "solved" });
    expect(solved.items.map((r) => r.id)).toEqual(["q-0"]);

    const searched = await questions.findPage({ search: "Drizzle topic", pageSize: 5 });
    expect(searched.total).toBe(12);
    expect(searched.totalPages).toBe(3);
    expect(searched.items).toHaveLength(5);

    // findMany stays unpaginated for profile lists.
    const mine = await questions.findMany({ authorId: "u1" });
    expect(mine).toHaveLength(14);

    const stats = await questions.getStats();
    expect(stats).toEqual({ questions: 14, answers: 1, solved: 1 });
  });
});
