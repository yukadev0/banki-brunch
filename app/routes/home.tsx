import { Link, useLoaderData } from "react-router";
import { ArrowRight, Coffee, MessageSquare, Sparkles } from "lucide-react";
import type { Route } from "./+types/home";
import { Badge } from "~/components/ui/Badge";
import { EmptyState } from "~/components/ui/EmptyState";
import { QuestionCard } from "~/components/QuestionCard";
import { getSession } from "~/lib/auth.helper";
import { TagRepository } from "~/repositories/tag/repository";
import type { QuestionFilter } from "~/repositories/question/types";
import { questionDeps } from "~/services/deps";
import { listQuestions } from "~/services/question.service";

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

const filters: { key: QuestionFilter; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "unanswered", label: "Unanswered" },
  { key: "most_voted", label: "Most Voted" },
  { key: "solved", label: "Solved" },
];

export async function loader({ request, context }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const rawFilter = params.get("filter");
  const filter = filters.some((f) => f.key === rawFilter)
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

function filterHref(filter: QuestionFilter, search?: string, tagSlug?: string): string {
  const params = new URLSearchParams();
  if (filter !== "newest") params.set("filter", filter);
  if (search) params.set("q", search);
  if (tagSlug) params.set("tag", tagSlug);
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

export default function Home() {
  const { questions, error, tags, filter, search, tagSlug, stats, signedIn } =
    useLoaderData<typeof loader>();

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div>
        <section className="card-surface relative overflow-hidden p-7 sm:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[var(--color-accent-soft)] opacity-70 blur-2xl"
          />
          <div className="relative max-w-xl">
            <Badge tone="accent">
              <Sparkles size={12} strokeWidth={1.75} className="mr-1" aria-hidden="true" />
              A calmer place to ask
            </Badge>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Good questions start good conversations.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)] sm:text-base">
              Share what you are stuck on, help someone else out, or pull up a chair in the
              Brunch Room for a live discussion.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to={signedIn ? "/questions/new" : "/login"}
                className="inline-flex items-center justify-center rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-hover)]"
              >
                Ask a Question
              </Link>
              <Link
                to="/brunch-room"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold transition hover:bg-[var(--color-accent-soft)]"
              >
                <Coffee size={16} strokeWidth={1.75} aria-hidden="true" />
                Join Brunch Room
              </Link>
            </div>
            <dl className="mt-7 flex flex-wrap gap-6 border-t border-[var(--color-line)] pt-4 text-xs text-[var(--color-muted)]">
              <div>
                <dt className="inline">Questions </dt>
                <dd className="inline font-semibold text-[var(--color-fg)]">{stats.questions}</dd>
              </div>
              <div>
                <dt className="inline">Answers </dt>
                <dd className="inline font-semibold text-[var(--color-fg)]">{stats.answers}</dd>
              </div>
              <div>
                <dt className="inline">Solved </dt>
                <dd className="inline font-semibold text-[var(--color-fg)]">{stats.solved}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="mt-7" aria-label="Questions">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] pb-3">
            <h2 className="font-display text-xl font-semibold">Questions</h2>
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter questions">
              {filters.map((item) => (
                <Link
                  key={item.key}
                  to={filterHref(item.key, search, tagSlug)}
                  role="tab"
                  aria-selected={filter === item.key}
                  className={
                    filter === item.key
                      ? "rounded-lg bg-[var(--color-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent-hover)]"
                      : "rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--color-muted)] transition hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-fg)]"
                  }
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {(search || tagSlug) && (
            <p className="mt-3 text-xs text-[var(--color-muted)]">
              Filtering
              {search ? <> by <strong className="text-[var(--color-fg)]">“{search}”</strong></> : null}
              {tagSlug ? <> in <strong className="text-[var(--color-fg)]">#{tagSlug}</strong></> : null}
              {" · "}
              <Link to="/" className="text-[var(--color-accent-hover)] hover:underline">
                Clear filters
              </Link>
            </p>
          )}

          {error && (
            <div role="alert" className="card-surface mt-5 p-5 text-sm text-[var(--color-danger)]">
              {error}
            </div>
          )}

          <div className="mt-5 space-y-3">
            {questions.length === 0 ? (
              <EmptyState
                title="No questions yet"
                description={
                  search || tagSlug || filter !== "newest"
                    ? "Nothing matches these filters yet. Try another filter or ask the first question."
                    : "Be the first to start a conversation. Ask about code, career, tools, or anything worth unpacking."
                }
                action={
                  <Link
                    to={signedIn ? "/questions/new" : "/login"}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-hover)]"
                  >
                    Ask the first question
                    <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                  </Link>
                }
              />
            ) : (
              questions.map((question) => (
                <QuestionCard key={question.id} question={question} />
              ))
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-5" aria-label="Sidebar">
        <div className="card-surface p-5">
          <h3 className="font-display text-base font-semibold">Popular Tags</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tags.length === 0 ? (
              <p className="text-xs text-[var(--color-muted)]">No tags yet.</p>
            ) : (
              tags.map((t) => (
                <Link key={t.id} to={`/?tag=${encodeURIComponent(t.slug)}`}>
                  <Badge>#{t.name}</Badge>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="card-surface p-5">
          <h3 className="font-display text-base font-semibold">How it works</h3>
          <ol className="mt-3 space-y-3 text-sm text-[var(--color-muted)]">
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-xs font-semibold text-[var(--color-accent-hover)]">
                1
              </span>
              Ask a clear question with a bit of context.
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-xs font-semibold text-[var(--color-accent-hover)]">
                2
              </span>
              Answer others and vote up helpful replies.
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-xs font-semibold text-[var(--color-accent-hover)]">
                3
              </span>
              Mark the answer that solved it.
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-accent-soft)] p-5">
          <div className="flex items-center gap-2 font-display text-base font-semibold">
            <MessageSquare size={17} strokeWidth={1.75} className="text-[var(--color-accent)]" aria-hidden="true" />
            Brunch Room
          </div>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            Join a live table, drop a question in the queue, and share hints in real time.
          </p>
          <Link
            to="/brunch-room"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-accent-hover)] hover:underline"
          >
            Open the room
            <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </aside>
    </div>
  );
}
