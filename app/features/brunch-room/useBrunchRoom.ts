import { useEffect, useState, useSyncExternalStore } from "react";
import type { RoomHubSnapshot } from "~/lib/brunch-room/protocol";
import { RoomStore } from "./RoomStore";

/**
 * Thin React binding around RoomStore. Receives initial SSR data once and then
 * relies exclusively on WebSocket pushes (never useRevalidator).
 */
export function useBrunchRoom(initial: RoomHubSnapshot) {
  const [store] = useState(() => new RoomStore({ initial }));

  useEffect(() => {
    store.start();
    return () => store.stop();
  }, [store]);

  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );

  return {
    room: state.room,
    participants: state.participants,
    connection: state.connection,
    send: store.send,
  };
}
