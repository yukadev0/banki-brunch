import { Link } from "react-router";
import { Coffee, Sparkles } from "lucide-react";
import { Badge } from "~/components/ui/Badge";

type HomeHeroProps = {
  signedIn: boolean;
  stats: {
    questions: number;
    answers: number;
    solved: number;
  };
};

export function HomeHero({ signedIn, stats }: HomeHeroProps) {
  return (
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
  );
}
