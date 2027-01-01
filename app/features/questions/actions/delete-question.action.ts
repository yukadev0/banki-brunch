import { redirect, type AppLoadContext } from "react-router";
import { errorResponse } from "~/lib/http";
import type { Actor } from "~/lib/permissions";
import { routes } from "~/lib/routes";
import { questionDeps } from "~/services/deps";
import { deleteQuestion } from "~/services/question.service";

type DeleteQuestionActionInput = {
  context: AppLoadContext;
  actor: Actor;
  questionId: string;
  raw: Record<string, FormDataEntryValue>;
};

export async function deleteQuestionAction({
  context,
  actor,
  questionId,
}: DeleteQuestionActionInput): Promise<Response> {
  const result = await deleteQuestion(questionDeps(context), actor, questionId);
  if (!result.ok) throw errorResponse(result.error);
  return redirect(routes.home);
}
