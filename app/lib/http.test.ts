import { describe, expect, it } from "vitest";
import { parsePageParam } from "~/lib/http";

describe("parsePageParam", () => {
  it("parses positive integers and falls back to 1 otherwise", () => {
    expect(parsePageParam(null)).toBe(1);
    expect(parsePageParam("3")).toBe(3);
    expect(parsePageParam("2.9")).toBe(2);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("-4")).toBe(1);
    expect(parsePageParam("abc")).toBe(1);
    expect(parsePageParam("Infinity")).toBe(1);
  });
});
