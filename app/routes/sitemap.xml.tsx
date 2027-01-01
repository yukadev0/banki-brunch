import { buildQuestionSitemapXml } from "~/lib/sitemap";
import { QuestionRepository } from "~/repositories/question/repository";
import type { Route } from "./+types/sitemap.xml";

export async function loader({ request, context }: Route.LoaderArgs) {
  const origin =
    context.cloudflare.env.BETTER_AUTH_URL || new URL(request.url).origin;
  const entries = await new QuestionRepository(context.db).findSitemapEntries();

  return new Response(buildQuestionSitemapXml(origin, entries), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
