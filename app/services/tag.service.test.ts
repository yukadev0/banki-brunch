import { describe, expect, it, vi } from "vitest";
import type { TagSummary } from "~/repositories/tag/repository";
import { deleteTag, type TagServiceDeps } from "./tag.service";

const sampleTag: TagSummary = {
  id: "tag-1",
  name: "react",
  slug: "react",
  description: "React UI library",
  questionCount: 3,
};

function fakeDeps(tag: TagSummary | null = sampleTag): TagServiceDeps {
  return {
    tags: {
      findById: vi.fn(async () => tag),
      deleteById: vi.fn(async () => {}),
    },
  };
}

describe("deleteTag", () => {
  it("allows admins to delete an existing tag", async () => {
    const deps = fakeDeps();
    const result = await deleteTag(deps, { id: "admin-1", role: "admin" }, "tag-1");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.id).toBe("tag-1");
    expect(deps.tags.deleteById).toHaveBeenCalledWith("tag-1");
  });

  it("rejects non-admin signed-in users with 403 without deleting", async () => {
    const deps = fakeDeps();
    const result = await deleteTag(deps, { id: "u1", role: "user" }, "tag-1");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ status: 403 });
    expect(deps.tags.findById).not.toHaveBeenCalled();
    expect(deps.tags.deleteById).not.toHaveBeenCalled();
  });

  it("rejects guests with 401 without deleting", async () => {
    const deps = fakeDeps();
    const result = await deleteTag(deps, null, "tag-1");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ status: 401 });
    expect(deps.tags.deleteById).not.toHaveBeenCalled();
  });

  it("returns 404 when the tag does not exist", async () => {
    const deps = fakeDeps(null);
    const result = await deleteTag(deps, { id: "admin-1", role: "admin" }, "missing");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ status: 404 });
    expect(deps.tags.deleteById).not.toHaveBeenCalled();
  });
});
