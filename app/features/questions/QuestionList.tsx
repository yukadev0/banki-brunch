import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { EmptyState } from "~/components/ui/EmptyState";
import { QuestionCard } from "~/components/QuestionCard";
import type { QuestionListItem } from "~/repositories/question/types";

type QuestionListProps = {
  questions: QuestionListItem[];
  signedIn: boolean;
  error?: string | null;
  empty?: {
    title: string;
    description: string;
    actionLabel: string;
    showArrow?: boolean;
  };
};

export function QuestionList({
  questions,
  signedIn,
  error,
  empty,
}: QuestionListProps) {
  return (
    <>
      {error && (
        <div role="alert" className="card-surface mt-5 p-5 text-sm text-[var(--color-danger)]">
          {error}
        </div>
      )}

      <div className="mt-5 space-y-3">
        {questions.length === 0 ? (
          <EmptyState
            title={empty?.title ?? "No questions yet"}
            description={
              empty?.description ??
              "Be the first to start a conversation. Ask about code, career, tools, or anything worth unpacking."
            }
            action={
              <Link
                to={signedIn ? "/questions/new" : "/login"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-hover)]"
              >
                {empty?.actionLabel ?? "Ask the first question"}
                {(empty?.showArrow ?? true) && (
                  <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                )}
              </Link>
            }
          />
        ) : (
          questions.map((question) => (
            <QuestionCard key={question.id} question={question} />
          ))
        )}
      </div>
    </>
  );
}
