import { Link, useFetcher } from "react-router";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "~/lib/utils";
import type { VoteTargetType } from "~/repositories/vote/repository";

type VoteControlProps = {
  targetType: VoteTargetType;
  targetId: string;
  score: number;
  viewerVote: -1 | 0 | 1;
  signedIn: boolean;
};

export function VoteControl({
  targetType,
  targetId,
  score,
  viewerVote,
  signedIn,
}: VoteControlProps) {
  const fetcher = useFetcher<{ score?: number; viewerVote?: -1 | 0 | 1; error?: string }>();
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
  const shownVote = isPendingForThis ? optimisticVote : (fetcher.data?.viewerVote ?? viewerVote);

  function vote(value: 1 | -1) {
    if (!signedIn) return;
    const form = new FormData();
    form.set("targetType", targetType);
    form.set("targetId", targetId);
    form.set("value", String(value));
    fetcher.submit(form, { method: "post", action: "/api/vote" });
  }

  if (!signedIn) {
    return (
      <Link
        to="/login"
        title="Sign in to vote"
        className="inline-flex flex-col items-center gap-0.5 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-2 py-1.5 text-xs font-semibold text-[var(--color-muted)] hover:text-[var(--color-accent-hover)]"
      >
        <ChevronUp size={16} strokeWidth={2} aria-hidden="true" />
        <span>{shownScore}</span>
        <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
      </Link>
    );
  }

  return (
    <div className="flex flex-col items-center gap-0.5">
      <button
        type="button"
        onClick={() => vote(1)}
        disabled={fetcher.state !== "idle"}
        aria-label="Upvote"
        aria-pressed={shownVote === 1}
        className={cn(
          "rounded-lg p-1 transition-colors hover:bg-[var(--color-accent-soft)]",
          shownVote === 1 ? "text-[var(--color-accent)]" : "text-[var(--color-muted)]",
        )}
      >
        <ChevronUp size={18} strokeWidth={2} aria-hidden="true" />
      </button>
      <span className="text-xs font-semibold tabular-nums">{shownScore}</span>
      <button
        type="button"
        onClick={() => vote(-1)}
        disabled={fetcher.state !== "idle"}
        aria-label="Downvote"
        aria-pressed={shownVote === -1}
        className={cn(
          "rounded-lg p-1 transition-colors hover:bg-[var(--color-accent-soft)]",
          shownVote === -1 ? "text-[var(--color-danger)]" : "text-[var(--color-muted)]",
        )}
      >
        <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
      </button>
      {fetcher.data?.error && (
        <span role="alert" className="text-[10px] text-[var(--color-danger)]">
          {fetcher.data.error}
        </span>
      )}
    </div>
  );
}
