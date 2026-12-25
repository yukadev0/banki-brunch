import { Link } from "react-router";
import { ArrowRight, Coffee, MessageSquare, Sparkles } from "lucide-react";
import { Badge } from "~/components/ui/Badge";
import { EmptyState } from "~/components/ui/EmptyState";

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

const filters = ["Newest", "Unanswered", "Most Voted", "Solved"];
const popularTags = ["typescript", "react", "cloudflare", "drizzle", "career"];

export default function Home() {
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
                to="/questions/new"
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
          </div>
        </section>

        <section className="mt-7" aria-label="Questions">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] pb-3">
            <h2 className="font-display text-xl font-semibold">Questions</h2>
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter questions">
              {filters.map((filter, index) => (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={index === 0}
                  className={
                    index === 0
                      ? "rounded-lg bg-[var(--color-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent-hover)]"
                      : "rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--color-muted)] transition hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-fg)]"
                  }
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <EmptyState
              title="No questions yet"
              description="Be the first to start a conversation. Ask about code, career, tools, or anything worth unpacking."
              action={
                <Link
                  to="/questions/new"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-hover)]"
                >
                  Ask the first question
                  <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                </Link>
              }
            />
          </div>
        </section>
      </div>

      <aside className="space-y-5" aria-label="Sidebar">
        <div className="card-surface p-5">
          <h3 className="font-display text-base font-semibold">Popular Tags</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {popularTags.map((tag) => (
              <Link key={tag} to="/tags">
                <Badge>#{tag}</Badge>
              </Link>
            ))}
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
