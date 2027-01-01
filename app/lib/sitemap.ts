export type SitemapQuestionEntry = {
  id: string;
  updatedAt: Date;
};

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** Renders a sitemap document containing only question detail URLs. */
export function buildQuestionSitemapXml(
  origin: string,
  entries: SitemapQuestionEntry[],
): string {
  const base = origin.replace(/\/+$/, "");
  const urls = entries.map((entry) => {
    const loc = escapeXml(`${base}/questions/${encodeURIComponent(entry.id)}`);
    const lastmod = entry.updatedAt.toISOString().slice(0, 10);
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}
