import { parseRoomServerMessage } from "~/lib/room-events";

export type RoomConnectionState = "live" | "reconnecting" | "paused";

export type RoomSocketOptions = {
  url: string;
  onRoomChanged: () => void;
  onPresenceChanged: (onlineUserIds: string[]) => void;
  onStatusChange: (status: RoomConnectionState) => void;
  onFallbackTick: () => void;
  createSocket?: (url: string) => WebSocket;
  isVisible?: () => boolean;
  subscribeVisible?: (listener: () => void) => () => void;
};

const RECONNECT_BASE_MS = 500;
const RECONNECT_MAX_MS = 5_000;
const FALLBACK_TICK_MS = 5_000;
const DEBOUNCE_MS = 120;

/**
 * Framework-agnostic WebSocket lifecycle manager for the Brunch Room.
 *
 * Owns every timer and socket listener it creates. Clients never send domain
 * commands over the socket; they only receive invalidation and presence pushes.
 */
export class RoomSocket {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private fallbackTimer: ReturnType<typeof setInterval> | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private unsubscribeVisible: (() => void) | null = null;
  private retryCount = 0;
  private stopped = true;

  private readonly createSocket: (url: string) => WebSocket;
  private readonly isVisible: () => boolean;
  private readonly subscribeVisible: (listener: () => void) => () => void;

  constructor(private readonly options: RoomSocketOptions) {
    this.createSocket = options.createSocket ?? ((url) => new WebSocket(url));
    this.isVisible = options.isVisible ?? (() => true);
    this.subscribeVisible = options.subscribeVisible ?? (() => () => {});
  }

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    this.unsubscribeVisible = this.subscribeVisible(this.handleVisible);
    this.connect();
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.clearTimers();
    this.unsubscribeVisible?.();
    this.unsubscribeVisible = null;
    this.teardownSocket();
  }

  private connect(): void {
    if (this.stopped) return;
    const socket = this.createSocket(this.options.url);
    this.socket = socket;

    socket.addEventListener("open", this.handleOpen);
    socket.addEventListener("message", this.handleMessage);
    socket.addEventListener("close", this.handleDrop);
    socket.addEventListener("error", this.handleDrop);
  }

  private teardownSocket(): void {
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
      // Socket is already closed.
    }
  }

  private handleOpen = (): void => {
    if (this.stopped || !this.socket) return;
    this.retryCount = 0;
    this.stopFallback();
    this.options.onStatusChange("live");
    // Catch up on any room change that happened before the socket opened.
    this.scheduleRoomChanged();
  };

  private handleMessage = (event: MessageEvent): void => {
    const message = parseRoomServerMessage(event.data);
    if (!message) return;
    if (message.type === "room.changed") {
      this.scheduleRoomChanged();
    } else {
      this.options.onPresenceChanged(message.onlineUserIds);
    }
  };

  private handleDrop = (): void => {
    if (this.stopped || !this.socket) return;
    this.teardownSocket();
    this.options.onStatusChange("reconnecting");
    this.startFallback();
    this.scheduleReconnect();
  };

  private handleVisible = (): void => {
    if (this.stopped || !this.isVisible()) return;
    if (!this.socket) {
      if (this.reconnectTimer !== null) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.connect();
      return;
    }
    this.scheduleRoomChanged();
  };

  private scheduleRoomChanged(): void {
    if (this.debounceTimer !== null) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      if (!this.stopped) this.options.onRoomChanged();
    }, DEBOUNCE_MS);
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null) return;
    const delay = Math.min(RECONNECT_BASE_MS * 2 ** this.retryCount, RECONNECT_MAX_MS);
    this.retryCount += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private startFallback(): void {
    if (this.fallbackTimer !== null) return;
    this.fallbackTimer = setInterval(() => {
      if (!this.stopped && this.isVisible()) this.options.onFallbackTick();
    }, FALLBACK_TICK_MS);
  }

  private stopFallback(): void {
    if (this.fallbackTimer === null) return;
    clearInterval(this.fallbackTimer);
    this.fallbackTimer = null;
  }

  private clearTimers(): void {
    if (this.reconnectTimer !== null) clearTimeout(this.reconnectTimer);
    if (this.debounceTimer !== null) clearTimeout(this.debounceTimer);
    this.reconnectTimer = null;
    this.debounceTimer = null;
    this.stopFallback();
  }
}
