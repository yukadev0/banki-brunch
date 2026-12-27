import { Form, Link, redirect, useActionData, useLoaderData } from "react-router";
import { CheckCircle2, MessageSquare, Pencil, Trash2 } from "lucide-react";
import type { Route } from "./+types/questions.$id";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { EmptyState } from "~/components/ui/EmptyState";
import { FieldError, Textarea } from "~/components/ui/Input";
import { VoteControl } from "~/components/VoteControl";
import { getSession } from "~/lib/auth.helper";
import { errorResponse, formatDate } from "~/lib/http";
import { canModify } from "~/lib/permissions";
import { answerSchema, fieldErrors } from "~/lib/validation";
import { repos, questionDeps } from "~/services/deps";
import { acceptAnswer, createAnswer, deleteAnswer, updateAnswer } from "~/services/answer.service";
import { deleteQuestion, getQuestion } from "~/services/question.service";

export function meta({ data }: Route.MetaArgs) {
  return [
    { title: data ? `${data.question.title} — Banki Brunch` : "Question — Banki Brunch" },
  ];
}

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  const r = repos(context);
  const result = await getQuestion({ questions: r.questions }, params.id);
  if (!result.ok) throw errorResponse(result.error);

  const [answers, viewerVote] = await Promise.all([
    r.answers.findByQuestionId(params.id, session?.user.id),
    session ? r.votes.getViewerVote(session.user.id, "question", params.id) : Promise.resolve(0),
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

export async function action({ params, request, context }: Route.ActionArgs): Promise<ActionData | Response> {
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
    const result = await deleteQuestion(questionDeps(context), actor, params.id);
    if (!result.ok) throw errorResponse(result.error);
    return redirect("/");
  }

  throw new Response("Unknown action", { status: 400 });
}

export default function QuestionDetail() {
  const { question, answers, viewerVote, signedIn, canEditQuestion, actor } =
    useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const errors = actionData?.errors ?? {};

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div>
        <Link
          to="/"
          className="text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-accent-hover)]"
        >
          ← Back to questions
        </Link>

        <article className="card-surface mt-4 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <VoteControl
              targetType="question"
              targetId={question.id}
              score={question.voteScore}
              viewerVote={viewerVote}
              signedIn={signedIn}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {question.solvedAnswerId && (
                  <Badge tone="success">
                    <CheckCircle2 size={12} strokeWidth={2} className="mr-1" aria-hidden="true" />
                    Solved
                  </Badge>
                )}
                {question.tags.map((name) => (
                  <Link key={name} to={`/?tag=${encodeURIComponent(name.toLowerCase())}`}>
                    <Badge>#{name}</Badge>
                  </Link>
                ))}
              </div>
              <h1 className="mt-3 font-display text-2xl font-bold leading-snug sm:text-3xl">
                {question.title}
              </h1>
              <p className="mt-2 text-xs text-[var(--color-muted)]">
                Asked by <strong className="font-medium text-[var(--color-fg)]">{question.authorName}</strong>
                {" · "}
                {formatDate(question.createdAt)}
              </p>
              <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed sm:text-base">
                {question.body}
              </div>

              {canEditQuestion && (
                <div className="mt-6 flex items-center gap-3 border-t border-[var(--color-line)] pt-4">
                  <Link
                    to={`/questions/${question.id}/edit`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-accent-hover)]"
                  >
                    <Pencil size={13} aria-hidden="true" />
                    Edit
                  </Link>
                  <Form method="post">
                    <input type="hidden" name="intent" value="delete-question" />
                    <button
                      type="submit"
                      onClick={(e) => {
                        if (!confirm("Delete this question and all its answers?")) e.preventDefault();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-danger)]"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      Delete
                    </button>
                  </Form>
                </div>
              )}
            </div>
          </div>
        </article>

        <section id="answers" className="mt-8" aria-label="Answers">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
            <MessageSquare size={18} strokeWidth={1.75} aria-hidden="true" />
            {answers.length} {answers.length === 1 ? "Answer" : "Answers"}
          </h2>

          <div className="mt-4 space-y-3">
            {answers.length === 0 ? (
              <EmptyState
                title="No answers yet"
                description="Know the answer? Share what worked for you and help this person move forward."
              />
            ) : (
              answers.map((answer) => {
                const canEdit = canModify(actor, answer.authorId);
                return (
                  <article
                    key={answer.id}
                    className={
                      answer.isAccepted
                        ? "card-surface border-[var(--color-success)] p-5"
                        : "card-surface p-5"
                    }
                  >
                    <div className="flex items-start gap-4">
                      <VoteControl
                        targetType="answer"
                        targetId={answer.id}
                        score={answer.voteScore}
                        viewerVote={answer.viewerVote}
                        signedIn={signedIn}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
                            <strong className="font-medium text-[var(--color-fg)]">{answer.authorName}</strong>
                            <span>· {formatDate(answer.createdAt)}</span>
                            {answer.isAccepted && (
                              <Badge tone="success">
                                <CheckCircle2 size={12} strokeWidth={2} className="mr-1" aria-hidden="true" />
                                Accepted answer
                              </Badge>
                            )}
                          </div>
                          {canEditQuestion && (
                            <Form method="post">
                              <input type="hidden" name="intent" value="accept-answer" />
                              <input
                                type="hidden"
                                name="answerId"
                                value={answer.isAccepted ? "" : answer.id}
                              />
                              <button
                                type="submit"
                                className="text-xs font-semibold text-[var(--color-accent-hover)] hover:underline"
                              >
                                {answer.isAccepted ? "Unmark solved" : "Mark as solved"}
                              </button>
                            </Form>
                          )}
                        </div>
                        <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">
                          {answer.body}
                        </div>
                        {canEdit && (
                          <div className="mt-4 flex items-center gap-3 border-t border-[var(--color-line)] pt-3">
                            <Form method="post">
                              <input type="hidden" name="intent" value="delete-answer" />
                              <input type="hidden" name="answerId" value={answer.id} />
                              <button
                                type="submit"
                                onClick={(e) => {
                                  if (!confirm("Delete this answer?")) e.preventDefault();
                                }}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-danger)]"
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                Delete
                              </button>
                            </Form>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          <div className="mt-6">
            {signedIn ? (
              <Form method="post" className="card-surface p-5 sm:p-6">
                <input type="hidden" name="intent" value="create-answer" />
                <label htmlFor="answer-body" className="mb-1.5 block text-sm font-medium">
                  Your answer
                </label>
                <Textarea
                  id="answer-body"
                  name="body"
                  placeholder="Share a clear, helpful answer..."
                  invalid={Boolean(errors.body)}
                  required
                />
                <FieldError message={errors.body} />
                <div className="mt-3 flex justify-end">
                  <Button type="submit">Post Answer</Button>
                </div>
              </Form>
            ) : (
              <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-5">
                <p className="text-sm text-[var(--color-muted)]">
                  Sign in to post an answer and join the conversation.
                </p>
                <Link
                  to={`/login?redirectTo=/questions/${question.id}`}
                  className="inline-flex rounded-xl bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)]"
                >
                  Sign in to answer
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-4" aria-label="Question details">
        <div className="card-surface p-5">
          <h3 className="font-display text-base font-semibold">About this question</h3>
          <dl className="mt-3 space-y-2 text-xs text-[var(--color-muted)]">
            <div className="flex justify-between gap-2">
              <dt>Author</dt>
              <dd className="font-medium text-[var(--color-fg)]">{question.authorName}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Answers</dt>
              <dd className="font-medium text-[var(--color-fg)]">{question.answerCount}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Score</dt>
              <dd className="font-medium text-[var(--color-fg)]">{question.voteScore}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Status</dt>
              <dd className="font-medium text-[var(--color-fg)]">
                {question.solvedAnswerId ? "Solved" : "Open"}
              </dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
