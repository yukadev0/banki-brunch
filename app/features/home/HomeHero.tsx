import { Link } from "react-router";
import { routes } from "~/lib/routes";
import { useUser } from "~/lib/user-context";

type HomeHeroProps = {
  stats: {
    questions: number;
    answers: number;
    solved: number;
  };
};

export function HomeHero({ stats }: HomeHeroProps) {
  const signedIn = Boolean(useUser());
  return (
    <section className="border-b border-rule pb-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        Issue № 01 · A calmer place to ask
      </p>
      <h1 className="mt-4 max-w-[20ch] font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-[44px]">
        Good questions start{" "}
        <em className="font-normal italic text-accent">good conversations.</em>
      </h1>
      <p className="mt-4 max-w-[58ch] text-[15px] leading-relaxed text-muted">
        Share what you are stuck on, help someone else out, or pull up a chair
        in the Brunch Room for a live discussion.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          to={signedIn ? routes.questions.new : routes.login}
          className="inline-flex items-center justify-center rounded-xs border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:border-accent-hover hover:bg-accent-hover"
        >
          Ask a Question
        </Link>
        <Link
          to={routes.brunchRoom}
          className="inline-flex items-center justify-center rounded-xs border border-line bg-transparent px-5 py-2.5 text-sm font-medium text-fg transition-colors hover:border-fg"
        >
          Join Brunch Room
        </Link>
      </div>
      <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-4 font-mono text-xs text-muted">
        <div className="flex items-baseline gap-2">
          <dt>Questions</dt>
          <dd className="font-medium text-fg">{stats.questions}</dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt>Answers</dt>
          <dd className="font-medium text-fg">{stats.answers}</dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt>Solved</dt>
          <dd className="font-medium text-fg">{stats.solved}</dd>
        </div>
      </dl>
    </section>
  );
}
