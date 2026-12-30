import { Button } from "~/components/ui/Button";
import type {
  RoomCommandSender,
  RoomHintItem,
  RoomQuestionItem,
} from "~/lib/brunch-room/protocol";
import { InlineFeedback } from "./RoomFeedback";
import { useRoomCommand } from "./useRoomCommand";

type RoomQueueCardProps = {
  queue: RoomQuestionItem[];
  hintsByQuestion: Record<string, RoomHintItem[]>;
  isPresenter: boolean;
  send: RoomCommandSender;
};

export function RoomQueueCard({
  queue,
  hintsByQuestion,
  isPresenter,
  send,
}: RoomQueueCardProps) {
  const { run, pending, error, notice } = useRoomCommand(send);

  return (
    <section aria-labelledby="queue-heading" className="border-t-2 border-rule pt-4">
      <h2 id="queue-heading" className="font-display text-xl font-semibold tracking-tight">
        Queue ({queue.length})
      </h2>
      <InlineFeedback error={error} notice={notice} />
      {queue.length === 0 ? (
        <p className="mt-3 text-sm text-muted">The queue is clear.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {queue.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-3 py-4"
            >
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{item.body}</p>
                <p className="mt-1.5 font-mono text-[11px] text-muted">
                  {item.authorName} · {hintsByQuestion[item.id]?.length ?? 0} hints
                </p>
              </div>
              {isPresenter && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={pending}
                  onClick={() =>
                    void run({
                      type: "question.status",
                      questionId: item.id,
                      status: "active",
                    })
                  }
                >
                  Put on table
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
