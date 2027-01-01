import { redirect, type AppLoadContext } from "react-router";
import { errorResponse } from "~/lib/http";
import type { Actor } from "~/lib/permissions";
import { routes } from "~/lib/routes";
import { answerSchema, fieldErrors } from "~/lib/validation";
import { createAnswer } from "~/services/answer.service";
import { repos } from "~/services/deps";

export type CreateAnswerActionData = { errors: Record<string, string> };

type CreateAnswerActionInput = {
  context: AppLoadContext;
  actor: Actor;
  questionId: string;
  raw: Record<string, FormDataEntryValue>;
};

export async function createAnswerAction({
  context,
  actor,
  questionId,
  raw,
}: CreateAnswerActionInput): Promise<CreateAnswerActionData | Response> {
  const body = String(raw.body ?? "");
  const parsed = answerSchema.safeParse({ body });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const r = repos(context);
  const result = await createAnswer(
    { answers: r.answers, questions: r.questions },
    actor,
    questionId,
    body,
  );
  if (!result.ok) throw errorResponse(result.error);
  return redirect(`${routes.questions.detail(questionId)}#answers`);
}
