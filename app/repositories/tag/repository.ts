import { eq, inArray, sql } from "drizzle-orm";
import type { Database } from "~/db/client";
import { questionTag, tag } from "~/db/schemas";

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

  async findById(id: string): Promise<TagSummary | null> {
    const rows = await this.db
      .select({
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        description: tag.description,
        questionCount: sql<number>`(select count(*) from question_tag qt where qt.tag_id = "tag".id) as "questionCount"`,
      })
      .from(tag)
      .where(eq(tag.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async deleteById(id: string): Promise<void> {
    await this.db.delete(questionTag).where(eq(questionTag.tagId, id));
    await this.db.delete(tag).where(eq(tag.id, id));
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

  async findBySlugs(slugs: string[]): Promise<Array<{ id: string; name: string; slug: string }>> {
    const unique = [...new Set(slugs.map((s) => s.trim().toLowerCase()).filter(Boolean))];
    if (unique.length === 0) return [];
    return this.db
      .select({ id: tag.id, name: tag.name, slug: tag.slug })
      .from(tag)
      .where(inArray(tag.slug, unique));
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
