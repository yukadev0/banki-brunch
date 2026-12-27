import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "~/db/schemas";

export function createAuth(env: Env) {
  const baseURL = env.BETTER_AUTH_URL || "http://localhost:5173";

  return betterAuth({
    baseURL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [baseURL],
    socialProviders: {
      discord: {
        clientId: env.DISCORD_CLIENT_ID,
        clientSecret: env.DISCORD_CLIENT_SECRET,
        // Discord's default prompt=none skips the consent screen, which fails
        // for first-time users who have not authorized the OAuth app yet.
        prompt: "consent",
        // Discord returns email: null for phone-only accounts. Better Auth
        // requires an email on every user, so fall back to a non-routable
        // placeholder derived from the Discord snowflake ID.
        mapProfileToUser: (profile) => ({
          email: profile.email ?? `${profile.id}@discord.placeholder.invalid`,
        }),
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          defaultValue: "user",
          input: false,
        },
      },
    },
    database: drizzleAdapter(drizzle(env.banki_brunch_db), {
      provider: "sqlite",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
  });
}
