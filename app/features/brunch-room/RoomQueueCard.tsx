import { Form } from "react-router";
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
    <section aria-labelledby="queue-heading" className="border-t-2 border-rule pt-4">
      <h2 id="queue-heading" className="font-display text-xl font-semibold tracking-tight">
        Queue ({queue.length})
      </h2>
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
