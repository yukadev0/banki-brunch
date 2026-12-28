import { createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

export const E2E_BASE_URL = "http://localhost:5173";
export const E2E_ALICE = "e2e-alice";
export const E2E_BOB = "e2e-bob";
export const E2E_ALICE_TOKEN = "e2e-alice-session-token-0000000001";
export const E2E_BOB_TOKEN = "e2e-bob-session-token-0000000002";

function readLocalSecret(): string {
  const varsPath = resolve(process.cwd(), ".dev.vars");
  if (existsSync(varsPath)) {
    const line = readFileSync(varsPath, "utf8")
      .split(/\r?\n/)
      .find((l) => l.startsWith("BETTER_AUTH_SECRET="));
    if (line) return line.slice("BETTER_AUTH_SECRET=".length).trim();
  }
  return process.env.BETTER_AUTH_SECRET ?? "e2e-only-secret-not-for-production-0123456789";
}

/** Better Auth signs session cookies with HMAC-SHA256 using BETTER_AUTH_SECRET. */
export function signedSessionToken(token: string): string {
  const signature = createHmac("sha256", readLocalSecret()).update(token).digest("base64");
  return `${token}.${signature}`;
}

const WRANGLER_BIN = resolve(process.cwd(), "node_modules/wrangler/bin/wrangler.js");

export function runWrangler(args: string[]): string {
  try {
    return execFileSync(process.execPath, [WRANGLER_BIN, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    const stderr = error instanceof Error && "stderr" in error ? String(error.stderr) : "";
    throw new Error(`wrangler ${args.join(" ")} failed:\n${stderr}`);
  }
}

export function runD1(command: string): string {
  return runWrangler(["d1", "execute", "banki-brunch-db", "--local", "--command", command]);
}
