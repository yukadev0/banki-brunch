import { Form } from "react-router";
import { CheckCircle2 } from "lucide-react";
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
    <section aria-labelledby="on-the-table" className="card-surface p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="on-the-table" className="font-display text-xl font-semibold">
          On the table
        </h2>
        {isHost && activeQuestion && (
          <Form method="post">
            <input type="hidden" name="intent" value="question-status" />
            <input type="hidden" name="roomQuestionId" value={activeQuestion.id} />
            <input type="hidden" name="status" value="answered" />
            <Button type="submit" size="sm" variant="secondary">
              <CheckCircle2 size={14} aria-hidden="true" />
              Mark answered
            </Button>
          </Form>
        )}
      </div>

      {activeQuestion ? (
        <>
          <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-fg">
            {activeQuestion.body}
          </p>
          <p className="mt-3 text-xs text-muted">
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
