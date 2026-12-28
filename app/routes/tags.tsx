import { useLoaderData } from "react-router";
import type { Route } from "./+types/tags";
import { TagRepository } from "~/repositories/tag/repository";
import { TagGrid } from "~/features/tags/TagGrid";

export const meta = () => [{ title: "Tags — Banki Brunch" }];

export async function loader({ context }: Route.LoaderArgs) {
  const tags = await new TagRepository(context.db).findAll();
  return { tags };
}

export default function Tags() {
  const { tags } = useLoaderData<typeof loader>();

  return (
    <div className="mx-auto max-w-3xl py-4">
      <h1 className="font-display text-3xl font-bold">Tags</h1>
      <p className="mt-1.5 text-sm text-[var(--color-muted)]">
        Browse questions by topic.
      </p>
      <TagGrid tags={tags} />
    </div>
  );
}
