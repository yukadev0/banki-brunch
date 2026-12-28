import { useLoaderData } from "react-router";
import type { Route } from "./+types/home";
import { getSession } from "~/lib/auth.helper";
import { TagRepository } from "~/repositories/tag/repository";
import type { QuestionFilter } from "~/repositories/question/types";
import { questionDeps } from "~/services/deps";
import { listQuestions } from "~/services/question.service";
import { HomeHero } from "~/features/home/HomeHero";
import { HomeSidebar } from "~/features/home/HomeSidebar";
import { QuestionFilters, questionFilters } from "~/features/questions/QuestionFilters";
import { QuestionList } from "~/features/questions/QuestionList";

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

  const [session, result, tags] = await Promise.all([
    getSession(context, request),
    listQuestions(questionDeps(context), { filter, search, tagSlug }),
    new TagRepository(context.db).findAll(),
  ]);

  const questions = result.ok ? result.value : [];
  return {
    questions,
    error: result.ok ? null : result.error.message,
    tags: tags.slice(0, 12),
    filter,
    search,
    tagSlug,
    signedIn: Boolean(session),
    stats: {
      questions: questions.length,
      answers: questions.reduce((sum, q) => sum + q.answerCount, 0),
      solved: questions.filter((q) => q.solvedAnswerId).length,
    },
  };
}

export default function Home() {
  const { questions, error, tags, filter, search, tagSlug, stats, signedIn } =
    useLoaderData<typeof loader>();

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div>
        <HomeHero signedIn={signedIn} stats={stats} />

        <section className="mt-7" aria-label="Questions">
          <QuestionFilters filter={filter} search={search} tagSlug={tagSlug} />
          <QuestionList
            questions={questions}
            signedIn={signedIn}
            error={error}
            empty={{
              title: "No questions yet",
              description:
                search || tagSlug || filter !== "newest"
                  ? "Nothing matches these filters yet. Try another filter or ask the first question."
                  : "Be the first to start a conversation. Ask about code, career, tools, or anything worth unpacking.",
              actionLabel: "Ask the first question",
              showArrow: true,
            }}
          />
        </section>
      </div>

      <HomeSidebar tags={tags} />
    </div>
  );
}
