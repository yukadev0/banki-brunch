import { describe, expect, it } from "vitest";
import { AppError, err, ok } from "./result";

describe("Result", () => {
  it("wraps a successful value", () => {
    const result = ok(42);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBe(42);
  });

  it("wraps an error", () => {
    const error = new AppError("Not found", "NOT_FOUND", 404);
    const result = err(error);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe(error);
      expect(result.error.status).toBe(404);
    }
  });
});
