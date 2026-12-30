import {
  BRUNCH_ROOM_WS_PATH,
  parseServerEvent,
  type CommandInput,
  type CommandOutcome,
  type ParticipantItem,
  type RoomHubSnapshot,
  type RoomSessionSnapshot,
} from "~/lib/brunch-room/protocol";

export type RoomConnectionState = "live" | "reconnecting" | "paused";

export type RoomStoreState = {
  room: RoomSessionSnapshot | null;
  participants: ParticipantItem[];
  connection: RoomConnectionState;
};

type PendingRequest = {
  resolve: (outcome: CommandOutcome) => void;
  timer: ReturnType<typeof setTimeout>;
};

export type RoomStoreOptions = {
  initial: RoomHubSnapshot;
  url?: string;
  createSocket?: (url: string) => WebSocket;
  commandTimeoutMs?: number;
  pingIntervalMs?: number;
  reconnectBaseMs?: number;
  reconnectMaxMs?: number;
};

const SOCKET_OPEN = 1;
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_PING_INTERVAL_MS = 25_000;
const DEFAULT_RECONNECT_BASE_MS = 500;
const DEFAULT_RECONNECT_MAX_MS = 5_000;

/**
 * Client-side OOP store for the live Brunch Room.
 *
 * Owns the WebSocket lifecycle, reconnect backoff, keepalive pings and
 * requestId <-> command.result correlation. Every room update arrives as a
 * complete room.state snapshot over WS — no HTTP loader revalidation, no polling.
 */
export class RoomStore {
  private state: RoomStoreState;
  private readonly listeners = new Set<() => void>();
  private readonly pending = new Map<string, PendingRequest>();

  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private retryCount = 0;
  private started = false;

  private readonly createSocket: (url: string) => WebSocket;
  private readonly commandTimeoutMs: number;
  private readonly pingIntervalMs: number;
  private readonly reconnectBaseMs: number;
  private readonly reconnectMaxMs: number;

  constructor(private readonly options: RoomStoreOptions) {
    this.state = {
      room: options.initial.room,
      participants: options.initial.participants,
      connection: "reconnecting",
    };
    this.createSocket = options.createSocket ?? ((url) => new WebSocket(url));
    this.commandTimeoutMs = options.commandTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.pingIntervalMs = options.pingIntervalMs ?? DEFAULT_PING_INTERVAL_MS;
    this.reconnectBaseMs = options.reconnectBaseMs ?? DEFAULT_RECONNECT_BASE_MS;
    this.reconnectMaxMs = options.reconnectMaxMs ?? DEFAULT_RECONNECT_MAX_MS;
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.connect();
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.teardownSocket();
    this.failAllPending("Connection to the room was closed.");
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): RoomStoreState => this.state;

  send = (input: CommandInput): Promise<CommandOutcome> => {
    const socket = this.socket;
    if (!socket || socket.readyState !== SOCKET_OPEN) {
      return Promise.resolve({
        ok: false,
        error: "Not connected to the room yet. Please try again in a moment.",
      });
    }

    const requestId = crypto.randomUUID();
    const command = { ...input, requestId };

    return new Promise<CommandOutcome>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        resolve({
          ok: false,
          error: "The room did not respond in time. Please try again.",
        });
      }, this.commandTimeoutMs);

      this.pending.set(requestId, { resolve, timer });
      try {
        socket.send(JSON.stringify(command));
      } catch {
        clearTimeout(timer);
        this.pending.delete(requestId);
        resolve({
          ok: false,
          error: "Could not send to the room. Please try again.",
        });
      }
    });
  };

  private resolveUrl(): string {
    if (this.options.url) return this.options.url;
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    return `${protocol}://${window.location.host}${BRUNCH_ROOM_WS_PATH}`;
  }

  private connect(): void {
    if (!this.started) return;
    this.teardownSocket();

    const socket = this.createSocket(this.resolveUrl());
    this.socket = socket;

    socket.addEventListener("open", this.handleOpen);
    socket.addEventListener("message", this.handleMessage);
    socket.addEventListener("close", this.handleDrop);
    socket.addEventListener("error", this.handleDrop);
  }

  private teardownSocket(): void {
    this.stopPing();
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;

    socket.removeEventListener("open", this.handleOpen);
    socket.removeEventListener("message", this.handleMessage);
    socket.removeEventListener("close", this.handleDrop);
    socket.removeEventListener("error", this.handleDrop);
    try {
      socket.close(1000, "Client closed");
    } catch {
      // Already closed.
    }
  }

  private handleOpen = (event: Event): void => {
    const socket = event.currentTarget as WebSocket;
    if (!this.started || this.socket !== socket) return;
    this.retryCount = 0;
    this.setConnection("live");
    this.startPing(socket);
  };

  private handleMessage = (event: MessageEvent): void => {
    if (!this.started) return;
    if (event.data === "pong") return;

    const message = parseServerEvent(event.data);
    if (!message) return;

    if (message.type === "room.state") {
      this.state = {
        ...this.state,
        room: message.room,
        participants: message.participants,
      };
      this.emit();
      return;
    }

    const pending = this.pending.get(message.requestId);
    if (!pending) return;
    clearTimeout(pending.timer);
    this.pending.delete(message.requestId);
    if (message.ok) {
      pending.resolve(message.notice ? { ok: true, notice: message.notice } : { ok: true });
    } else {
      pending.resolve({ ok: false, error: message.error ?? "Something went wrong." });
    }
  };

  private handleDrop = (event: Event): void => {
    const socket = event.currentTarget as WebSocket;
    if (!this.started || this.socket !== socket) return;

    this.teardownSocket();
    this.failAllPending("Connection to the room was lost. Please try again.");
    this.setConnection("reconnecting");
    this.scheduleReconnect();
  };

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null || !this.started) return;
    const delay = Math.min(
      this.reconnectBaseMs * 2 ** this.retryCount,
      this.reconnectMaxMs,
    );
    this.retryCount += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private startPing(socket: WebSocket): void {
    this.stopPing();
    if (this.pingIntervalMs <= 0) return;
    this.pingTimer = setInterval(() => {
      if (this.socket === socket && socket.readyState === SOCKET_OPEN) {
        try {
          socket.send("ping");
        } catch {
          // Next close event handles reconnection.
        }
      }
    }, this.pingIntervalMs);
  }

  private stopPing(): void {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private failAllPending(error: string): void {
    const entries = Array.from(this.pending.values());
    this.pending.clear();
    for (const entry of entries) {
      clearTimeout(entry.timer);
      entry.resolve({ ok: false, error });
    }
  }

  private setConnection(connection: RoomConnectionState): void {
    if (this.state.connection === connection) return;
    this.state = { ...this.state, connection };
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
