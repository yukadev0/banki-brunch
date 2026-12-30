import { describe, expect, it, vi } from "vitest";
import type { TagSummary } from "~/repositories/tag/repository";
import {
  createTag,
  deleteTag,
  slugifyTag,
  type TagServiceDeps,
} from "./tag.service";

const sampleTag: TagSummary = {
  id: "tag-1",
  name: "react",
  slug: "react",
  description: "React UI library",
  questionCount: 3,
};

function fakeDeps(
  tag: TagSummary | null = sampleTag,
  existingBySlug: TagSummary | null = null,
): TagServiceDeps {
  return {
    tags: {
      findById: vi.fn(async () => tag),
      findBySlug: vi.fn(async () => existingBySlug),
      create: vi.fn(async () => "tag-new"),
      deleteById: vi.fn(async () => {}),
    },
  };
}

describe("createTag", () => {
  it("allows admins to create a tag with a slugified name and trimmed fields", async () => {
    const deps = fakeDeps();
    const result = await createTag(
      deps,
      { id: "admin-1", role: "admin" },
      { name: "  Cloudflare Workers  ", description: "  Workers runtime  " },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({ id: "tag-new", slug: "cloudflare-workers" });
    }
    expect(deps.tags.create).toHaveBeenCalledWith({
      name: "Cloudflare Workers",
      slug: "cloudflare-workers",
      description: "Workers runtime",
    });
  });

  it("stores an omitted or blank description as null", async () => {
    const deps = fakeDeps();
    const result = await createTag(
      deps,
      { id: "admin-1", role: "admin" },
      { name: "drizzle-kit", description: "   " },
    );

    expect(result.ok).toBe(true);
    expect(deps.tags.create).toHaveBeenCalledWith({
      name: "drizzle-kit",
      slug: "drizzle-kit",
      description: null,
    });
  });

  it("rejects duplicate slugs with 400 without creating a row", async () => {
    const deps = fakeDeps(sampleTag, sampleTag);
    const result = await createTag(
      deps,
      { id: "admin-1", role: "admin" },
      { name: "React" },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatchObject({
        status: 400,
        message: "This tag already exists.",
      });
    }
    expect(deps.tags.findBySlug).toHaveBeenCalledWith("react");
    expect(deps.tags.create).not.toHaveBeenCalled();
  });

  it("rejects non-admin signed-in users with 403 without touching tags", async () => {
    const deps = fakeDeps();
    const result = await createTag(
      deps,
      { id: "u1", role: "user" },
      { name: "svelte" },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ status: 403 });
    expect(deps.tags.findBySlug).not.toHaveBeenCalled();
    expect(deps.tags.create).not.toHaveBeenCalled();
  });

  it("rejects guests with 401 without touching tags", async () => {
    const deps = fakeDeps();
    const result = await createTag(deps, null, { name: "svelte" });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ status: 401 });
    expect(deps.tags.findBySlug).not.toHaveBeenCalled();
    expect(deps.tags.create).not.toHaveBeenCalled();
  });

  it("rejects invalid lengths and names with no alphanumeric slug as 400", async () => {
    const deps = fakeDeps();
    const admin = { id: "admin-1", role: "admin" };

    const cases = [
      { name: "   " },
      { name: "a".repeat(41) },
      { name: "valid-tag", description: "d".repeat(241) },
      { name: "+++" },
      { name: undefined },
    ];
    for (const command of cases) {
      const result = await createTag(deps, admin, command);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatchObject({ status: 400 });
    }
    expect(deps.tags.create).not.toHaveBeenCalled();
  });

  it("slugifyTag produces lowercase hyphenated slugs", () => {
    expect(slugifyTag("Node.js 22")).toBe("node-js-22");
    expect(slugifyTag("  C++ ")).toBe("c");
    expect(slugifyTag("---React Native---")).toBe("react-native");
  });
});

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
