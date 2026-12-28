import { Form } from "react-router";
import { Clock } from "lucide-react";
import { Button } from "~/components/ui/Button";
import type {
  RoomHintListItem,
  RoomQuestionListItem,
} from "~/repositories/room/repository";

type RoomQueueCardProps = {
  queue: RoomQuestionListItem[];
  hintsByQuestion: Record<string, RoomHintListItem[]>;
  isHost: boolean;
};

export function RoomQueueCard({ queue, hintsByQuestion, isHost }: RoomQueueCardProps) {
  return (
    <section aria-labelledby="queue-heading" className="card-surface p-6">
      <h2
        id="queue-heading"
        className="flex items-center gap-2 font-display text-xl font-semibold"
      >
        <Clock size={18} aria-hidden="true" className="text-accent" />
        Queue ({queue.length})
      </h2>
      {queue.length === 0 ? (
        <p className="mt-3 text-sm text-muted">The queue is clear.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {queue.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-bg p-4"
            >
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-wrap text-sm">{item.body}</p>
                <p className="mt-1 text-xs text-muted">
                  {item.authorName} · {hintsByQuestion[item.id]?.length ?? 0} hints
                </p>
              </div>
              {isHost && (
                <Form method="post">
                  <input type="hidden" name="intent" value="question-status" />
                  <input type="hidden" name="roomQuestionId" value={item.id} />
                  <input type="hidden" name="status" value="active" />
                  <Button type="submit" size="sm" variant="secondary">
                    Put on table
                  </Button>
                </Form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
