import { redirect } from "react-router";
import { TagGrid } from "~/features/tags/TagGrid";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { TagRepository } from "~/repositories/tag/repository";
import { tagDeps } from "~/services/deps";
import { deleteTag } from "~/services/tag.service";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Tags — Banki Brunch" }];

export async function loader({ context }: Route.LoaderArgs) {
  const tags = await new TagRepository(context.db).findAll();
  return { tags };
}

export async function action({ request, context }: Route.ActionArgs) {
  const formData = await request.formData();
  if (formData.get("intent") !== "delete-tag") {
    throw new Response("Unknown action", { status: 400 });
  }

  const tagId = String(formData.get("tagId") ?? "").trim();
  if (!tagId) throw new Response("Tag ID is required.", { status: 400 });

  const session = await getSession(context, request);
  const result = await deleteTag(tagDeps(context), session?.user ?? null, tagId);
  if (!result.ok) throw errorResponse(result.error);

  return redirect("/tags");
}

export default function Tags({ loaderData }: Route.ComponentProps) {
  const { tags } = loaderData;

  return (
    <div className="mx-auto max-w-3xl py-4">
      <div className="border-b border-rule pb-5">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          Tags
        </h1>
        <p className="mt-2 text-sm text-muted">Browse questions by topic.</p>
      </div>
      <TagGrid tags={tags} />
    </div>
  );
}
