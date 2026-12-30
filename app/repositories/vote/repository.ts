import { and, eq, sql } from "drizzle-orm";
import type { Database } from "~/db/client";
import { vote } from "~/db/schemas";
import { toVoteValue } from "~/repositories/answer/repository";

export type VoteTargetType = typeof vote.$inferInsert["targetType"];

export type CastVoteInput = Pick<
  typeof vote.$inferInsert,
  "userId" | "targetType" | "targetId"
> & {
  value: -1 | 1;
};

export class VoteRepository {
  constructor(private readonly db: Database) {}

  async cast(input: CastVoteInput): Promise<{ score: number; viewerVote: -1 | 0 | 1 }> {
    const existing = await this.db
      .select({ id: vote.id, value: vote.value })
      .from(vote)
      .where(
        and(
          eq(vote.userId, input.userId),
          eq(vote.targetType, input.targetType),
          eq(vote.targetId, input.targetId),
        ),
      )
      .limit(1);

    const current = existing[0];
    if (current?.value === input.value) {
      await this.db.delete(vote).where(eq(vote.id, current.id));
    } else if (current) {
      await this.db
        .update(vote)
        .set({ value: input.value })
        .where(eq(vote.id, current.id));
    } else {
      await this.db.insert(vote).values({
        id: crypto.randomUUID(),
        userId: input.userId,
        targetType: input.targetType,
        targetId: input.targetId,
        value: input.value,
      });
    }

    const viewerVote = current?.value === input.value ? 0 : input.value;
    const score = await this.getScore(input.targetType, input.targetId);
    return { score, viewerVote };
  }

  async getScore(targetType: VoteTargetType, targetId: string): Promise<number> {
    const rows = await this.db
      .select({ total: sql<number>`coalesce(sum(${vote.value}), 0)` })
      .from(vote)
      .where(and(eq(vote.targetType, targetType), eq(vote.targetId, targetId)));
    return rows[0]?.total ?? 0;
  }

  async getViewerVote(
    userId: string,
    targetType: VoteTargetType,
    targetId: string,
  ): Promise<-1 | 0 | 1> {
    const rows = await this.db
      .select({ value: vote.value })
      .from(vote)
      .where(
        and(
          eq(vote.userId, userId),
          eq(vote.targetType, targetType),
          eq(vote.targetId, targetId),
        ),
      )
      .limit(1);
    return toVoteValue(rows[0]?.value ?? 0);
  }
}
