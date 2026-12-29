import { useLoaderData } from "react-router";
import { TagGrid } from "~/features/tags/TagGrid";
import { TagRepository } from "~/repositories/tag/repository";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Tags — Banki Brunch" }];

export async function loader({ context }: Route.LoaderArgs) {
  const tags = await new TagRepository(context.db).findAll();
  return { tags };
}

export default function Tags() {
  const { tags } = useLoaderData<typeof loader>();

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
