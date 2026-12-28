import { useEffect, useState } from "react";
import { useRevalidator } from "react-router";

export type ConnectionState = "live" | "reconnecting" | "paused";

export function useRoomPolling(): ConnectionState {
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

  return connection;
}
