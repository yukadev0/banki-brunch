import { redirect, useActionData, useLoaderData } from "react-router";
import { addRoomHintAction } from "~/features/brunch-room/actions/add-room-hint.action";
import { askRoomQuestionAction } from "~/features/brunch-room/actions/ask-room-question.action";
import { setRoomQuestionStatusAction } from "~/features/brunch-room/actions/set-room-question-status.action";
import { setRoomStatusAction } from "~/features/brunch-room/actions/set-room-status.action";
import type { RoomActionData } from "~/features/brunch-room/actions/types";
import { ActiveQuestionCard } from "~/features/brunch-room/ActiveQuestionCard";
import { AskRoomCard } from "~/features/brunch-room/AskRoomCard";
import { HostControlsCard } from "~/features/brunch-room/HostControlsCard";
import { ParticipantsCard } from "~/features/brunch-room/ParticipantsCard";
import { RecentlyAnsweredCard } from "~/features/brunch-room/RecentlyAnsweredCard";
import { RoomClosedState } from "~/features/brunch-room/RoomClosedState";
import { RoomFeedback } from "~/features/brunch-room/RoomFeedback";
import { RoomHeader } from "~/features/brunch-room/RoomHeader";
import { RoomQueueCard } from "~/features/brunch-room/RoomQueueCard";
import { useRoomRealtime } from "~/features/brunch-room/useRoomRealtime";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { repos } from "~/services/deps";
import { getRoomSnapshot } from "~/services/room.service";
import type { Route } from "./+types/brunch-room";

export const meta = () => [{ title: "Brunch Room — Banki Brunch" }];

export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  const r = repos(context);
  const result = await getRoomSnapshot(
    { rooms: r.rooms },
    session?.user ?? null,
  );
  if (!result.ok) throw errorResponse(result.error);

  const now = Date.now();
  return {
    snapshot: result.value,
    signedIn: Boolean(session),
    onlineUserIds: (result.value?.participants ?? [])
      .filter((p) => now - new Date(p.lastSeenAt).getTime() < 2 * 60 * 1000)
      .map((p) => p.userId),
  };
}

type ActionData = RoomActionData;

export async function action({
  request,
  context,
}: Route.ActionArgs): Promise<ActionData | Response> {
  const session = await getSession(context, request);
  if (!session) return redirect("/login?redirectTo=/brunch-room");

  const formData = await request.formData();
  const raw = Object.fromEntries(formData);
  const intent = raw.intent;
  const input = { context, actor: session.user, raw };

  let result: RoomActionData;
  if (intent === "ask") result = await askRoomQuestionAction(input);
  else if (intent === "hint") result = await addRoomHintAction(input);
  else if (intent === "question-status") result = await setRoomQuestionStatusAction(input);
  else if (intent === "room-status") result = await setRoomStatusAction(input);
  else return { error: "Unknown action.", notice: undefined };

  // D1 is authoritative; after it commits we only push an invalidation signal.
  if (!result.error) {
    context.cloudflare.ctx.waitUntil(context.roomHub.publishRoomChanged());
  }
  return result;
}

export default function BrunchRoom() {
  const { snapshot, signedIn, onlineUserIds } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const { connection, onlineUserIds: liveOnlineUserIds } = useRoomRealtime(signedIn);

  if (!snapshot) return <RoomClosedState />;

  const {
    room,
    activeQuestion,
    queue,
    answered,
    hintsByQuestion,
    participants,
    isHost,
  } = snapshot;

  return (
    <div>
      <RoomHeader title={room.title} status={room.status} connection={connection} />
      <RoomFeedback error={actionData?.error} notice={actionData?.notice} />

      <div className="grid gap-10 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <ActiveQuestionCard
            activeQuestion={activeQuestion}
            hints={activeQuestion ? (hintsByQuestion[activeQuestion.id] ?? []) : []}
            isHost={isHost}
            signedIn={signedIn}
            roomStatus={room.status}
          />
          <RoomQueueCard
            queue={queue}
            hintsByQuestion={hintsByQuestion}
            isHost={isHost}
          />
          <RecentlyAnsweredCard answered={answered} />
        </div>

        <aside className="space-y-7">
          <AskRoomCard signedIn={signedIn} roomStatus={room.status} />
          <ParticipantsCard
            participants={participants}
            onlineUserIds={liveOnlineUserIds ?? onlineUserIds}
            hostId={room.hostId}
          />
          {isHost && <HostControlsCard roomStatus={room.status} />}
        </aside>
      </div>
    </div>
  );
}
