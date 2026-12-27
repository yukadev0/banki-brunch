# Banki Brunch

A calm Q&A and live-discussion community built with React Router v7, TypeScript, Tailwind CSS v4 and Cloudflare Workers (D1 + Drizzle ORM + Better Auth).

> **MVP — in active development.** The UI, data model and core Q&A flow are being built over a two-week sprint.

## What is working
- "Editorial Brunch" design system with dark/light theme switcher and responsive `AppShell`
- Questions home page with search, filters, tag browsing, question detail, answers, voting and solved answers
- Discord-only sign-in via Better Auth (no passwords or email sign-up)
- Drizzle schema for users, sessions, questions, answers, tags and votes

## Stack
TypeScript · React Router v7 · Tailwind CSS v4 · Cloudflare Workers · D1 · Drizzle ORM · Better Auth · Zod · Vitest · Playwright

## Discord OAuth setup
1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications) and add an OAuth2 redirect URI:
   - Local: `http://localhost:5173/api/auth/callback/discord`
   - Production: `https://<your-worker-domain>/api/auth/callback/discord`
2. Copy `.dev.vars.example` to `.dev.vars` and fill in `BETTER_AUTH_SECRET`, `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` (generate the secret with `openssl rand -base64 32`).
3. For production, set the same values as Worker secrets: `pnpm wrangler secret put DISCORD_CLIENT_ID` (and the other two).

## Local development
```bash
pnpm install
cp .dev.vars.example .dev.vars   # fill in the secrets above
pnpm db:migrate:local
pnpm db:seed:local
pnpm dev
```

Other scripts: `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm db:generate`, `pnpm deploy`.
