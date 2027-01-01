import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button } from "~/components/ui/Button";
import { Textarea } from "~/components/ui/Input";
import type { RoomCommandSender } from "~/lib/brunch-room/protocol";
import { routes, withSearch } from "~/lib/routes";
import { InlineFeedback } from "./RoomFeedback";
import { useRoomCommand } from "./useRoomCommand";

type AskRoomCardProps = {
  signedIn: boolean;
  send: RoomCommandSender;
};

export function AskRoomCard({ signedIn, send }: AskRoomCardProps) {
  const [body, setBody] = useState("");
  const { run, pending, error, notice } = useRoomCommand(send);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await run({ type: "question.ask", body });
    if (result.ok) setBody("");
  }

  return (
    <section aria-labelledby="ask-room" className="sheet p-5">
      <h2 id="ask-room" className="font-display text-lg font-semibold">
        Ask the room
      </h2>
      {signedIn ? (
        <>
          <form onSubmit={onSubmit} className="mt-3 space-y-3">
            <label className="sr-only" htmlFor="room-question-body">
              Your question
            </label>
            <Textarea
              id="room-question-body"
              name="body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              required
              minLength={10}
              maxLength={2000}
              placeholder="What are you working through?"
              className="min-h-28"
            />
            <Button type="submit" loading={pending} className="w-full">
              Send question
            </Button>
          </form>
          <InlineFeedback error={error} notice={notice} />
        </>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm leading-relaxed text-muted">
            Sign in with Discord to ask questions and leave hints.
          </p>
          <Link
            to={withSearch(routes.login, { redirectTo: routes.brunchRoom })}
            className="inline-flex w-full items-center justify-center rounded-xs border border-accent bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:border-accent-hover hover:bg-accent-hover"
          >
            Sign in with Discord
          </Link>
        </div>
      )}
    </section>
  );
}
