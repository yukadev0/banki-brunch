import { Form } from "react-router";
import { Button } from "~/components/ui/Button";
import { Textarea } from "~/components/ui/Input";
import type { RoomStatus } from "~/repositories/room/repository";

type HintFormProps = {
  roomQuestionId: string;
  signedIn: boolean;
  roomStatus: RoomStatus;
};

export function HintForm({ roomQuestionId, signedIn, roomStatus }: HintFormProps) {
  if (!signedIn || roomStatus !== "open") return null;

  return (
    <Form method="post" className="mt-3 flex flex-col gap-2 sm:flex-row">
      <input type="hidden" name="intent" value="hint" />
      <input type="hidden" name="roomQuestionId" value={roomQuestionId} />
      <label className="sr-only" htmlFor="hint-body">
        Add a hint
      </label>
      <Textarea
        id="hint-body"
        name="body"
        required
        minLength={4}
        maxLength={1000}
        placeholder="Give a hint..."
        className="min-h-16 flex-1 resize-none"
      />
      <Button type="submit" size="md" className="sm:self-end">
        Add hint
      </Button>
    </Form>
  );
}
