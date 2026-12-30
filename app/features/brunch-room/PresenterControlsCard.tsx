import { Button } from "~/components/ui/Button";
import type {
  ParticipantItem,
  RoomCommandSender,
} from "~/lib/brunch-room/protocol";
import { InlineFeedback } from "./RoomFeedback";
import { useRoomCommand } from "./useRoomCommand";

type PresenterControlsCardProps = {
  signedIn: boolean;
  presenter: ParticipantItem | null;
  isPresenter: boolean;
  send: RoomCommandSender;
};

export function PresenterControlsCard({
  signedIn,
  presenter,
  isPresenter,
  send,
}: PresenterControlsCardProps) {
  const { run, pending, error, notice } = useRoomCommand(send);

  return (
    <section aria-labelledby="presenter-controls" className="border-t border-line pt-5">
      <h2 id="presenter-controls" className="font-display text-lg font-semibold">
        Presenter
      </h2>
      <p className="mt-2 text-sm text-muted">
        {presenter ? `Led by ${presenter.name}` : "No presenter leading right now."}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">
        The presenter brings queued questions to the table, gives hints and can close the room.
      </p>

      {signedIn && (
        <div className="mt-3 space-y-2">
          {isPresenter ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                loading={pending}
                onClick={() => void run({ type: "presenter.release" })}
              >
                Step down
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                disabled={pending}
                onClick={() => void run({ type: "room.close" })}
              >
                Close room
              </Button>
            </>
          ) : !presenter ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                loading={pending}
                onClick={() => void run({ type: "presenter.claim" })}
              >
                Take presenter
              </Button>
              <p className="text-xs leading-relaxed text-muted">
                Anyone can take presenter while the seat is open and step down anytime.
              </p>
            </>
          ) : null}
        </div>
      )}

      <InlineFeedback error={error} notice={notice} />
    </section>
  );
}
