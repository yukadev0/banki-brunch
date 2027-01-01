import { redirect, type AppLoadContext } from "react-router";
import { errorResponse } from "~/lib/http";
import type { Actor } from "~/lib/permissions";
import { routes } from "~/lib/routes";
import { deleteAnswer } from "~/services/answer.service";
import { repos } from "~/services/deps";

type DeleteAnswerActionInput = {
  context: AppLoadContext;
  actor: Actor;
  questionId: string;
  raw: Record<string, FormDataEntryValue>;
};

export async function deleteAnswerAction({
  context,
  actor,
  questionId,
  raw,
}: DeleteAnswerActionInput): Promise<Response> {
  const r = repos(context);
  const result = await deleteAnswer(
    { answers: r.answers, questions: r.questions },
    actor,
    String(raw.answerId ?? ""),
  );
  if (!result.ok) throw errorResponse(result.error);
  return redirect(`${routes.questions.detail(questionId)}#answers`);
}
