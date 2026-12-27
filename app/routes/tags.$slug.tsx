import { Link, useLoaderData } from "react-router";
import type { Route } from "./+types/tags.$slug";
import { Badge } from "~/components/ui/Badge";
import { EmptyState } from "~/components/ui/EmptyState";
import { QuestionCard } from "~/components/QuestionCard";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { repos, questionDeps } from "~/services/deps";
import { listQuestions } from "~/services/question.service";

export function meta({ data }: Route.MetaArgs) {
  return [{ title: data ? `#${data.tag.name} — Banki Brunch` : "Tag — Banki Brunch" }];
}

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const [tag, session, result] = await Promise.all([
    repos(context).tags.findBySlug(params.slug),
    getSession(context, request),
    listQuestions(questionDeps(context), { tagSlug: params.slug }),
  ]);
  if (!tag) throw new Response("Tag not found", { status: 404 });
  if (!result.ok) throw errorResponse(result.error);

  return {
    tag,
    questions: result.value,
    signedIn: Boolean(session),
  };
}

export default function TagDetail() {
  const { tag, questions, signedIn } = useLoaderData<typeof loader>();

  return (
    <div className="mx-auto max-w-3xl py-4">
      <Link
        to="/tags"
        className="text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-accent-hover)]"
      >
        ← All tags
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold">
          <span className="text-[var(--color-accent-hover)]">#</span>
          {tag.name}
        </h1>
        <Badge tone="accent">
          {tag.questionCount} {tag.questionCount === 1 ? "question" : "questions"}
        </Badge>
      </div>
      {tag.description && (
        <p className="mt-2 text-sm text-[var(--color-muted)]">{tag.description}</p>
      )}

      <div className="mt-7 space-y-3">
        {questions.length === 0 ? (
          <EmptyState
            title="No questions with this tag yet"
            description="Start the conversation for this topic."
            action={
              <Link
                to={signedIn ? "/questions/new" : "/login"}
                className="inline-flex rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)]"
              >
                Ask a Question
              </Link>
            }
          />
        ) : (
          questions.map((question) => <QuestionCard key={question.id} question={question} />)
        )}
      </div>
    </div>
  );
}
