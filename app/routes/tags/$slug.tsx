import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { Pagination } from "~/components/ui/Pagination";
import { QuestionList } from "~/features/questions/QuestionList";
import { TagHeader } from "~/features/tags/TagHeader";
import { errorResponse, parsePageParam } from "~/lib/http";
import { routes, withSearch } from "~/lib/routes";
import { QUESTIONS_PAGE_SIZE } from "~/repositories/question/types";
import { repos } from "~/services/deps";
import { listQuestionPage } from "~/services/question.service";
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

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const page = parsePageParam(new URL(request.url).searchParams.get("page"));
  const r = repos(context);

  const [tag, result] = await Promise.all([
    r.tags.findBySlug(params.slug),
    listQuestionPage(
      { questions: r.questions },
      { tagSlug: params.slug, page, pageSize: QUESTIONS_PAGE_SIZE },
    ),
  ]);
  if (!tag) throw new Response("Tag not found", { status: 404 });
  if (!result.ok) throw errorResponse(result.error);

  return {
    tag,
    questions: result.value.items,
    page: result.value.page,
    totalPages: result.value.totalPages,
  };
}

export default function TagDetail({ loaderData }: Route.ComponentProps) {
  const { tag, questions, page, totalPages } = loaderData;

  return (
    <div className="mx-auto max-w-3xl py-4">
      <Link
        to={routes.tags.index}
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
        <Pagination
          page={page}
          totalPages={totalPages}
          hrefForPage={(nextPage) =>
            withSearch(routes.tags.detail(tag.slug), {
              page: nextPage > 1 ? nextPage : undefined,
            })
          }
        />
      </div>
    </div>
  );
}
