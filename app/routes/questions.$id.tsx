import { Link, redirect, useActionData, useLoaderData } from "react-router";
import { AnswerForm } from "~/features/answers/AnswerForm";
import { AnswerList } from "~/features/answers/AnswerList";
import { QuestionDetailCard } from "~/features/questions/QuestionDetailCard";
import { QuestionMetaPanel } from "~/features/questions/QuestionMetaPanel";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { canModify } from "~/lib/permissions";
import { answerSchema, fieldErrors } from "~/lib/validation";
import {
  acceptAnswer,
  createAnswer,
  deleteAnswer,
  updateAnswer,
} from "~/services/answer.service";
import { questionDeps, repos } from "~/services/deps";
import { deleteQuestion, getQuestion } from "~/services/question.service";
import type { Route } from "./+types/questions.$id";

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    {
      title: loaderData
        ? `${loaderData.question.title} — Banki Brunch`
        : "Question — Banki Brunch",
    },
  ];
}

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  const r = repos(context);
  const result = await getQuestion({ questions: r.questions }, params.id);
  if (!result.ok) throw errorResponse(result.error);

  const [answers, viewerVote] = await Promise.all([
    r.answers.findByQuestionId(params.id, session?.user.id),
    session
      ? r.votes.getViewerVote(session.user.id, "question", params.id)
      : Promise.resolve(0),
  ]);

  const actor = session?.user ?? null;
  return {
    question: result.value,
    answers,
    viewerVote: viewerVote as -1 | 0 | 1,
    signedIn: Boolean(session),
    canEditQuestion: canModify(actor, result.value.authorId),
    actor,
  };
}

type ActionData = { errors: Record<string, string> };

export async function action({
  params,
  request,
  context,
}: Route.ActionArgs): Promise<ActionData | Response> {
  const session = await getSession(context, request);
  if (!session) return redirect(`/login?redirectTo=/questions/${params.id}`);

  const r = repos(context);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const actor = session.user;

  if (intent === "create-answer") {
    const body = String(form.get("body") ?? "");
    const parsed = answerSchema.safeParse({ body });
    if (!parsed.success) {
      return { errors: fieldErrors(parsed.error) };
    }
    const result = await createAnswer(
      { answers: r.answers, questions: r.questions },
      actor,
      params.id,
      body,
    );
    if (!result.ok) throw errorResponse(result.error);
    return redirect(`/questions/${params.id}#answers`);
  }

  if (intent === "edit-answer") {
    const result = await updateAnswer(
      { answers: r.answers, questions: r.questions },
      actor,
      String(form.get("answerId") ?? ""),
      String(form.get("body") ?? ""),
    );
    if (!result.ok) throw errorResponse(result.error);
    return redirect(`/questions/${params.id}#answers`);
  }

  if (intent === "delete-answer") {
    const result = await deleteAnswer(
      { answers: r.answers, questions: r.questions },
      actor,
      String(form.get("answerId") ?? ""),
    );
    if (!result.ok) throw errorResponse(result.error);
    return redirect(`/questions/${params.id}#answers`);
  }

  if (intent === "accept-answer") {
    const answerId = String(form.get("answerId") ?? "");
    const result = await acceptAnswer(
      { answers: r.answers, questions: r.questions },
      actor,
      params.id,
      answerId === "" ? null : answerId,
    );
    if (!result.ok) throw errorResponse(result.error);
    return redirect(`/questions/${params.id}#answers`);
  }

  if (intent === "delete-question") {
    const result = await deleteQuestion(
      questionDeps(context),
      actor,
      params.id,
    );
    if (!result.ok) throw errorResponse(result.error);
    return redirect("/");
  }

  throw new Response("Unknown action", { status: 400 });
}

export default function QuestionDetail() {
  const { question, answers, viewerVote, signedIn, canEditQuestion, actor } =
    useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div>
        <Link
          to="/"
          className="font-mono text-xs text-muted underline-offset-4 hover:text-accent hover:underline"
        >
          ← Back to questions
        </Link>

        <QuestionDetailCard
          question={question}
          viewerVote={viewerVote}
          signedIn={signedIn}
          canEdit={canEditQuestion}
        />

        <AnswerList
          answers={answers}
          signedIn={signedIn}
          canEditQuestion={canEditQuestion}
          actor={actor}
        />

        <div className="mt-6">
          <AnswerForm
            questionId={question.id}
            signedIn={signedIn}
            errors={actionData?.errors ?? {}}
          />
        </div>
      </div>

      <QuestionMetaPanel question={question} />
    </div>
  );
}
