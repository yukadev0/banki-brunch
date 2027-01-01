import { Link } from "react-router";
import { Button } from "~/components/ui/Button";
import { EmptyState } from "~/components/ui/EmptyState";
import type { RoomCommandSender } from "~/lib/brunch-room/protocol";
import { routes, withSearch } from "~/lib/routes";
import { RoomFeedback } from "./RoomFeedback";
import { useRoomCommand } from "./useRoomCommand";

type RoomClosedStateProps = {
  signedIn: boolean;
  send: RoomCommandSender;
};

export function RoomClosedState({ signedIn, send }: RoomClosedStateProps) {
  const { run, pending, error, notice } = useRoomCommand(send);

  return (
    <div>
      <RoomFeedback error={error} notice={notice} />
      <EmptyState
        title="The Brunch Room is not open yet"
        description={
          signedIn
            ? "Open a live session for everyone. Opening the room does not make you presenter or tie the room to you — anyone can present and step down anytime."
            : "Sign in with Discord to open a live session and start the question queue."
        }
        action={
          signedIn ? (
            <Button
              type="button"
              loading={pending}
              onClick={() => void run({ type: "room.open" })}
            >
              Open Brunch Room
            </Button>
          ) : (
            <Link
              to={withSearch(routes.login, { redirectTo: routes.brunchRoom })}
              className="inline-flex items-center justify-center rounded-xs border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:border-accent-hover hover:bg-accent-hover"
            >
              Sign in with Discord
            </Link>
          )
        }
      />
    </div>
  );
}
