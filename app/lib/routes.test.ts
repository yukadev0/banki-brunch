import { describe, expect, it } from "vitest";
import { routes, withSearch } from "~/lib/routes";

describe("routes", () => {
  it("builds typed paths from route definitions", () => {
    expect(routes.home).toBe("/");
    expect(routes.login).toBe("/login");
    expect(routes.logout).toBe("/logout");
    expect(routes.users.detail("u1")).toBe("/users/u1");
    expect(routes.brunchRoom).toBe("/brunch-room");
    expect(routes.questions.new).toBe("/questions/new");
    expect(routes.questions.detail("abc 123")).toBe("/questions/abc 123");
    expect(routes.questions.edit("q1")).toBe("/questions/q1/edit");
    expect(routes.tags.index).toBe("/tags");
    expect(routes.tags.detail("cloudflare")).toBe("/tags/cloudflare");
    expect(routes.api.vote).toBe("/api/vote");
    expect(routes.api.roomHint).toBe("/api/room-hint");
    expect(routes.api.auth("discord/callback")).toBe("/api/auth/discord/callback");
  });

  it("builds query strings while omitting undefined and empty values", () => {
    expect(
      withSearch(routes.home, {
        filter: "unanswered",
        q: undefined,
        tag: "",
        page: 2,
      }),
    ).toBe("/?filter=unanswered&page=2");
    expect(withSearch(routes.home, { page: undefined })).toBe("/");
    expect(withSearch(routes.login, { redirectTo: routes.questions.detail("q1") })).toBe(
      `/login?redirectTo=${encodeURIComponent("/questions/q1")}`,
    );
  });
});
