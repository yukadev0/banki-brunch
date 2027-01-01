import { eq } from "drizzle-orm";
import type { Database } from "~/db/client";
import { user } from "~/db/schemas";

export type UserProfileRecord = Pick<
  typeof user.$inferSelect,
  "id" | "name" | "email" | "image" | "createdAt"
>;

export class UserRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<UserProfileRecord | null> {
    const rows = await this.db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(eq(user.id, id))
      .limit(1);
    return rows[0] ?? null;
  }
}
