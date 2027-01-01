import { ChevronDown, ChevronUp } from "lucide-react";
import { Link, useFetcher } from "react-router";
import { routes } from "~/lib/routes";
import { useUser } from "~/lib/user-context";
import { cn } from "~/lib/utils";
import type { VoteTargetType } from "~/repositories/vote/repository";

type VoteControlProps = {
  targetType: VoteTargetType;
  targetId: string;
  score: number;
  viewerVote: -1 | 0 | 1;
};

export function VoteControl({
  targetType,
  targetId,
  score,
  viewerVote,
}: VoteControlProps) {
  const signedIn = Boolean(useUser());
  const fetcher = useFetcher<{
    score?: number;
    viewerVote?: -1 | 0 | 1;
    error?: string;
  }>();
  const pending = fetcher.formData;
  const isPendingForThis =
    fetcher.state !== "idle" && pending?.get("targetId") === targetId;

  const pendingValue = Number(pending?.get("value"));
  const optimisticVote =
    isPendingForThis && (pendingValue === 1 || pendingValue === -1)
      ? viewerVote === pendingValue
        ? 0
        : pendingValue
      : viewerVote;
  const shownScore = isPendingForThis
    ? score - viewerVote + optimisticVote
    : (fetcher.data?.score ?? score);
  const shownVote = isPendingForThis
    ? optimisticVote
    : (fetcher.data?.viewerVote ?? viewerVote);

  function vote(value: 1 | -1) {
    if (!signedIn) return;
    const form = new FormData();
    form.set("targetType", targetType);
    form.set("targetId", targetId);
    form.set("value", String(value));
    fetcher.submit(form, { method: "post", action: routes.api.vote });
  }

  if (!signedIn) {
    return (
      <Link
        to={routes.login}
        title="Sign in to vote"
        className="flex w-9 flex-col items-center rounded-xs border border-line py-1 font-mono text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <ChevronUp size={15} strokeWidth={1.75} aria-hidden="true" />
        <span className="py-0.5">{shownScore}</span>
        <ChevronDown size={15} strokeWidth={1.75} aria-hidden="true" />
      </Link>
    );
  }

  return (
    <div className="flex w-9 flex-col items-center font-mono">
      <button
        type="button"
        onClick={() => vote(1)}
        disabled={fetcher.state !== "idle"}
        aria-label="Upvote"
        aria-pressed={shownVote === 1}
        className={cn(
          "p-1 transition-colors disabled:opacity-50",
          shownVote === 1 ? "text-accent" : "text-muted hover:text-accent",
        )}
      >
        <ChevronUp size={19} strokeWidth={2} aria-hidden="true" />
      </button>
      <span className="py-0.5 text-xs font-medium tabular-nums text-fg">
        {shownScore}
      </span>
      <button
        type="button"
        onClick={() => vote(-1)}
        disabled={fetcher.state !== "idle"}
        aria-label="Downvote"
        aria-pressed={shownVote === -1}
        className={cn(
          "p-1 transition-colors disabled:opacity-50",
          shownVote === -1 ? "text-danger" : "text-muted hover:text-danger",
        )}
      >
        <ChevronDown size={19} strokeWidth={2} aria-hidden="true" />
      </button>
      {fetcher.data?.error && (
        <span
          role="alert"
          className="w-16 text-center font-sans text-[10px] leading-tight text-danger"
        >
          {fetcher.data.error}
        </span>
      )}
    </div>
  );
}
