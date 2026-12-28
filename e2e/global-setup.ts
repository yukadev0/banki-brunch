import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  E2E_ALICE,
  E2E_ALICE_TOKEN,
  E2E_BOB,
  E2E_BOB_TOKEN,
  runD1,
  runWrangler,
  signedSessionToken,
} from "./helpers";

export default function globalSetup() {
  // Ensure the local D1 database exists and has the current schema, even in
  // a fresh CI checkout with no .wrangler state.
  runWrangler(["d1", "migrations", "apply", "banki-brunch-db", "--local"]);

  const now = Date.now();
  const expires = now + 24 * 60 * 60 * 1000;

  runD1(`
    INSERT OR IGNORE INTO user (id, name, email, email_verified, role, created_at, updated_at)
    VALUES
      ('${E2E_ALICE}', 'E2E Alice', '${E2E_ALICE}@discord.placeholder.invalid', 1, 'user', ${now}, ${now}),
      ('${E2E_BOB}', 'E2E Bob', '${E2E_BOB}@discord.placeholder.invalid', 1, 'user', ${now}, ${now});
    INSERT OR REPLACE INTO session (id, token, expires_at, user_id, created_at, updated_at)
    VALUES
      ('${E2E_ALICE}-session', '${E2E_ALICE_TOKEN}', ${expires}, '${E2E_ALICE}', ${now}, ${now}),
      ('${E2E_BOB}-session', '${E2E_BOB_TOKEN}', ${expires}, '${E2E_BOB}', ${now}, ${now});
  `);

  const dir = resolve(process.cwd(), "test-results");
  mkdirSync(dir, { recursive: true });

  for (const [name, token] of [
    ["alice", E2E_ALICE_TOKEN],
    ["bob", E2E_BOB_TOKEN],
  ] as const) {
    writeFileSync(
      resolve(dir, `e2e-${name}.json`),
      JSON.stringify({
        cookies: [
          {
            name: "better-auth.session_token",
            value: signedSessionToken(token),
            domain: "localhost",
            path: "/",
            expires: expires / 1000,
            httpOnly: true,
            secure: false,
            sameSite: "Lax",
          },
        ],
        origins: [],
      }),
    );
  }
}
