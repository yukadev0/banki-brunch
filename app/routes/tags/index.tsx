import { data, redirect } from "react-router";
import { Permission } from "~/components/ui/Permission";
import { TagCreateForm } from "~/features/tags/TagCreateForm";
import { TagGrid } from "~/features/tags/TagGrid";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { routes } from "~/lib/routes";
import { TagRepository } from "~/repositories/tag/repository";
import { tagDeps } from "~/services/deps";
import { createTag, deleteTag } from "~/services/tag.service";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Tags — Banki Brunch" }];

export async function loader({ context }: Route.LoaderArgs) {
  const tags = await new TagRepository(context.db).findAll();
  return { tags };
}

export async function action({
  request,
  context,
}: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create-tag") {
    const values = {
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
    };
    const session = await getSession(context, request);
    const result = await createTag(
      tagDeps(context),
      session?.user ?? null,
      values,
    );
    if (!result.ok) {
      if (result.error.status === 400) {
        return data(
          { errors: { form: result.error.message }, values },
          { status: 400 },
        );
      }
      throw errorResponse(result.error);
    }

    return redirect(routes.tags.index);
  }

  if (intent === "delete-tag") {
    const tagId = String(formData.get("tagId") ?? "").trim();
    if (!tagId) throw new Response("Tag ID is required.", { status: 400 });

    const session = await getSession(context, request);
    const result = await deleteTag(tagDeps(context), session?.user ?? null, tagId);
    if (!result.ok) throw errorResponse(result.error);

    return redirect(routes.tags.index);
  }

  throw new Response("Unknown action", { status: 400 });
}

export default function Tags({ loaderData, actionData }: Route.ComponentProps) {
  const { tags } = loaderData;
  const createErrors =
    actionData && "errors" in actionData ? actionData.errors : {};
  const createValues =
    actionData && "values" in actionData ? actionData.values : undefined;

  return (
    <div className="mx-auto max-w-3xl py-4">
      <div className="border-b border-rule pb-5">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          Tags
        </h1>
        <p className="mt-2 text-sm text-muted">Browse questions by topic.</p>
      </div>
      <Permission resource="tag" action="create">
        <TagCreateForm errors={createErrors} values={createValues} />
      </Permission>
      <TagGrid tags={tags} />
    </div>
  );
}
