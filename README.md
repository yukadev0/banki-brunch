# Banki Brunch

A calm Q&A and live-discussion community built with React Router v7, TypeScript, Tailwind CSS v4 and Cloudflare Workers (D1 + Drizzle ORM + Better Auth).

> **MVP — in active development.** The UI, data model and core Q&A flow are being built over a two-week sprint. See `C:\Users\yusuf\.opencode\plan\banki-brunch-plan.md` for the full product and UI specification.

## What is working
- New design system ("Editorial Brunch") and responsive `AppShell`
- Questions home page, tags / Brunch Room / ask-question routes (placeholders)
- Drizzle schema for users, sessions, questions, answers, tags and votes

## Stack
TypeScript · React Router v7 · Tailwind CSS v4 · Cloudflare Workers · D1 · Drizzle ORM · Better Auth · Zod · Vitest · Playwright

## Local development
```bash
pnpm install
cp .dev.vars.example .dev.vars   # fill in BETTER_AUTH_SECRET and BETTER_AUTH_URL
pnpm db:migrate:local
pnpm dev
```

Other scripts: `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm db:generate`, `pnpm deploy`.
