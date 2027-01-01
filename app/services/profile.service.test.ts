import { describe, expect, it, vi } from "vitest";
import type { ProfileAnswer } from "~/repositories/answer/repository";
import type { QuestionListItem } from "~/repositories/question/types";
import { getProfile, type ProfileServiceDeps } from "./profile.service";

const now = new Date("2026-01-01T00:00:00Z");

function questionItem(overrides: Partial<QuestionListItem> = {}): QuestionListItem {
  return {
    id: "q1",
    authorId: "u-target",
    authorName: "Alice",
    title: "Question",
    body: "Body",
    solvedAnswerId: null,
    createdAt: now,
    updatedAt: now,
    answerCount: 0,
    voteScore: 0,
    tags: [],
    ...overrides,
  };
}

function answerItem(overrides: Partial<ProfileAnswer> = {}): ProfileAnswer {
  return {
    id: "a1",
    questionId: "q1",
    questionTitle: "Question",
    body: "Answer",
    isAccepted: false,
    createdAt: now,
    ...overrides,
  };
}

function fakeDeps(
  questions: QuestionListItem[] = [],
  answers: ProfileAnswer[] = [],
): ProfileServiceDeps {
  return {
    questions: { findMany: vi.fn(async () => questions) },
    answers: { findByAuthorId: vi.fn(async () => answers) },
  };
}

describe("getProfile", () => {
  it("returns another user's public profile data and stats without requiring a viewer", async () => {
    const deps = fakeDeps(
      [
        questionItem({ id: "q1", solvedAnswerId: "a1" }),
        questionItem({ id: "q2" }),
      ],
      [
        answerItem({ id: "a1", isAccepted: true }),
        answerItem({ id: "a2" }),
        answerItem({ id: "a3", isAccepted: true }),
      ],
    );

    const result = await getProfile(deps, "u-target");

    expect(result.ok).toBe(true);
    expect(deps.questions.findMany).toHaveBeenCalledWith({ authorId: "u-target" });
    expect(deps.answers.findByAuthorId).toHaveBeenCalledWith("u-target");
    if (result.ok) {
      expect(result.value.questions).toHaveLength(2);
      expect(result.value.answers).toHaveLength(3);
      expect(result.value.stats).toEqual({
        questions: 2,
        answers: 3,
        acceptedAnswers: 2,
        solvedQuestions: 1,
      });
    }
  });

  it("returns zeroed stats for a user with no activity", async () => {
    const result = await getProfile(fakeDeps(), "u-new");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.stats).toEqual({
        questions: 0,
        answers: 0,
        acceptedAnswers: 0,
        solvedQuestions: 0,
      });
    }
  });

  it("converts repository failures into a generic Result error", async () => {
    const deps = fakeDeps();
    deps.questions.findMany = async () => {
      throw new Error("D1 connection lost");
    };
    const result = await getProfile(deps, "u-target");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.message).toBe("Something went wrong. Please try again.");
    }
  });
});
