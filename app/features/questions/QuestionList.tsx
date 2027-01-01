import { Link } from "react-router";
import { QuestionCard } from "~/components/QuestionCard";
import { EmptyState } from "~/components/ui/EmptyState";
import { routes } from "~/lib/routes";
import { useUser } from "~/lib/user-context";
import type { QuestionListItem } from "~/repositories/question/types";

type QuestionListProps = {
  questions: QuestionListItem[];
  error?: string | null;
  empty?: {
    title: string;
    description: string;
    actionLabel: string;
  };
};

export function QuestionList({ questions, error, empty }: QuestionListProps) {
  const signedIn = Boolean(useUser());
  return (
    <>
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xs border border-danger/50 bg-surface p-4 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {questions.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={empty?.title ?? "No questions yet"}
            description={
              empty?.description ??
              "Be the first to start a conversation. Ask about code, career, tools, or anything worth unpacking."
            }
            action={
              <Link
                to={signedIn ? routes.questions.new : routes.login}
                className="inline-flex items-center justify-center rounded-xs border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:border-accent-hover hover:bg-accent-hover"
              >
                {empty?.actionLabel ?? "Ask the first question"}
              </Link>
            }
          />
        </div>
      ) : (
        <div className="divide-y divide-line">
          {questions.map((question) => (
            <QuestionCard key={question.id} question={question} />
          ))}
        </div>
      )}
    </>
  );
}
