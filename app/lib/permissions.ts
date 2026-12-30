import { AppError } from "./result";

export type Actor = {
  id: string;
  role?: string | null;
};

export type Role = "user" | "admin";
export type Resource = "question" | "answer" | "tag";
export type Action = "create" | "update" | "delete" | "accept";

const permissions: Omit<
  Record<Role, Partial<Record<Resource, readonly Action[]>>>,
  "admin"
> = {
  user: {
    question: ["create", "update", "delete", "accept"],
    answer: ["create", "update", "delete"],
  },
};

const ownershipActions: Record<Resource, readonly Action[]> = {
  question: ["update", "delete", "accept"],
  answer: ["update", "delete"],
  tag: [],
};

export function canModify(actor: Actor | null | undefined, ownerId: string): boolean {
  if (!actor) return false;
  return actor.id === ownerId || actor.role === "admin";
}

export function isAdmin(actor: Actor | null | undefined): boolean {
  return actor?.role === "admin";
}

function hasRolePermissions(role: string): role is keyof typeof permissions {
  return Object.hasOwn(permissions, role);
}

/**
 * Role + ownership permission check shared by UI (<Permission>) and tests.
 * - Admin role passes every resource/action check.
 * - Regular users can create questions/answers, but can only update, delete or
 *   accept answers on resources they own (ownerId).
 * - Tags can only be deleted by admins.
 */
export function can(
  actor: Actor | null | undefined,
  resource: Resource,
  action: Action,
  ownerId?: string,
): boolean {
  if (!actor) return false;
  if (isAdmin(actor)) return true;

  const role = actor.role ?? "user";
  if (!hasRolePermissions(role)) return false;

  const allowed = permissions[role]?.[resource]?.includes(action) ?? false;
  if (!allowed) return false;

  if (ownershipActions[resource].includes(action)) {
    return ownerId !== undefined && actor.id === ownerId;
  }
  return true;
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

export function assertAdmin(actor: Actor | null | undefined): asserts actor is Actor {
  assertSignedIn(actor);
  if (!isAdmin(actor)) {
    throw new AppError("Only admins can perform this action.", "FORBIDDEN", 403);
  }
}
