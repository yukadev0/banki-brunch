import { Link, useLoaderData } from "react-router";
import { QuestionList } from "~/features/questions/QuestionList";
import { TagHeader } from "~/features/tags/TagHeader";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { questionDeps, repos } from "~/services/deps";
import { listQuestions } from "~/services/question.service";
import type { Route } from "./+types/tags.$slug";

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    {
      title: loaderData
        ? `#${loaderData.tag.name} — Banki Brunch`
        : "Tag — Banki Brunch",
    },
  ];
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
        className="font-mono text-xs text-muted underline-offset-4 hover:text-accent hover:underline"
      >
        ← All tags
      </Link>

      <TagHeader tag={tag} />

      <div className="mt-7">
        <QuestionList
          questions={questions}
          signedIn={signedIn}
          empty={{
            title: "No questions with this tag yet",
            description: "Start the conversation for this topic.",
            actionLabel: "Ask a Question",
            showArrow: false,
          }}
        />
      </div>
    </div>
  );
}
