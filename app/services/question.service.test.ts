import { describe, expect, it } from "vitest";
import type { QuestionDetail, QuestionListItem } from "~/repositories/question/types";
import {
  createQuestion,
  deleteQuestion,
  markQuestionSolved,
  updateQuestion,
  type QuestionServiceDeps,
} from "./question.service";

const now = new Date("2026-01-01T00:00:00Z");

function sample(overrides: Partial<QuestionDetail> = {}): QuestionDetail {
  return {
    id: "q1",
    title: "How do I use D1 with Drizzle?",
    body: "I am trying to connect a Cloudflare Worker to a D1 database.",
    authorId: "u1",
    authorName: "Alice",
    authorEmail: "alice@example.com",
    solvedAnswerId: null,
    createdAt: now,
    updatedAt: now,
    answerCount: 1,
    voteScore: 3,
    tags: ["cloudflare"],
    ...overrides,
  };
}

function fakeDeps(question: QuestionDetail | null = sample()): QuestionServiceDeps {
  return {
    questions: {
      findMany: async (): Promise<QuestionListItem[]> => (question ? [question] : []),
      findById: async () => question,
      create: async () => "new-id",
      update: async () => {},
      delete: async () => {},
      setSolvedAnswer: async () => {},
      getAnswerIdsForQuestion: async () => ["a1"],
    },
  };
}

describe("question service", () => {
  it("requires a signed-in actor to create", async () => {
    const result = await createQuestion(fakeDeps(), null, {
      title: "How do I use D1 with Drizzle?",
      body: "I am trying to connect a Cloudflare Worker to a D1 database.",
      tags: ["cloudflare"],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ status: 401 });
  });

  it("validates title and body length", async () => {
    const result = await createQuestion(fakeDeps(), { id: "u1" }, {
      title: "Short",
      body: "too short",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ status: 400 });
  });

  it("creates a valid question with tags", async () => {
    const result = await createQuestion(fakeDeps(), { id: "u1" }, {
      title: "How do I use D1 with Drizzle?",
      body: "I am trying to connect a Cloudflare Worker to a D1 database.",
      tags: ["cloudflare", "drizzle"],
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.id).toBe("new-id");
  });

  it("blocks non-owners from editing or deleting", async () => {
    const update = await updateQuestion(fakeDeps(), { id: "u2" }, "q1", { title: "New title" });
    const del = await deleteQuestion(fakeDeps(), { id: "u2" }, "q1");
    expect(update.ok).toBe(false);
    expect(del.ok).toBe(false);
    if (!update.ok) expect(update.error).toMatchObject({ status: 403 });
  });

  it("allows the owner and admins to edit", async () => {
    expect((await updateQuestion(fakeDeps(), { id: "u1" }, "q1", { title: "New title" })).ok).toBe(true);
    expect((await deleteQuestion(fakeDeps(), { id: "admin", role: "admin" }, "q1")).ok).toBe(true);
  });

  it("returns 404 when the question is missing", async () => {
    const result = await updateQuestion(fakeDeps(null), { id: "u1" }, "missing", { title: "New title" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ status: 404 });
  });

  it("rejects accepting an answer from another question", async () => {
    const result = await markQuestionSolved(fakeDeps(), { id: "u1" }, "q1", "other-answer");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ status: 400 });
  });

  it("accepts a valid answer", async () => {
    const result = await markQuestionSolved(fakeDeps(), { id: "u1" }, "q1", "a1");
    expect(result.ok).toBe(true);
  });
});
