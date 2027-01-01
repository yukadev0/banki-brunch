import { describe, expect, it } from "vitest";
import { buildQuestionSitemapXml } from "~/lib/sitemap";

describe("buildQuestionSitemapXml", () => {
  it("renders only question URLs with lastmod dates and escapes XML characters", () => {
    const xml = buildQuestionSitemapXml("https://example.com/", [
      { id: "q1", updatedAt: new Date("2026-03-04T12:30:00.000Z") },
      { id: "a&b<c", updatedAt: new Date("2026-03-05T00:00:00.000Z") },
    ]);

    expect(xml).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        "  <url>",
        "    <loc>https://example.com/questions/q1</loc>",
        "    <lastmod>2026-03-04</lastmod>",
        "  </url>",
        "  <url>",
        "    <loc>https://example.com/questions/a%26b%3Cc</loc>",
        "    <lastmod>2026-03-05</lastmod>",
        "  </url>",
        "</urlset>",
        "",
      ].join("\n"),
    );
    expect(xml).not.toContain("/tags");
    expect(xml).not.toContain("/users");
  });

  it("handles empty question lists", () => {
    const xml = buildQuestionSitemapXml("https://example.com", []);
    expect(xml).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        "</urlset>",
        "",
      ].join("\n"),
    );
  });
});
