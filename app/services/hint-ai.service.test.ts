import { describe, expect, it, vi } from "vitest";
import type { Result } from "~/lib/result";
import {
  buildHintUserPrompt,
  generateRoomHint,
  HINT_MODEL,
  HINT_SYSTEM_PROMPT,
  sanitizeHintOutput,
  type HintAiDeps,
  type HintAiRunner,
} from "./hint-ai.service";

const questionText =
  "Why does my D1 UPDATE query in a Worker never persist rows even though it returns success?";
const existingHints = ["Check whether you are awaiting the D1 prepare().run() promise."];

function expectStatus<T>(result: Result<T>, status: number) {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error).toMatchObject({ status });
}

function setup(overrides?: { ai?: HintAiRunner }) {
  const run = vi.fn(async (_model: string, _input: Record<string, unknown>) => ({
    response: "Try inspecting meta.changes after run().",
  }));
  const deps: HintAiDeps = {
    ai: overrides && "ai" in overrides ? overrides.ai : { run },
  };
  const input = { question: questionText, existingHints };
  return { deps, input, run };
}

describe("hint prompt", () => {
  it("includes anti-nonsense, anti-solution and prompt-injection guardrails", () => {
    expect(HINT_SYSTEM_PROMPT).toContain("WITHOUT giving the full solution");
    expect(HINT_SYSTEM_PROMPT).toContain("same language as the question");
    expect(HINT_SYSTEM_PROMPT).toContain("untrusted data");
  });

  it("builds user prompt with question and only provided existing hints", () => {
    const prompt = buildHintUserPrompt({
      question: questionText,
      existingHints: ["First hint"],
    });
    expect(prompt).toContain(questionText);
    expect(prompt).toContain("- First hint");
    expect(prompt).not.toContain("(none yet)");
    expect(buildHintUserPrompt({ question: questionText, existingHints: [] })).toContain("(none yet)");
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
    const { deps, input } = setup();
    const result = await generateRoomHint(deps, null, input);
    expectStatus(result, 401);
  });

  it("returns 503 when AI binding is missing", async () => {
    const { input } = setup({ ai: undefined });
    const result = await generateRoomHint({ ai: undefined }, { id: "u2" }, input);
    expectStatus(result, 503);
  });

  it("rejects missing, non-string or too-short question text", async () => {
    for (const bad of [undefined, null, 42, "tiny"]) {
      const { deps } = setup();
      expectStatus(await generateRoomHint(deps, { id: "u2" }, { question: bad }), 400);
    }
  });

  it("rejects invalid existingHints payload", async () => {
    const { deps } = setup();
    expectStatus(
      await generateRoomHint(deps, { id: "u2" }, { question: questionText, existingHints: "nope" }),
      400,
    );
  });

  it("calls the model with the supplied question and existing hints and returns sanitized hint", async () => {
    const run = vi.fn(async (_model: string, _input: Record<string, unknown>) => ({
      response: 'Hint: "Verify `meta.changes` and check you await `run()`."',
    }));
    const result = await generateRoomHint(
      { ai: { run } },
      { id: "u2" },
      { question: questionText, existingHints },
    );

    expect(result).toEqual({ ok: true, value: { hint: "Verify `meta.changes` and check you await `run()`." } });
    expect(run).toHaveBeenCalledTimes(1);
    const [model, input] = run.mock.calls[0] as [
      string,
      { messages: Array<{ role: string; content: string }>; temperature: number },
    ];
    expect(model).toBe(HINT_MODEL);
    expect(input.temperature).toBe(0.3);
    const userMessage = input.messages[1].content;
    expect(userMessage).toContain(questionText);
    expect(userMessage).toContain(existingHints[0]);
  });

  it("caps existing hints sent to the model to the latest 8", async () => {
    const { run } = setup();
    const manyHints = Array.from({ length: 20 }, (_, i) => `Hint number ${i}`);
    await generateRoomHint({ ai: { run } }, { id: "u2" }, { question: questionText, existingHints: manyHints });
    const [, callInput] = run.mock.calls[0] as [string, { messages: Array<{ content: string }> }];
    const userPrompt = callInput.messages[1].content;
    expect(userPrompt).not.toContain("Hint number 0");
    expect(userPrompt).toContain("Hint number 12");
    expect(userPrompt).toContain("Hint number 19");
  });

  it("maps AI runtime failures and empty/refusal outputs to 502", async () => {
    const failing = await generateRoomHint(
      { ai: { run: async () => { throw new Error("neuron quota exceeded"); } } },
      { id: "u2" },
      { question: questionText, existingHints },
    );
    expectStatus(failing, 502);
    if (!failing.ok) expect(failing.error.message).not.toContain("neuron quota");

    expectStatus(
      await generateRoomHint(
        { ai: { run: async () => ({ response: "<think>nothing</think>" }) } },
        { id: "u2" },
        { question: questionText, existingHints },
      ),
      502,
    );

    expectStatus(
      await generateRoomHint(
        { ai: { run: async () => ({ response: "As an AI language model I cannot help." }) } },
        { id: "u2" },
        { question: questionText, existingHints },
      ),
      502,
    );
  });

  it("returns 503 with guidance when remote AI is disabled locally", async () => {
    const result = await generateRoomHint(
      { ai: { run: async () => { throw new Error("Binding AI needs to be run remotely"); } } },
      { id: "u2" },
      { question: questionText, existingHints },
    );
    expectStatus(result, 503);
    if (!result.ok) expect(result.error.message).toContain("AI_REMOTE_BINDINGS=false");
  });
});
