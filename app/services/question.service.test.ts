import { describe, expect, it, vi } from "vitest";
import type { QuestionDetail, QuestionListItem } from "~/repositories/question/types";
import {
  createQuestion,
  deleteQuestion,
  markQuestionSolved,
  updateQuestion,
  type QuestionTagDeps,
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

const knownTags = ["cloudflare", "drizzle", "react", "typescript"];

function fakeDeps(question: QuestionDetail | null = sample()): QuestionTagDeps {
  return {
    questions: {
      findMany: async (): Promise<QuestionListItem[]> => (question ? [question] : []),
      findById: async () => question,
      create: vi.fn(async () => "new-id"),
      update: vi.fn(async () => {}),
      delete: async () => {},
      setSolvedAnswer: async () => {},
      getAnswerIdsForQuestion: async () => ["a1"],
    },
    tags: {
      findBySlugs: async (slugs: string[]) =>
        slugs
          .filter((slug) => knownTags.includes(slug))
          .map((slug) => ({ id: `tag-${slug}`, name: slug, slug })),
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
    const deps = fakeDeps();
    const result = await createQuestion(deps, { id: "u1" }, {
      title: "How do I use D1 with Drizzle?",
      body: "I am trying to connect a Cloudflare Worker to a D1 database.",
      tags: ["cloudflare", "drizzle", "cloudflare"],
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.id).toBe("new-id");
    expect(deps.questions.create).toHaveBeenCalledWith(
      expect.objectContaining({ tagSlugs: ["cloudflare", "drizzle"] }),
    );
  });

  it("rejects non-existent tags and more than 5 tags on create without calling the repository", async () => {
    const deps = fakeDeps();
    const command = {
      title: "How do I use D1 with Drizzle?",
      body: "I am trying to connect a Cloudflare Worker to a D1 database.",
    };

    const unknownTag = await createQuestion(deps, { id: "u1" }, {
      ...command,
      tags: ["cloudflare", "totally-made-up-tag"],
    });
    expect(unknownTag.ok).toBe(false);
    if (!unknownTag.ok) {
      expect(unknownTag.error).toMatchObject({ status: 400 });
      expect(unknownTag.error.message).toBe("Only existing tags can be selected.");
    }

    const tooMany = await createQuestion(deps, { id: "u1" }, {
      ...command,
      tags: ["a", "b", "c", "d", "e", "f"],
    });
    expect(tooMany.ok).toBe(false);
    if (!tooMany.ok) expect(tooMany.error.message).toBe("Select up to 5 tags.");

    expect(deps.questions.create).not.toHaveBeenCalled();
  });

  it("rejects non-existent tags and more than 5 tags on update", async () => {
    const deps = fakeDeps();

    const unknownTag = await updateQuestion(deps, { id: "u1" }, "q1", {
      tagSlugs: ["not-an-existing-tag"],
    });
    expect(unknownTag.ok).toBe(false);
    if (!unknownTag.ok) expect(unknownTag.error.message).toBe("Only existing tags can be selected.");

    const tooMany = await updateQuestion(deps, { id: "u1" }, "q1", {
      tagSlugs: ["a", "b", "c", "d", "e", "f"],
    });
    expect(tooMany.ok).toBe(false);
    if (!tooMany.ok) expect(tooMany.error.message).toBe("Select up to 5 tags.");

    expect(deps.questions.update).not.toHaveBeenCalled();

    const valid = await updateQuestion(deps, { id: "u1" }, "q1", {
      tagSlugs: ["drizzle", "react"],
    });
    expect(valid.ok).toBe(true);
    expect(deps.questions.update).toHaveBeenCalledTimes(1);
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
