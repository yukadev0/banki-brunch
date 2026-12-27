import { Form, Link, redirect, useLoaderData } from "react-router";
import { CheckCircle2, CircleHelp, MessageSquare } from "lucide-react";
import type { Route } from "./+types/profile";
import { Badge } from "~/components/ui/Badge";
import { getSession } from "~/lib/auth.helper";
import { errorResponse, formatDate } from "~/lib/http";
import { repos } from "~/services/deps";
import { getProfile } from "~/services/profile.service";

export const meta = () => [{ title: "Your Profile — Banki Brunch" }];

export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  if (!session) return redirect("/login?redirectTo=/profile");

  const r = repos(context);
  const result = await getProfile(
    { questions: r.questions, answers: r.answers },
    session.user,
  );
  if (!result.ok) throw errorResponse(result.error);

  return {
    user: {
      name: session.user.name,
      email: session.user.email,
      image: session.user.image,
    },
    ...result.value,
  };
}

export default function Profile() {
  const { user, questions, answers, stats } = useLoaderData<typeof loader>();

  return (
    <div className="space-y-7">
      <section className="card-surface flex flex-wrap items-center justify-between gap-5 p-7">
        <div className="flex items-center gap-4">
          {user.image ? (
            <img
              src={user.image}
              alt=""
              className="h-16 w-16 rounded-2xl object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-accent)] font-display text-2xl font-bold text-white">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Your workspace
            </p>
            <h1 className="mt-0.5 font-display text-2xl font-bold">{user.name}</h1>
            <p className="mt-0.5 text-sm text-[var(--color-muted)]">{user.email}</p>
          </div>
        </div>
        <Form method="post" action="/logout">
          <button
            type="submit"
            className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium text-[var(--color-fg)] transition hover:bg-[var(--color-accent-soft)]"
          >
            Sign out
          </button>
        </Form>
      </section>

      <section aria-label="Your stats" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Questions", value: stats.questions, icon: CircleHelp },
          { label: "Answers", value: stats.answers, icon: MessageSquare },
          { label: "Accepted answers", value: stats.acceptedAnswers, icon: CheckCircle2 },
          { label: "Solved questions", value: stats.solvedQuestions, icon: CheckCircle2 },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="card-surface p-5">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
              <Icon size={15} aria-hidden="true" className="text-[var(--color-accent)]" />
              {label}
            </div>
            <p className="mt-2 font-display text-3xl font-bold">{value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="my-questions" className="card-surface p-6">
          <h2 id="my-questions" className="font-display text-xl font-semibold">
            Your questions
          </h2>
          {questions.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--color-muted)]">
              You have not asked anything yet.{" "}
              <Link to="/questions/new" className="font-semibold text-[var(--color-accent-hover)] hover:underline">
                Ask a question
              </Link>
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--color-line)]">
              {questions.map((q) => (
                <li key={q.id} className="py-3 first:pt-0 last:pb-0">
                  <Link
                    to={`/questions/${q.id}`}
                    className="font-medium hover:text-[var(--color-accent-hover)] hover:underline"
                  >
                    {q.title}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
                    <span>{formatDate(q.createdAt)}</span>
                    <span>·</span>
                    <span>{q.answerCount} answers</span>
                    {q.solvedAnswerId && <Badge tone="success">Solved</Badge>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="my-answers" className="card-surface p-6">
          <h2 id="my-answers" className="font-display text-xl font-semibold">
            Your answers
          </h2>
          {answers.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--color-muted)]">
              You have not answered any questions yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--color-line)]">
              {answers.map((a) => (
                <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                  <Link
                    to={`/questions/${a.questionId}`}
                    className="font-medium hover:text-[var(--color-accent-hover)] hover:underline"
                  >
                    {a.questionTitle}
                  </Link>
                  <p className="mt-1 line-clamp-2 text-sm text-[var(--color-muted)]">{a.body}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-muted)]">
                    <span>{formatDate(a.createdAt)}</span>
                    {a.isAccepted && <Badge tone="success">Accepted</Badge>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
