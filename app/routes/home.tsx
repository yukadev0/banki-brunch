import { HomeHero } from "~/features/home/HomeHero";
import { HomeSidebar } from "~/features/home/HomeSidebar";
import { Pagination } from "~/components/ui/Pagination";
import {
  QuestionFilters,
  questionFilters,
} from "~/features/questions/QuestionFilters";
import { QuestionList } from "~/features/questions/QuestionList";
import { parsePageParam } from "~/lib/http";
import { routes, withSearch } from "~/lib/routes";
import { QUESTIONS_PAGE_SIZE, type QuestionFilter } from "~/repositories/question/types";
import { repos } from "~/services/deps";
import { listQuestionPage } from "~/services/question.service";
import type { Route } from "./+types/home";

export function meta() {
  return [
    { title: "Banki Brunch — Ask, answer, learn together" },
    {
      name: "description",
      content:
        "A calm Q&A community for curious people. Ask a question, share an answer, and join the Brunch Room.",
    },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const rawFilter = params.get("filter");
  const filter = questionFilters.some((f) => f.key === rawFilter)
    ? (rawFilter as QuestionFilter)
    : "newest";
  const search = params.get("q")?.trim() || undefined;
  const tagSlug = params.get("tag")?.trim().toLowerCase() || undefined;
  const page = parsePageParam(params.get("page"));

  const r = repos(context);
  const [result, tags, stats] = await Promise.all([
    listQuestionPage(
      { questions: r.questions },
      { filter, search, tagSlug, page, pageSize: QUESTIONS_PAGE_SIZE },
    ),
    r.tags.findAll(),
    r.questions.getStats(),
  ]);

  const questionPage = result.ok
    ? result.value
    : { items: [], page: 1, pageSize: QUESTIONS_PAGE_SIZE, total: 0, totalPages: 1 };
  return {
    questions: questionPage.items,
    page: questionPage.page,
    totalPages: questionPage.totalPages,
    error: result.ok ? null : result.error.message,
    tags: tags.slice(0, 12),
    filter,
    search,
    tagSlug,
    stats,
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { questions, page, totalPages, error, tags, filter, search, tagSlug, stats } =
    loaderData;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div>
        <HomeHero stats={stats} />

        <section className="mt-8" aria-label="Questions">
          <QuestionFilters filter={filter} search={search} tagSlug={tagSlug} />
          <QuestionList
            questions={questions}
            error={error}
            empty={{
              title: "No questions yet",
              description:
                search || tagSlug || filter !== "newest"
                  ? "Nothing matches these filters yet. Try another filter or ask the first question."
                  : "Be the first to start a conversation. Ask about code, career, tools, or anything worth unpacking.",
              actionLabel: "Ask the first question",
            }}
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            hrefForPage={(nextPage) =>
              withSearch(routes.home, {
                filter: filter !== "newest" ? filter : undefined,
                q: search,
                tag: tagSlug,
                page: nextPage > 1 ? nextPage : undefined,
              })
            }
          />
        </section>
      </div>

      <HomeSidebar tags={tags} />
    </div>
  );
}
