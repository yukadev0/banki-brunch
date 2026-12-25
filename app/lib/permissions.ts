import { AppError } from "./result";

export type Actor = {
  id: string;
  role?: string | null;
};

export function canModify(actor: Actor | null | undefined, ownerId: string): boolean {
  if (!actor) return false;
  return actor.id === ownerId || actor.role === "admin";
}

export function assertCanModify(
  actor: Actor | null | undefined,
  ownerId: string,
): void {
  if (!actor) {
    throw new AppError("Sign in to continue.", "UNAUTHORIZED", 401);
  }
  if (!canModify(actor, ownerId)) {
    throw new AppError("You do not have permission to edit this.", "FORBIDDEN", 403);
  }
}

export function assertSignedIn(actor: Actor | null | undefined): asserts actor is Actor {
  if (!actor) {
    throw new AppError("Sign in to continue.", "UNAUTHORIZED", 401);
  }
}
