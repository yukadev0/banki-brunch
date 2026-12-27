import { useEffect, useState } from "react";
import { Form, Link, redirect, useActionData, useLoaderData, useRevalidator } from "react-router";
import { CheckCircle2, Clock, Lightbulb, Radio, Users } from "lucide-react";
import type { Route } from "./+types/brunch-room";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { EmptyState } from "~/components/ui/EmptyState";
import { Textarea } from "~/components/ui/Input";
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

export const meta = () => [{ title: "Brunch Room — Banki Brunch" }];

export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  const r = repos(context);
  const result = await getRoomSnapshot({ rooms: r.rooms }, session?.user ?? null);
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

export async function action({ request, context }: Route.ActionArgs): Promise<ActionData | Response> {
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
      return { error: parsed.error.issues[0]?.message ?? "Invalid question.", notice: undefined };
    }
    const result = await askRoomQuestion(deps, actor, body);
    if (!result.ok) return { error: result.error.message, notice: undefined };
    return {
      error: null,
      notice: result.value.status === "active" ? "Your question is now on the table." : "Added to the queue.",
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
    const result = await setRoomStatus(deps, actor, String(form.get("status") ?? ""));
    if (!result.ok) return { error: result.error.message, notice: undefined };
    return { error: null, notice: "Room status updated." };
  }

  return { error: "Unknown action.", notice: undefined };
}

type ConnectionState = "live" | "reconnecting" | "paused";

