import { Button } from "~/components/ui/Button";
import type {
  RoomCommandSender,
  RoomHintItem,
  RoomQuestionItem,
} from "~/lib/brunch-room/protocol";
import { HintForm } from "./HintForm";
import { HintList } from "./HintList";
import { InlineFeedback } from "./RoomFeedback";
import { useRoomCommand } from "./useRoomCommand";

type ActiveQuestionCardProps = {
  activeQuestion: RoomQuestionItem | null;
  hints: RoomHintItem[];
  isPresenter: boolean;
  send: RoomCommandSender;
};

export function ActiveQuestionCard({
  activeQuestion,
  hints,
  isPresenter,
  send,
}: ActiveQuestionCardProps) {
  const statusCommand = useRoomCommand(send);

  return (
    <section aria-labelledby="on-the-table" className="sheet p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <h2 id="on-the-table" className="font-display text-xl font-semibold tracking-tight">
          On the table
        </h2>
        {isPresenter && activeQuestion && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            loading={statusCommand.pending}
            onClick={() =>
              void statusCommand.run({
                type: "question.status",
                questionId: activeQuestion.id,
                status: "answered",
              })
            }
          >
            Mark answered
          </Button>
        )}
      </div>

      <InlineFeedback error={statusCommand.error} notice={statusCommand.notice} />

      {activeQuestion ? (
        <>
          <p className="mt-5 whitespace-pre-wrap font-display text-xl leading-snug text-fg sm:text-[22px]">
            {activeQuestion.body}
          </p>
          <p className="mt-3 font-mono text-xs text-muted">
            Asked by {activeQuestion.authorName}
          </p>

          <HintList hints={hints} />
          {isPresenter ? (
            <HintForm
              questionId={activeQuestion.id}
              questionBody={activeQuestion.body}
              existingHints={hints.map((hint) => hint.body)}
              send={send}
            />
          ) : (
            <p className="mt-4 border-t border-line pt-4 text-xs text-muted">
              Only the presenter can give hints.
            </p>
          )}
        </>
      ) : (
        <p className="mt-4 text-sm text-muted">
          Nothing on the table right now. Ask the first question to get started.
        </p>
      )}
    </section>
  );
}
