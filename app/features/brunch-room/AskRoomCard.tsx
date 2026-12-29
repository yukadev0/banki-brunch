import { Form, Link } from "react-router";
import { Button } from "~/components/ui/Button";
import { Textarea } from "~/components/ui/Input";
import type { RoomStatus } from "~/repositories/room/repository";

type AskRoomCardProps = {
  signedIn: boolean;
  roomStatus: RoomStatus;
};

export function AskRoomCard({ signedIn, roomStatus }: AskRoomCardProps) {
  return (
    <section aria-labelledby="ask-room" className="sheet p-5">
      <h2 id="ask-room" className="font-display text-lg font-semibold">
        Ask the room
      </h2>
      {signedIn ? (
        roomStatus === "open" ? (
          <Form method="post" className="mt-3 space-y-3">
            <input type="hidden" name="intent" value="ask" />
            <label className="sr-only" htmlFor="room-question-body">
              Your question
            </label>
            <Textarea
              id="room-question-body"
              name="body"
              required
              minLength={10}
              maxLength={2000}
              placeholder="What are you working through?"
              className="min-h-28"
            />
            <Button type="submit" className="w-full">
              Send question
            </Button>
          </Form>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-muted">
            The room is closed. Questions will reopen when the host starts a new
            session.
          </p>
        )
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm leading-relaxed text-muted">
            Sign in with Discord to ask questions and leave hints.
          </p>
          <Link
            to="/login?redirectTo=/brunch-room"
            className="inline-flex w-full items-center justify-center rounded-xs border border-accent bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:border-accent-hover hover:bg-accent-hover"
          >
            Sign in with Discord
          </Link>
        </div>
      )}
    </section>
  );
}
