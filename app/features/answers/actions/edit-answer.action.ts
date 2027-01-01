import { redirect, type AppLoadContext } from "react-router";
import { errorResponse } from "~/lib/http";
import type { Actor } from "~/lib/permissions";
import { routes } from "~/lib/routes";
import { updateAnswer } from "~/services/answer.service";
import { repos } from "~/services/deps";

type EditAnswerActionInput = {
  context: AppLoadContext;
  actor: Actor;
  questionId: string;
  raw: Record<string, FormDataEntryValue>;
};

export async function editAnswerAction({
  context,
  actor,
  questionId,
  raw,
}: EditAnswerActionInput): Promise<Response> {
  const r = repos(context);
  const result = await updateAnswer(
    { answers: r.answers, questions: r.questions },
    actor,
    String(raw.answerId ?? ""),
    String(raw.body ?? ""),
  );
  if (!result.ok) throw errorResponse(result.error);
  return redirect(`${routes.questions.detail(questionId)}#answers`);
}
