import { ArrowLeft } from "lucide-react";
import { startTransition, useOptimistic } from "react";
import { Link, redirect, useSubmit } from "react-router";
import { acceptAnswerAction } from "~/features/answers/actions/accept-answer.action";
import { createAnswerAction } from "~/features/answers/actions/create-answer.action";
import { deleteAnswerAction } from "~/features/answers/actions/delete-answer.action";
import { editAnswerAction } from "~/features/answers/actions/edit-answer.action";
import { AnswerForm } from "~/features/answers/AnswerForm";
import { AnswerList } from "~/features/answers/AnswerList";
import { deleteQuestionAction } from "~/features/questions/actions/delete-question.action";
import { QuestionDetailCard } from "~/features/questions/QuestionDetailCard";
import { QuestionMetaPanel } from "~/features/questions/QuestionMetaPanel";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { routes, withSearch } from "~/lib/routes";
import { repos } from "~/services/deps";
import { getQuestion } from "~/services/question.service";
import type { Route } from "./+types/$id";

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

  return {
    question: result.value,
    answers,
    viewerVote: viewerVote as -1 | 0 | 1,
  };
}

type ActionData = { errors: Record<string, string> };

export async function action({
  params,
  request,
  context,
}: Route.ActionArgs): Promise<ActionData | Response> {
  const session = await getSession(context, request);
  if (!session) {
    return redirect(withSearch(routes.login, { redirectTo: routes.questions.detail(params.id) }));
  }

  const formData = await request.formData();
  const raw = Object.fromEntries(formData);
  const intent = raw.intent;
  const input = { context, actor: session.user, questionId: params.id, raw };

  if (intent === "create-answer") return createAnswerAction(input);
  if (intent === "edit-answer") return editAnswerAction(input);
  if (intent === "delete-answer") return deleteAnswerAction(input);
  if (intent === "accept-answer") return acceptAnswerAction(input);
  if (intent === "delete-question") return deleteQuestionAction(input);

  throw new Response("Unknown action", { status: 400 });
}

export default function QuestionDetail({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { question, answers, viewerVote } = loaderData;
  const submit = useSubmit();
  const [optimisticBody, addOptimisticBody] = useOptimistic<
    string | null,
    string
  >(null, (_current, body) => body);

  function handleAnswerSubmit(form: HTMLFormElement) {
    const body = String(new FormData(form).get("body") ?? "").trim();
    if (!body) return;
    startTransition(async () => {
      addOptimisticBody(body);
      await submit(form, { method: "post" });
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div>
        <Link
          to={routes.home}
          className="inline-flex items-center gap-1.5 font-mono text-xs text-muted underline-offset-4 hover:text-accent hover:underline"
        >
          <ArrowLeft size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
          Back to questions
        </Link>

        <QuestionDetailCard
          question={question}
          viewerVote={viewerVote}
        />

        <AnswerList
          answers={answers}
          questionAuthorId={question.authorId}
        />

        <div className="mt-6">
          {optimisticBody && (
            <div aria-live="polite" className="mb-6 border-t border-line pt-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Posting answer...
              </p>
              <p className="mt-2 whitespace-pre-wrap text-[15px] leading-[1.7] text-muted">
                {optimisticBody}
              </p>
            </div>
          )}
          <AnswerForm
            questionId={question.id}
            errors={actionData?.errors ?? {}}
            onSubmitAnswer={handleAnswerSubmit}
          />
        </div>
      </div>

      <QuestionMetaPanel question={question} />
    </div>
  );
}
