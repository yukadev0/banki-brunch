import { describe, expect, it } from "vitest";
import {
  assertAdmin,
  assertCanModify,
  assertSignedIn,
  can,
  canModify,
} from "./permissions";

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

  describe("can (resource, action, ownerId)", () => {
    it("only allows admins to delete tags", () => {
      expect(can({ id: "admin", role: "admin" }, "tag", "delete")).toBe(true);
      expect(can({ id: "u1", role: "user" }, "tag", "delete")).toBe(false);
      expect(can({ id: "u1" }, "tag", "delete")).toBe(false);
      expect(can(null, "tag", "delete")).toBe(false);
    });

    it("lets admins pass even for actions not listed for users, and denies unknown roles", () => {
      expect(can({ id: "admin", role: "admin" }, "tag", "update")).toBe(true);
      expect(can({ id: "admin", role: "admin" }, "answer", "accept")).toBe(true);
      expect(can({ id: "u1", role: "unknown-role" }, "question", "create")).toBe(false);
      expect(can({ id: "u1", role: "unknown-role" }, "tag", "delete")).toBe(false);
    });

    it("checks ownership for question update/delete/accept and allows admin override", () => {
      for (const action of ["update", "delete", "accept"] as const) {
        expect(can({ id: "u1", role: "user" }, "question", action, "u1")).toBe(true);
        expect(can({ id: "u2", role: "user" }, "question", action, "u1")).toBe(false);
        expect(can({ id: "admin", role: "admin" }, "question", action, "u1")).toBe(true);
        expect(can({ id: "u1", role: "user" }, "question", action)).toBe(false);
      }
    });

    it("checks answer ownership and blocks guests from creating", () => {
      expect(can({ id: "u1" }, "answer", "delete", "u1")).toBe(true);
      expect(can({ id: "u2" }, "answer", "delete", "u1")).toBe(false);
      expect(can({ id: "admin", role: "admin" }, "answer", "delete", "u1")).toBe(true);

      expect(can({ id: "u1" }, "question", "create")).toBe(true);
      expect(can({ id: "u1" }, "answer", "create")).toBe(true);
      expect(can(null, "question", "create")).toBe(false);
      expect(can(null, "answer", "create")).toBe(false);
    });

    it("assertAdmin throws 401 for guests and 403 for non-admins", () => {
      expect(() => assertAdmin(null)).toThrowError(/Sign in/);
      expect(() => assertAdmin({ id: "u1", role: "user" })).toThrowError(/admin/i);
      expect(() => assertAdmin({ id: "admin", role: "admin" })).not.toThrow();
    });
  });
});
