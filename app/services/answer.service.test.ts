import { describe, expect, it } from "vitest";
import type { AnswerListItem } from "~/repositories/answer/repository";
import type { QuestionDetail } from "~/repositories/question/types";
import { acceptAnswer, createAnswer, deleteAnswer, updateAnswer, type AnswerServiceDeps } from "./answer.service";
import { castVote, type VoteServiceDeps } from "./vote.service";

const now = new Date("2026-01-01T00:00:00Z");

const question: QuestionDetail = {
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
  voteScore: 0,
  tags: [],
};

const existingAnswer: AnswerListItem = {
  id: "a1",
  questionId: "q1",
  authorId: "u2",
  authorName: "Bob",
  body: "Use drizzle-orm/d1 with your binding.",
  isAccepted: false,
  createdAt: now,
  updatedAt: now,
  voteScore: 0,
  viewerVote: 0,
};

function answerDeps(): AnswerServiceDeps {
  return {
    answers: {
      findById: async () => existingAnswer,
      create: async () => "new-a",
      update: async () => {},
      delete: async () => {},
    },
    questions: {
      findById: async () => question,
      setSolvedAnswer: async () => {},
      getAnswerIdsForQuestion: async () => ["a1"],
    },
  };
}

describe("answer service", () => {
  it("requires sign-in and a valid body", async () => {
    const guest = await createAnswer(answerDeps(), null, "q1", "A sufficiently long answer.");
    expect(guest.ok).toBe(false);
    if (!guest.ok) expect(guest.error).toMatchObject({ status: 401 });

    const short = await createAnswer(answerDeps(), { id: "u2" }, "q1", "short");
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.error).toMatchObject({ status: 400 });
  });

  it("creates a valid answer", async () => {
    const result = await createAnswer(answerDeps(), { id: "u2" }, "q1", "Use drizzle-orm/d1 with your binding.");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.id).toBe("new-a");
  });

  it("only lets the owner edit or delete", async () => {
    expect((await updateAnswer(answerDeps(), { id: "u3" }, "a1", "Another sufficiently long answer.")).ok).toBe(false);
    expect((await deleteAnswer(answerDeps(), { id: "u2" }, "a1")).ok).toBe(true);
  });

  it("only lets the question author accept an answer", async () => {
    expect((await acceptAnswer(answerDeps(), { id: "u2" }, "q1", "a1")).ok).toBe(false);
    expect((await acceptAnswer(answerDeps(), { id: "u1" }, "q1", "a1")).ok).toBe(true);
  });
});

describe("vote service", () => {
  function voteDeps(): VoteServiceDeps {
    return {
      votes: {
        cast: async ({ value }) => ({ score: value, viewerVote: value }),
      },
      questions: { findById: async () => question },
      answers: { findById: async () => existingAnswer },
    };
  }

  it("requires sign-in and a valid value", async () => {
    expect((await castVote(voteDeps(), null, "question", "q1", 1)).ok).toBe(false);
    expect((await castVote(voteDeps(), { id: "u2" }, "question", "q1", 5)).ok).toBe(false);
    expect((await castVote(voteDeps(), { id: "u2" }, "comment", "q1", 1)).ok).toBe(false);
  });

  it("casts a valid vote", async () => {
    const result = await castVote(voteDeps(), { id: "u2" }, "answer", "a1", 1);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toEqual({ score: 1, viewerVote: 1 });
  });
});
