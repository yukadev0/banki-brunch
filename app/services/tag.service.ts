import { assertAdmin, type Actor } from "~/lib/permissions";
import { AppError, err, ok, type Result } from "~/lib/result";
import { tagSchema } from "~/lib/validation";
import type { TagRepository } from "~/repositories/tag/repository";

export type TagServiceDeps = {
  tags: Pick<TagRepository, "findById" | "findBySlug" | "create" | "deleteById">;
};

export type CreateTagCommand = {
  name: unknown;
  description?: unknown;
};

export function slugifyTag(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  return new AppError("Something went wrong. Please try again.", "INTERNAL", 500);
}

export async function createTag(
  deps: TagServiceDeps,
  actor: Actor | null | undefined,
  command: CreateTagCommand,
): Promise<Result<{ id: string; slug: string }, AppError>> {
  try {
    assertAdmin(actor);
    const parsed = tagSchema.safeParse({
      name: command.name,
      description: command.description,
    });
    if (!parsed.success) {
      return err(
        new AppError(
          parsed.error.issues[0]?.message ?? "Invalid tag.",
          "VALIDATION",
          400,
        ),
      );
    }

    const slug = slugifyTag(parsed.data.name);
    if (!slug) {
      return err(
        new AppError(
          "Tag name must include letters or numbers (a-z, 0-9).",
          "VALIDATION",
          400,
        ),
      );
    }

    const existing = await deps.tags.findBySlug(slug);
    if (existing) {
      return err(new AppError("This tag already exists.", "VALIDATION", 400));
    }

    const id = await deps.tags.create({
      name: parsed.data.name,
      slug,
      description: parsed.data.description || null,
    });
    return ok({ id, slug });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function deleteTag(
  deps: TagServiceDeps,
  actor: Actor | null | undefined,
  tagId: string,
): Promise<Result<{ id: string }, AppError>> {
  try {
    assertAdmin(actor);
    const existing = await deps.tags.findById(tagId);
    if (!existing) return err(new AppError("Tag not found.", "NOT_FOUND", 404));

    await deps.tags.deleteById(tagId);
    return ok({ id: tagId });
  } catch (error) {
    return err(toAppError(error));
  }
}
