import type { PersistedRoomSession } from "~/lib/brunch-room/protocol";

/**
 * Narrow persistence port for the live session's private "pocket note".
 * Never touches D1. clear() removes the note completely when the room closes.
 */
export interface SessionStore {
  load(): Promise<PersistedRoomSession | null>;
  save(session: PersistedRoomSession): Promise<void>;
  clear(): Promise<void>;
  getAlarm(): Promise<number | null>;
  setAlarm(at: number): Promise<void>;
  deleteAlarm(): Promise<void>;
}

const STORAGE_KEY = "brunch-room:session:v1";

type StorageLike = Pick<
  DurableObjectStorage,
  "get" | "put" | "delete" | "getAlarm" | "setAlarm" | "deleteAlarm"
>;

/** Stores one JSON value inside this Durable Object's own local storage. */
export class DoSessionStore implements SessionStore {
  constructor(private readonly storage: StorageLike) {}

  async load(): Promise<PersistedRoomSession | null> {
    return (await this.storage.get<PersistedRoomSession>(STORAGE_KEY)) ?? null;
  }

  async save(session: PersistedRoomSession): Promise<void> {
    await this.storage.put(STORAGE_KEY, session);
  }

  async clear(): Promise<void> {
    await this.storage.delete(STORAGE_KEY);
  }

  getAlarm(): Promise<number | null> {
    return this.storage.getAlarm();
  }

  async setAlarm(at: number): Promise<void> {
    await this.storage.setAlarm(at);
  }

  async deleteAlarm(): Promise<void> {
    await this.storage.deleteAlarm();
  }
}
