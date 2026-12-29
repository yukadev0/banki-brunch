import type { AppLoadContext } from "react-router";
import type { Actor } from "~/lib/permissions";

export type RoomActionData = { error: string | null; notice?: string };

export type RoomActionInput = {
  context: AppLoadContext;
  actor: Actor;
  raw: Record<string, FormDataEntryValue>;
};
