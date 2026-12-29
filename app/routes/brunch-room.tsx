import { redirect, useActionData, useLoaderData } from "react-router";
import type { Route } from "./+types/brunch-room";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { roomQuestionSchema } from "~/lib/validation";
import { repos } from "~/services/deps";
import {
  addRoomHint,
  askRoomQuestion,
  getRoomSnapshot,
  setRoomQuestionStatus,
  setRoomStatus,
} from "~/services/room.service";
import { ActiveQuestionCard } from "~/features/brunch-room/ActiveQuestionCard";
import { AskRoomCard } from "~/features/brunch-room/AskRoomCard";
import { HostControlsCard } from "~/features/brunch-room/HostControlsCard";
import { ParticipantsCard } from "~/features/brunch-room/ParticipantsCard";
import { RecentlyAnsweredCard } from "~/features/brunch-room/RecentlyAnsweredCard";
import { RoomClosedState } from "~/features/brunch-room/RoomClosedState";
import { RoomFeedback } from "~/features/brunch-room/RoomFeedback";
import { RoomHeader } from "~/features/brunch-room/RoomHeader";
import { RoomQueueCard } from "~/features/brunch-room/RoomQueueCard";
import { useRoomPolling } from "~/features/brunch-room/useRoomPolling";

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

type ActionData = { error: string | null; notice?: string };

export async function action({
  request,
  context,
}: Route.ActionArgs): Promise<ActionData | Response> {
  const session = await getSession(context, request);
  if (!session) return redirect("/login?redirectTo=/brunch-room");

  const r = repos(context);
  const deps = { rooms: r.rooms };
  const actor = session.user;
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  if (intent === "ask") {
    const body = String(form.get("body") ?? "");
    const parsed = roomQuestionSchema.safeParse({ body });
    if (!parsed.success) {
      return {
        error: parsed.error.issues[0]?.message ?? "Invalid question.",
        notice: undefined,
      };
    }
    const result = await askRoomQuestion(deps, actor, body);
    if (!result.ok) return { error: result.error.message, notice: undefined };
    return {
      error: null,
      notice:
        result.value.status === "active"
          ? "Your question is now on the table."
          : "Added to the queue.",
    };
  }

  if (intent === "hint") {
    const result = await addRoomHint(
      deps,
      actor,
      String(form.get("roomQuestionId") ?? ""),
      String(form.get("body") ?? ""),
    );
    if (!result.ok) return { error: result.error.message, notice: undefined };
    return { error: null, notice: "Hint added." };
  }

  if (intent === "question-status") {
    const result = await setRoomQuestionStatus(
      deps,
      actor,
      String(form.get("roomQuestionId") ?? ""),
      String(form.get("status") ?? ""),
    );
    if (!result.ok) return { error: result.error.message, notice: undefined };
    return { error: null, notice: "Question updated." };
  }

  if (intent === "room-status") {
    const result = await setRoomStatus(
      deps,
      actor,
      String(form.get("status") ?? ""),
    );
    if (!result.ok) return { error: result.error.message, notice: undefined };
    return { error: null, notice: "Room status updated." };
  }

  return { error: "Unknown action.", notice: undefined };
}

export default function BrunchRoom() {
  const { snapshot, signedIn, onlineUserIds } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const connection = useRoomPolling();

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
            onlineUserIds={onlineUserIds}
            hostId={room.hostId}
          />
          {isHost && <HostControlsCard roomStatus={room.status} />}
        </aside>
      </div>
    </div>
  );
}
