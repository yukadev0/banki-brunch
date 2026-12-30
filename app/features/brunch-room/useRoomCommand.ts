import { useCallback, useEffect, useRef, useState } from "react";
import type { CommandInput, CommandOutcome } from "~/lib/brunch-room/protocol";

/**
 * Tracks pending / error / notice state for a single form's WS command.
 */
export function useRoomCommand(
  send: (input: CommandInput) => Promise<CommandOutcome>,
) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (input: CommandInput): Promise<CommandOutcome> => {
      setPending(true);
      setError(null);
      setNotice(null);
      const outcome = await send(input);
      if (mounted.current) {
        setPending(false);
        if (outcome.ok) {
          setNotice(outcome.notice ?? null);
        } else {
          setError(outcome.error);
        }
      }
      return outcome;
    },
    [send],
  );

  return { run, pending, error, notice };
}
