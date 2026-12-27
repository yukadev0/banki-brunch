import { Link, useLoaderData } from "react-router";
import type { Route } from "./+types/tags";
import { Badge } from "~/components/ui/Badge";
import { EmptyState } from "~/components/ui/EmptyState";
import { TagRepository } from "~/repositories/tag/repository";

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

      {tags.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No tags yet"
            description="Tags appear as soon as someone asks a question with one."
            action={
              <Link
                to="/questions/new"
                className="inline-flex rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)]"
              >
                Ask a Question
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {tags.map((tag) => (
            <Link
              key={tag.id}
              to={`/tags/${tag.slug}`}
              className="card-surface block p-5 transition-colors hover:border-[var(--color-accent)]"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone="accent">#{tag.name}</Badge>
                <span className="text-xs font-medium text-[var(--color-muted)]">
                  {tag.questionCount} {tag.questionCount === 1 ? "question" : "questions"}
                </span>
              </div>
              {tag.description && (
                <p className="mt-3 text-sm text-[var(--color-muted)]">{tag.description}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
