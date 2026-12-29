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
    <section id="answers" className="mt-10" aria-label="Answers">
      <h2 className="border-b border-rule pb-2.5 font-display text-xl font-semibold tracking-tight">
        {answers.length} {answers.length === 1 ? "Answer" : "Answers"}
      </h2>

      {answers.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No answers yet"
            description="Know the answer? Share what worked for you and help this person move forward."
          />
        </div>
      ) : (
        <div className="divide-y divide-line">
          {answers.map((answer) => (
            <AnswerCard
              key={answer.id}
              answer={answer}
              signedIn={signedIn}
              canEditQuestion={canEditQuestion}
              canEditAnswer={canModify(actor, answer.authorId)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
