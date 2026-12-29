import { useEffect, useRef, useState } from "react";
import { useRevalidator } from "react-router";
import { BRUNCH_ROOM_WS_PATH } from "~/lib/room-events";
import { RoomSocket, type RoomConnectionState } from "./realtime/RoomSocket";

export type ConnectionState = RoomConnectionState;

export type RoomRealtime = {
  connection: ConnectionState;
  onlineUserIds: string[] | null;
};

/**
 * Thin React adapter around RoomSocket. All socket lifecycle, backoff and timer
 * logic lives in RoomSocket; guests fall back to light polling.
 */
export function useRoomRealtime(signedIn: boolean): RoomRealtime {
  const revalidator = useRevalidator();
  const revalidateRef = useRef(revalidator.revalidate);
  revalidateRef.current = revalidator.revalidate;

  const [connection, setConnection] = useState<ConnectionState>("live");
  const [onlineUserIds, setOnlineUserIds] = useState<string[] | null>(null);

  useEffect(() => {
    const revalidate = () => void revalidateRef.current();

    if (!signedIn) {
      setOnlineUserIds(null);
      const interval = window.setInterval(() => {
        if (document.visibilityState === "visible") revalidate();
      }, 5_000);
      const onVisibility = () =>
        setConnection(document.visibilityState === "visible" ? "live" : "paused");
      document.addEventListener("visibilitychange", onVisibility);
      return () => {
        window.clearInterval(interval);
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }

    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const socket = new RoomSocket({
      url: `${protocol}://${window.location.host}${BRUNCH_ROOM_WS_PATH}`,
      onRoomChanged: revalidate,
      onPresenceChanged: (ids) => setOnlineUserIds(ids),
      onStatusChange: setConnection,
      onFallbackTick: revalidate,
      isVisible: () => document.visibilityState === "visible",
      subscribeVisible: (listener) => {
        document.addEventListener("visibilitychange", listener);
        return () => document.removeEventListener("visibilitychange", listener);
      },
    });
    socket.start();
    return () => socket.stop();
  }, [signedIn]);

  return {
    connection,
    onlineUserIds: connection === "live" ? onlineUserIds : null,
  };
}
