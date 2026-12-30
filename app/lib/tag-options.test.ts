import { describe, expect, it } from "vitest";
import { filterTagOptions, type TagOption } from "./tag-options";

const tags: TagOption[] = [
  { slug: "react", name: "react", description: "React UI", questionCount: 10 },
  { slug: "typescript", name: "typescript", description: "TS types", questionCount: 30 },
  { slug: "cloudflare", name: "cloudflare", questionCount: 5 },
  { slug: "drizzle", name: "drizzle", questionCount: 2 },
  { slug: "reactive", name: "reactive", questionCount: 1 },
];

describe("filterTagOptions", () => {
  it("returns popular existing tags first when query is empty and respects the limit", () => {
    const result = filterTagOptions(tags, "", [], 3);
    expect(result.map((t) => t.slug)).toEqual(["typescript", "react", "cloudflare"]);
  });

  it("ranks prefix matches before substring matches regardless of popularity", () => {
    const options: TagOption[] = [
      { slug: "preact-tools", name: "preact-tools", questionCount: 999 },
      { slug: "reactive", name: "reactive", questionCount: 1 },
      { slug: "react", name: "react", questionCount: 2 },
    ];
    const result = filterTagOptions(options, "reac", [], 10);
    expect(result.map((t) => t.slug)).toEqual(["react", "reactive", "preact-tools"]);
  });

  it("matches case-insensitively by name or slug", () => {
    expect(filterTagOptions(tags, "CLOUD", []).map((t) => t.slug)).toEqual(["cloudflare"]);
    expect(filterTagOptions(tags, "Script", []).map((t) => t.slug)).toEqual(["typescript"]);
  });

  it("omits already-selected tags and ignores non-matching queries", () => {
    expect(filterTagOptions(tags, "react", ["react"]).map((t) => t.slug)).toEqual(["reactive"]);
    expect(filterTagOptions(tags, "nonexistent-tag", [])).toEqual([]);
  });

  it("never returns more items than the limit and handles empty limits", () => {
    expect(filterTagOptions(tags, "", [], 2)).toHaveLength(2);
    expect(filterTagOptions(tags, "", [], 0)).toEqual([]);
  });
});
