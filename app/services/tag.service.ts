import { assertAdmin, type Actor } from "~/lib/permissions";
import { AppError, err, ok, type Result } from "~/lib/result";
import type { TagRepository } from "~/repositories/tag/repository";

export type TagServiceDeps = {
  tags: Pick<TagRepository, "findById" | "deleteById">;
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  return new AppError("Something went wrong. Please try again.", "INTERNAL", 500);
}

export async function deleteTag(
  deps: TagServiceDeps,
  actor: Actor | null | undefined,
  tagId: string,
): Promise<Result<{ id: string }>> {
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
