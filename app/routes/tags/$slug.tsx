import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { QuestionList } from "~/features/questions/QuestionList";
import { TagHeader } from "~/features/tags/TagHeader";
import { errorResponse } from "~/lib/http";
import { questionDeps, repos } from "~/services/deps";
import { listQuestions } from "~/services/question.service";
import type { Route } from "./+types/$slug";

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    {
      title: loaderData
        ? `#${loaderData.tag.name} — Banki Brunch`
        : "Tag — Banki Brunch",
    },
  ];
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const [tag, result] = await Promise.all([
    repos(context).tags.findBySlug(params.slug),
    listQuestions(questionDeps(context), { tagSlug: params.slug }),
  ]);
  if (!tag) throw new Response("Tag not found", { status: 404 });
  if (!result.ok) throw errorResponse(result.error);

  return {
    tag,
    questions: result.value,
  };
}

export default function TagDetail({ loaderData }: Route.ComponentProps) {
  const { tag, questions } = loaderData;

  return (
    <div className="mx-auto max-w-3xl py-4">
      <Link
        to="/tags"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-muted underline-offset-4 hover:text-accent hover:underline"
      >
        <ArrowLeft size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
        All tags
      </Link>

      <TagHeader tag={tag} />

      <div className="mt-7">
        <QuestionList
          questions={questions}
          empty={{
            title: "No questions with this tag yet",
            description: "Start the conversation for this topic.",
            actionLabel: "Ask a Question",
          }}
        />
      </div>
    </div>
  );
}
