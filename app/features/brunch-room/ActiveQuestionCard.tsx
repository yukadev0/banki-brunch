import { Form } from "react-router";
import { Button } from "~/components/ui/Button";
import type {
  RoomHintListItem,
  RoomQuestionListItem,
  RoomStatus,
} from "~/repositories/room/repository";
import { HintList } from "./HintList";
import { HintForm } from "./HintForm";

type ActiveQuestionCardProps = {
  activeQuestion: RoomQuestionListItem | null;
  hints: RoomHintListItem[];
  isHost: boolean;
  signedIn: boolean;
  roomStatus: RoomStatus;
};

export function ActiveQuestionCard({
  activeQuestion,
  hints,
  isHost,
  signedIn,
  roomStatus,
}: ActiveQuestionCardProps) {
  return (
    <section aria-labelledby="on-the-table" className="sheet p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <h2 id="on-the-table" className="font-display text-xl font-semibold tracking-tight">
          On the table
        </h2>
        {isHost && activeQuestion && (
          <Form method="post">
            <input type="hidden" name="intent" value="question-status" />
            <input type="hidden" name="roomQuestionId" value={activeQuestion.id} />
            <input type="hidden" name="status" value="answered" />
            <Button type="submit" size="sm" variant="secondary">
              Mark answered
            </Button>
          </Form>
        )}
      </div>

      {activeQuestion ? (
        <>
          <p className="mt-5 whitespace-pre-wrap font-display text-xl leading-snug text-fg sm:text-[22px]">
            {activeQuestion.body}
          </p>
          <p className="mt-3 font-mono text-xs text-muted">
            Asked by {activeQuestion.authorName}
          </p>

          <HintList hints={hints} />
          <HintForm
            roomQuestionId={activeQuestion.id}
            signedIn={signedIn}
            roomStatus={roomStatus}
          />
        </>
      ) : (
        <p className="mt-4 text-sm text-muted">
          Nothing on the table right now. Ask the first question to get started.
        </p>
      )}
    </section>
  );
}
