import { ActiveQuestionCard } from "~/features/brunch-room/ActiveQuestionCard";
import { AskRoomCard } from "~/features/brunch-room/AskRoomCard";
import { ParticipantsCard } from "~/features/brunch-room/ParticipantsCard";
import { PresenterControlsCard } from "~/features/brunch-room/PresenterControlsCard";
import { RecentlyAnsweredCard } from "~/features/brunch-room/RecentlyAnsweredCard";
import { RoomClosedState } from "~/features/brunch-room/RoomClosedState";
import { RoomHeader } from "~/features/brunch-room/RoomHeader";
import { RoomQueueCard } from "~/features/brunch-room/RoomQueueCard";
import { useBrunchRoom } from "~/features/brunch-room/useBrunchRoom";
import { getSession } from "~/lib/auth.helper";
import { BRUNCH_ROOM_TITLE } from "~/lib/brunch-room/protocol";
import type { Route } from "./+types/brunch-room";

export const meta = () => [{ title: "Brunch Room — Banki Brunch" }];

/**
 * SSR first paint only. Once mounted, every update is pushed by the Durable
 * Object over WebSocket — this loader is never revalidated for room changes.
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  const initial = await context.roomHub.getSnapshot();

  return {
    userId: session?.user.id ?? null,
    initialRoom: initial.room,
    initialParticipants: initial.participants,
  };
}

export default function BrunchRoom({ loaderData }: Route.ComponentProps) {
  const { userId, initialRoom, initialParticipants } = loaderData;
  const { room, participants, connection, send } = useBrunchRoom({
    room: initialRoom,
    participants: initialParticipants,
  });

  const signedIn = userId !== null;
  const isPresenter = userId !== null && room?.presenter?.userId === userId;

  return (
    <div>
      <RoomHeader
        title={room?.title ?? BRUNCH_ROOM_TITLE}
        status={room ? "open" : "closed"}
        connection={connection}
      />

      {!room ? (
        <RoomClosedState signedIn={signedIn} send={send} />
      ) : (
        <div className="grid gap-10 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <ActiveQuestionCard
              activeQuestion={room.activeQuestion}
              hints={
                room.activeQuestion
                  ? (room.hintsByQuestion[room.activeQuestion.id] ?? [])
                  : []
              }
              isPresenter={isPresenter}
              send={send}
            />
            <RoomQueueCard
              queue={room.queue}
              hintsByQuestion={room.hintsByQuestion}
              isPresenter={isPresenter}
              send={send}
            />
            <RecentlyAnsweredCard answered={room.answered} />
          </div>

          <aside className="space-y-7">
            <AskRoomCard signedIn={signedIn} send={send} />
            <ParticipantsCard
              participants={participants}
              presenterId={room.presenter?.userId ?? null}
            />
            <PresenterControlsCard
              signedIn={signedIn}
              presenter={room.presenter}
              isPresenter={isPresenter}
              send={send}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