export default function BrunchRoom() {
  const { snapshot, signedIn, onlineUserIds } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const revalidator = useRevalidator();
  const [connection, setConnection] = useState<ConnectionState>("live");

  useEffect(() => {
    const revalidate = revalidator.revalidate;
    const poll = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        await revalidate();
        setConnection("live");
      } catch {
        setConnection("reconnecting");
      }
    };
    const interval = window.setInterval(poll, 2000);
    const onVisibility = () => {
      setConnection(document.visibilityState === "visible" ? "live" : "paused");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [revalidator.revalidate]);

  if (!snapshot) {
    return (
      <EmptyState
        title="The Brunch Room is not open yet"
        description="Sign in with Discord to host the first live session and start the question queue."
        action={
          <Link
            to="/login?redirectTo=/brunch-room"
            className="inline-flex items-center rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-hover)]"
          >
            Sign in with Discord
          </Link>
        }
      />
    );
  }

  const { room, activeQuestion, queue, answered, hintsByQuestion, participants, isHost } = snapshot;
  const onlineCount = onlineUserIds.length;

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
            Live session
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold">{room.title}</h1>
          <p className="mt-1.5 text-sm text-[var(--color-muted)]">
            Work through questions together, offer hints and keep the queue moving.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={room.status === "open" ? "success" : "default"}>
            {room.status === "open" ? "Room open" : "Room closed"}
          </Badge>
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-muted)]"
          >
            <Radio
              size={13}
              aria-hidden="true"
              className={
                connection === "live"
                  ? "text-[var(--color-success)]"
                  : connection === "reconnecting"
                    ? "text-[var(--color-danger)]"
                    : ""
              }
            />
            {connection === "live"
              ? "Live · 2s"
              : connection === "reconnecting"
                ? "Reconnecting"
                : "Paused"}
          </span>
        </div>
      </div>

      {actionData?.error && (
        <p role="alert" className="mb-5 rounded-xl border border-[var(--color-danger)] bg-[var(--color-danger)]/10 px-4 py-3 text-sm text-[var(--color-danger)]">
          {actionData.error}
        </p>
      )}
      {actionData?.notice && (
        <p role="status" className="mb-5 text-sm text-[var(--color-success)]">
          {actionData.notice}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section aria-labelledby="on-the-table" className="card-surface p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="on-the-table" className="font-display text-xl font-semibold">
                On the table
              </h2>
              {isHost && activeQuestion && (
                <Form method="post">
                  <input type="hidden" name="intent" value="question-status" />
                  <input type="hidden" name="roomQuestionId" value={activeQuestion.id} />
                  <input type="hidden" name="status" value="answered" />
                  <Button type="submit" size="sm" variant="secondary">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Mark answered
                  </Button>
                </Form>
              )}
            </div>

            {activeQuestion ? (
              <>
                <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--color-fg)]">
                  {activeQuestion.body}
                </p>
                <p className="mt-3 text-xs text-[var(--color-muted)]">
                  Asked by {activeQuestion.authorName}
                </p>

                <div className="mt-5 border-t border-[var(--color-line)] pt-4">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Lightbulb size={15} aria-hidden="true" className="text-[var(--color-accent)]" />
                    Hints ({hintsByQuestion[activeQuestion.id]?.length ?? 0})
                  </h3>
                  {(hintsByQuestion[activeQuestion.id] ?? []).length > 0 ? (
                    <ul className="mt-3 space-y-2">
                      {hintsByQuestion[activeQuestion.id].map((hint) => (
                        <li
                          key={hint.id}
                          className="rounded-xl border border-[var(--color-line)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                        >
                          <p className="whitespace-pre-wrap">{hint.body}</p>
                          <p className="mt-1 text-xs text-[var(--color-muted)]">— {hint.authorName}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-[var(--color-muted)]">
                      No hints yet. Share a nudge without giving away the answer.
                    </p>
                  )}

                  {signedIn && room.status === "open" && (
                    <Form method="post" className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input type="hidden" name="intent" value="hint" />
                      <input type="hidden" name="roomQuestionId" value={activeQuestion.id} />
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
                  )}
                </div>
              </>
            ) : (
              <p className="mt-4 text-sm text-[var(--color-muted)]">
                Nothing on the table right now. Ask the first question to get started.
              </p>
            )}
          </section>

          <section aria-labelledby="queue-heading" className="card-surface p-6">
            <h2 id="queue-heading" className="flex items-center gap-2 font-display text-xl font-semibold">
              <Clock size={18} aria-hidden="true" className="text-[var(--color-accent)]" />
              Queue ({queue.length})
            </h2>
            {queue.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--color-muted)]">The queue is clear.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {queue.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-bg)] p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-wrap text-sm">{item.body}</p>
                      <p className="mt-1 text-xs text-[var(--color-muted)]">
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

          {answered.length > 0 && (
            <section aria-labelledby="answered-heading" className="card-surface p-6">
              <h2 id="answered-heading" className="font-display text-lg font-semibold">
                Recently answered ({answered.length})
              </h2>
              <ul className="mt-3 space-y-2">
                {answered.slice(0, 5).map((item) => (
                  <li key={item.id} className="text-sm text-[var(--color-muted)]">
                    <CheckCircle2
                      size={14}
                      aria-hidden="true"
                      className="mr-1.5 inline text-[var(--color-success)]"
                    />
                    <span className="text-[var(--color-fg)]">{item.body}</span> — {item.authorName}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section aria-labelledby="ask-room" className="card-surface p-6">
            <h2 id="ask-room" className="font-display text-lg font-semibold">
              Ask the room
            </h2>
            {signedIn ? (
              room.status === "open" ? (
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
                <p className="mt-3 text-sm text-[var(--color-muted)]">
                  The room is closed. Questions will reopen when the host starts a new session.
                </p>
              )
            ) : (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-[var(--color-muted)]">
                  Sign in with Discord to ask questions and leave hints.
                </p>
                <Link
                  to="/login?redirectTo=/brunch-room"
                  className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-hover)]"
                >
                  Sign in with Discord
                </Link>
              </div>
            )}
          </section>

          <section aria-labelledby="participants" className="card-surface p-6">
            <h2 id="participants" className="flex items-center gap-2 font-display text-lg font-semibold">
              <Users size={17} aria-hidden="true" className="text-[var(--color-accent)]" />
              In the room ({participants.length})
            </h2>
            <p className="mt-1 text-xs text-[var(--color-muted)]">{onlineCount} active in the last 2 minutes</p>
            {participants.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--color-muted)]">No one has joined yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {participants.map((p) => {
                  const online = onlineUserIds.includes(p.userId);
                  return (
                    <li key={p.userId} className="flex items-center gap-2.5 text-sm">
                      <span
                        aria-hidden="true"
                        className={
                          online
                            ? "h-2 w-2 rounded-full bg-[var(--color-success)]"
                            : "h-2 w-2 rounded-full bg-[var(--color-line)]"
                        }
                      />
                      {p.image && (
                        <img src={p.image} alt="" className="h-6 w-6 rounded-full object-cover" referrerPolicy="no-referrer" />
                      )}
                      <span className="truncate font-medium">{p.name}</span>
                      {p.userId === room.hostId && (
                        <Badge tone="accent" className="ml-auto">
                          Host
                        </Badge>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {isHost && (
            <section className="card-surface p-6">
              <h2 className="font-display text-lg font-semibold">Host controls</h2>
              <Form method="post" className="mt-3">
                <input type="hidden" name="intent" value="room-status" />
                <input type="hidden" name="status" value={room.status === "open" ? "closed" : "open"} />
                <Button type="submit" variant="secondary" size="sm" className="w-full">
                  {room.status === "open" ? "Close room" : "Reopen room"}
                </Button>
              </Form>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
