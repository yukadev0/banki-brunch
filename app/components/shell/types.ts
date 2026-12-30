import type { User } from "~/db/schemas";

export type ShellUser = Pick<User, "id" | "name" | "image">;
