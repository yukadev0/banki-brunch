import { MessageSquare } from "lucide-react";
import { EmptyState } from "~/components/ui/EmptyState";
import { canModify, type Actor } from "~/lib/permissions";
import type { AnswerListItem } from "~/repositories/answer/repository";
import { AnswerCard } from "./AnswerCard";

type AnswerListProps = {
  answers: AnswerListItem[];
  signedIn: boolean;
  canEditQuestion: boolean;
  actor: Actor | null;
};

export function AnswerList({
  answers,
  signedIn,
  canEditQuestion,
  actor,
}: AnswerListProps) {
  return (
    <section id="answers" className="mt-8" aria-label="Answers">
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
        <MessageSquare size={18} strokeWidth={1.75} aria-hidden="true" />
        {answers.length} {answers.length === 1 ? "Answer" : "Answers"}
      </h2>

      <div className="mt-4 space-y-3">
        {answers.length === 0 ? (
          <EmptyState
            title="No answers yet"
            description="Know the answer? Share what worked for you and help this person move forward."
          />
        ) : (
          answers.map((answer) => (
            <AnswerCard
              key={answer.id}
              answer={answer}
              signedIn={signedIn}
              canEditQuestion={canEditQuestion}
              canEditAnswer={canModify(actor, answer.authorId)}
            />
          ))
        )}
      </div>
    </section>
  );
}
