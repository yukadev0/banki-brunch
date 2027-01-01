import { href } from "react-router";

/** Builds a query-string URL from a `routes` path, omitting empty values. */
export function withSearch(
  path: string,
  search: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** Typed route paths (via `href`) so route changes fail typechecking. */
export const routes = {
  home: href("/"),
  login: href("/login"),
  logout: href("/logout"),
  brunchRoom: href("/brunch-room"),

  users: {
    detail: (id: string) => href("/users/:id", { id }),
  },

  questions: {
    new: href("/questions/new"),
    detail: (id: string) => href("/questions/:id", { id }),
    edit: (id: string) => href("/questions/:id/edit", { id }),
  },

  tags: {
    index: href("/tags"),
    detail: (slug: string) => href("/tags/:slug", { slug }),
  },

  api: {
    vote: href("/api/vote"),
    roomHint: href("/api/room-hint"),
    auth: (splat: string) => href("/api/auth/*", { "*": splat }),
  },
} as const;
