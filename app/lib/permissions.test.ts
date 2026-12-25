import { describe, expect, it } from "vitest";
import { assertCanModify, assertSignedIn, canModify } from "./permissions";

describe("permissions", () => {
  it("allows the owner and admins, denies everyone else", () => {
    expect(canModify({ id: "u1" }, "u1")).toBe(true);
    expect(canModify({ id: "admin", role: "admin" }, "u1")).toBe(true);
    expect(canModify({ id: "u2", role: "user" }, "u1")).toBe(false);
    expect(canModify(null, "u1")).toBe(false);
    expect(canModify(undefined, "u1")).toBe(false);
  });

  it("throws 401 for guests and 403 for other users", () => {
    expect(() => assertCanModify(null, "u1")).toThrowError(/Sign in/);
    expect(() => assertCanModify({ id: "u2" }, "u1")).toThrowError(/permission/);
    expect(() => assertCanModify({ id: "u1" }, "u1")).not.toThrow();
  });

  it("requires a signed-in actor", () => {
    expect(() => assertSignedIn(null)).toThrowError(/Sign in/);
    expect(() => assertSignedIn({ id: "u1" })).not.toThrow();
  });
});
