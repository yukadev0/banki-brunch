import { redirect, type AppLoadContext } from "react-router";
import { errorResponse } from "~/lib/http";
import type { Actor } from "~/lib/permissions";
import { acceptAnswer } from "~/services/answer.service";
import { repos } from "~/services/deps";

type AcceptAnswerActionInput = {
  context: AppLoadContext;
  actor: Actor;
  questionId: string;
  raw: Record<string, FormDataEntryValue>;
};

export async function acceptAnswerAction({
  context,
  actor,
  questionId,
  raw,
}: AcceptAnswerActionInput): Promise<Response> {
  const answerId = String(raw.answerId ?? "");
  const r = repos(context);
  const result = await acceptAnswer(
    { answers: r.answers, questions: r.questions },
    actor,
    questionId,
    answerId === "" ? null : answerId,
  );
  if (!result.ok) throw errorResponse(result.error);
  return redirect(`/questions/${questionId}#answers`);
}
