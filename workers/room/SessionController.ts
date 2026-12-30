import type {
  ClientCommand,
  CommandOutcome,
  RoomHubSnapshot,
  ServerEvent,
} from "~/lib/brunch-room/protocol";
import type { CommandHandler, HandlerContext } from "./commands/types";
import { RoomSession } from "./domain/RoomSession";
import type { RoomBroadcaster } from "./RoomBroadcaster";
import type { SessionStore } from "./SessionStore";
import type { SocketRegistry } from "./SocketRegistry";

type BroadcasterLike = Pick<RoomBroadcaster, "send" | "broadcast">;
type SocketsLike = Pick<SocketRegistry, "participants" | "identityOf" | "hasUser">;

export type SessionControllerDeps = {
  store: SessionStore;
  broadcaster: BroadcasterLike;
  sockets: SocketsLike;
  now?: () => number;
};

/**
 * Orchestrates one live RoomSession: applies commands, persists the private
 * pocket note, keeps the presenter grace alarm in sync and pushes state to sockets.
 *
 * Serializes every state-changing operation through a promise queue so two
 * commands can never interleave a mutation, persistence write and broadcast.
 */
export class SessionController {
  private session: RoomSession | null = null;
  private queue: Promise<void> = Promise.resolve();
  private readonly now: () => number;

  constructor(private readonly deps: SessionControllerDeps) {
    this.now = deps.now ?? (() => Date.now());
  }

  /** Rehydrates RAM state from the DO's local storage after hibernation or restart. */
  async restore(): Promise<void> {
    const persisted = await this.deps.store.load();
    this.session = persisted ? RoomSession.fromPersisted(persisted) : null;

    const presenterId = this.session?.presenterUserId;
    if (presenterId && this.deps.sockets.hasUser(presenterId)) {
      if (this.session?.markPresenterOnline(presenterId)) {
        await this.persist();
      }
    }
    await this.syncAlarm();
  }

  getSnapshot(): RoomHubSnapshot {
    return {
      room: this.session ? this.session.toSnapshot() : null,
      participants: this.deps.sockets.participants(),
    };
  }

  sendStateTo(socket: WebSocket): void {
    this.deps.broadcaster.send(socket, { type: "room.state", ...this.getSnapshot() });
  }

  onSocketConnected(): Promise<void> {
    return this.runExclusive(async () => {
      const presenterId = this.session?.presenterUserId;
      if (presenterId && this.deps.sockets.hasUser(presenterId)) {
        if (this.session?.markPresenterOnline(presenterId)) {
          await this.persist();
        }
      }
      await this.syncAlarm();
      this.broadcastState();
    });
  }

  onSocketDisconnected(): Promise<void> {
    return this.runExclusive(async () => {
      const presenterId = this.session?.presenterUserId;
      if (presenterId && !this.deps.sockets.hasUser(presenterId)) {
        if (this.session?.markPresenterOffline(this.now())) {
          await this.persist();
        }
      }
      await this.syncAlarm();
      this.broadcastState();
    });
  }

  onAlarm(): Promise<void> {
    return this.runExclusive(async () => {
      let changed = false;
      if (this.session) {
        changed = this.session.expirePresenterIfOffline(this.now(), (userId) =>
          this.deps.sockets.hasUser(userId),
        );
        if (changed) await this.persist();
      }
      await this.syncAlarm();
      if (changed) this.broadcastState();
    });
  }

  handleCommand(
    socket: WebSocket,
    command: ClientCommand,
    handler: CommandHandler | undefined,
  ): Promise<void> {
    return this.runExclusive(async () => {
      const sender = this.deps.sockets.identityOf(socket);
      if (!sender) {
        this.sendResult(socket, command.requestId, { ok: false, error: "Sign in to continue." });
        return;
      }
      if (!handler) {
        this.sendResult(socket, command.requestId, { ok: false, error: "Unknown command." });
        return;
      }

      const context: HandlerContext = {
        now: this.now(),
        sender,
        getSession: () => this.session,
        openSession: () => {
          this.session = RoomSession.create();
          return this.session;
        },
        closeSession: () => {
          this.session = null;
        },
      };

      let result;
      try {
        result = handler.handle(context, command);
      } catch {
        result = {
          changed: false,
          outcome: { ok: false as const, error: "Something went wrong. Please try again." },
        };
      }

      if (result.changed) {
        await this.persist();
        await this.syncAlarm();
        this.broadcastState();
      }
      this.sendResult(socket, command.requestId, result.outcome);
    });
  }

  private async persist(): Promise<void> {
    if (this.session) {
      await this.deps.store.save(this.session.toPersisted());
    } else {
      await this.deps.store.clear();
    }
  }

  private async syncAlarm(): Promise<void> {
    const desired = this.session?.nextAlarmAt() ?? null;
    const current = await this.deps.store.getAlarm();
    if (desired === null) {
      if (current !== null) await this.deps.store.deleteAlarm();
    } else if (current !== desired) {
      await this.deps.store.setAlarm(desired);
    }
  }

  private broadcastState(): void {
    this.deps.broadcaster.broadcast({ type: "room.state", ...this.getSnapshot() });
  }

  private sendResult(socket: WebSocket, requestId: string, outcome: CommandOutcome): void {
    const event: ServerEvent = outcome.ok
      ? {
          type: "command.result",
          requestId,
          ok: true,
          ...(outcome.notice ? { notice: outcome.notice } : {}),
        }
      : { type: "command.result", requestId, ok: false, error: outcome.error };
    this.deps.broadcaster.send(socket, event);
  }

  private runExclusive<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }
}
