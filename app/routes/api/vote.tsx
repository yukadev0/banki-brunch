import { getSession } from "~/lib/auth.helper";
import { errorStatus } from "~/lib/http";
import { repos } from "~/services/deps";
import { castVote } from "~/services/vote.service";
import type { Route } from "./+types/vote";

export async function action({ request, context }: Route.ActionArgs) {
  const session = await getSession(context, request);
  const form = await request.formData();
  const r = repos(context);

  const result = await castVote(
    { votes: r.votes, questions: r.questions, answers: r.answers },
    session?.user ?? null,
    String(form.get("targetType") ?? ""),
    String(form.get("targetId") ?? ""),
    form.get("value"),
  );

  if (!result.ok) {
    return Response.json(
      { error: result.error.message },
      { status: errorStatus(result.error) },
    );
  }
  return Response.json(result.value);
}
