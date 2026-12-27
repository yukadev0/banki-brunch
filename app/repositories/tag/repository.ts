import { eq, sql } from "drizzle-orm";
import type { Database } from "~/db/client";
import { questionTag, tag } from "~/db/schemas";

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export type TagSummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  questionCount: number;
};

export class TagRepository {
  constructor(private readonly db: Database) {}

  async findAll(): Promise<TagSummary[]> {
    return this.db
      .select({
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        description: tag.description,
        questionCount: sql<number>`(select count(*) from question_tag qt where qt.tag_id = "tag".id) as "questionCount"`,
      })
      .from(tag)
      .orderBy(sql`questionCount desc`, tag.name);
  }

  async findBySlug(slug: string): Promise<TagSummary | null> {
    const rows = await this.db
      .select({
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        description: tag.description,
        questionCount: sql<number>`(select count(*) from question_tag qt where qt.tag_id = "tag".id) as "questionCount"`,
      })
      .from(tag)
      .where(eq(tag.slug, slug))
      .limit(1);
    return rows[0] ?? null;
  }

  async ensureByName(name: string): Promise<{ id: string; slug: string }> {
    const slug = slugify(name);
    const existing = await this.db
      .select({ id: tag.id, slug: tag.slug })
      .from(tag)
      .where(eq(tag.slug, slug))
      .limit(1);
    if (existing[0]) return existing[0];

    const id = `tag-${crypto.randomUUID()}`;
    await this.db.insert(tag).values({ id, name: name.trim(), slug }).onConflictDoNothing();
    const created = await this.db
      .select({ id: tag.id, slug: tag.slug })
      .from(tag)
      .where(eq(tag.slug, slug))
      .limit(1);
    return created[0];
  }

  async getQuestionIdsForSlug(slug: string): Promise<string[]> {
    const rows = await this.db
      .select({ questionId: questionTag.questionId })
      .from(questionTag)
      .innerJoin(tag, eq(questionTag.tagId, tag.id))
      .where(eq(tag.slug, slug));
    return rows.map((row) => row.questionId);
  }
}
