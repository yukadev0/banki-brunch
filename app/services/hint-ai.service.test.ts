import { describe, expect, it, vi } from "vitest";
import type { Result } from "~/lib/result";
import type {
  RoomHintListItem,
  RoomQuestionListItem,
  RoomRecord,
} from "~/repositories/room/repository";
import {
  buildHintUserPrompt,
  generateRoomHint,
  HINT_MODEL,
  HINT_SYSTEM_PROMPT,
  sanitizeHintOutput,
  type HintAiRunner,
} from "./hint-ai.service";

const now = new Date("2026-01-01T00:00:00Z");

const room: RoomRecord = {
  id: "main",
  title: "Sunday Brunch Room",
  hostId: "u1",
  status: "open",
  createdAt: now,
};

const question: RoomQuestionListItem = {
  id: "rq1",
  roomId: "main",
  authorId: "u1",
  authorName: "Alice",
  body: "Why does my D1 UPDATE query in a Worker never persist rows even though it returns success?",
  status: "active",
  createdAt: now,
};

const hints: RoomHintListItem[] = [
  {
    id: "h1",
    roomQuestionId: "rq1",
    authorId: "u2",
    authorName: "Bob",
    body: "Check whether you are awaiting the D1 prepare().run() promise.",
    createdAt: now,
  },
];

function expectStatus<T>(result: Result<T>, status: number) {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error).toMatchObject({ status });
}

function setup(overrides?: {
  ai?: HintAiRunner;
  roomStatus?: RoomRecord["status"];
  question?: RoomQuestionListItem | null;
}) {
  const run = vi.fn(async () => ({ response: "Try inspecting meta.changes after run()." }));
  const deps = {
    rooms: {
      findRoom: async () =>
        overrides && "roomStatus" in overrides && overrides.roomStatus
          ? { ...room, status: overrides.roomStatus }
          : room,
      findQuestion: async () =>
        overrides && "question" in overrides ? (overrides.question ?? null) : question,
      listHints: async () => [
        ...hints,
        { ...hints[0], id: "h-other", roomQuestionId: "rq-other", body: "Unrelated hint" },
      ],
    },
    ai:
      overrides && "ai" in overrides
        ? overrides.ai
        : ({ run } satisfies HintAiRunner),
  };
  return { deps, run };
}

describe("hint prompt", () => {
  it("includes anti-nonsense, anti-solution and prompt-injection guardrails", () => {
    expect(HINT_SYSTEM_PROMPT).toContain("WITHOUT giving the full solution");
    expect(HINT_SYSTEM_PROMPT).toContain("same language as the question");
    expect(HINT_SYSTEM_PROMPT).toContain("untrusted data");
  });

  it("builds user prompt with question and only provided existing hints", () => {
    const prompt = buildHintUserPrompt({
      question: question.body,
      existingHints: ["First hint"],
    });
    expect(prompt).toContain(question.body);
    expect(prompt).toContain("- First hint");
    expect(prompt).not.toContain("(none yet)");
    expect(buildHintUserPrompt({ question: question.body, existingHints: [] })).toContain("(none yet)");
  });
});

describe("sanitizeHintOutput", () => {
  it("strips labels, quotes, think tags and outer fences", () => {
    expect(sanitizeHintOutput("<think>internal reasoning</think>\nHint: \"Check `await`.\"")).toBe(
      "Check `await`.",
    );
    expect(sanitizeHintOutput("Here's a hint: İpucu: “Sorguyu kontrol et.”")).toBe(
      "Sorguyu kontrol et.",
    );
    expect(sanitizeHintOutput("```\nUse prepared statements.\n```")).toBe(
      "Use prepared statements.",
    );
  });

  it("caps overlong output at 1000 characters and handles non-strings", () => {
    const long = Array(300).fill("word").join(" ");
    expect(sanitizeHintOutput(long).length).toBeLessThanOrEqual(1000);
    expect(sanitizeHintOutput(null)).toBe("");
    expect(sanitizeHintOutput("<think>only thoughts</think>")).toBe("");
  });
});

describe("generateRoomHint", () => {
  it("requires sign-in", async () => {
    const { deps } = setup();
    const result = await generateRoomHint(deps, null, "rq1");
    expectStatus(result, 401);
  });

  it("returns 503 when AI binding is missing", async () => {
    const { deps } = setup({ ai: undefined });
    const result = await generateRoomHint(deps, { id: "u2" }, "rq1");
    expectStatus(result, 503);
  });

  it("rejects closed rooms and answered questions", async () => {
    const closed = setup({ roomStatus: "closed" });
    expectStatus(await generateRoomHint(closed.deps, { id: "u2" }, "rq1"), 403);

    const answered = setup({ question: { ...question, status: "answered" } });
    expectStatus(await generateRoomHint(answered.deps, { id: "u2" }, "rq1"), 400);
  });

  it("rejects missing questions", async () => {
    const { deps } = setup({ question: null });
    expectStatus(await generateRoomHint(deps, { id: "u2" }, "rq-missing"), 404);
  });

  it("calls the model with only this question's hints and returns sanitized hint", async () => {
    const run = vi.fn(async (_model: string, _input: Record<string, unknown>) => ({
      response: 'Hint: "Verify `meta.changes` and check you await `run()`."',
    }));
    const { deps } = setup({ ai: { run } });
    const result = await generateRoomHint(deps, { id: "u2" }, "rq1");

    expect(result).toEqual({ ok: true, value: { hint: "Verify `meta.changes` and check you await `run()`." } });
    expect(run).toHaveBeenCalledTimes(1);
    const [model, input] = run.mock.calls[0] as [string, { messages: Array<{ role: string; content: string }>; temperature: number }];
    expect(model).toBe(HINT_MODEL);
    expect(input.temperature).toBe(0.3);
    const userMessage = input.messages[1].content;
    expect(userMessage).toContain(question.body);
    expect(userMessage).toContain(hints[0].body);
    expect(userMessage).not.toContain("Unrelated hint");
  });

  it("maps AI runtime failures and empty/refusal outputs to 502", async () => {
    const failing = setup({
      ai: { run: async () => { throw new Error("neuron quota exceeded"); } },
    });
    const failResult = await generateRoomHint(failing.deps, { id: "u2" }, "rq1");
    expectStatus(failResult, 502);
    if (!failResult.ok) expect(failResult.error.message).not.toContain("neuron quota");

    const empty = setup({ ai: { run: async () => ({ response: "<think>nothing</think>" }) } });
    expectStatus(await generateRoomHint(empty.deps, { id: "u2" }, "rq1"), 502);

    const refusal = setup({
      ai: { run: async () => ({ response: "As an AI language model I cannot help." }) },
    });
    expectStatus(await generateRoomHint(refusal.deps, { id: "u2" }, "rq1"), 502);
  });

  it("returns 503 with guidance when remote AI is disabled locally", async () => {
    const disabled = setup({
      ai: { run: async () => { throw new Error("Binding AI needs to be run remotely"); } },
    });
    const result = await generateRoomHint(disabled.deps, { id: "u2" }, "rq1");
    expectStatus(result, 503);
    if (!result.ok) expect(result.error.message).toContain("AI_REMOTE_BINDINGS=false");
  });
});
