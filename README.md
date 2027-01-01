# Banki Brunch

A calm Q&A and live-discussion community built with React Router v7, TypeScript, Tailwind CSS v4 and Cloudflare Workers (D1 + Drizzle ORM + Better Auth).

- **Live demo:** https://banki-brunch.yusufcankaya21.workers.dev
- **Auth:** Discord OAuth only (no passwords or email sign-up)

## Screenshots

![Banki Brunch home](docs/screenshots/home.png)

![Question detail](docs/screenshots/question-detail.png)

## Features

- **"Editorial Brunch" design system** — a flat, print-inspired "Sunday paper" look: warm paper surfaces, hairline dividers, 2px ink top rules, stamp-like mono badges, Fraunces + Inter + IBM Plex Mono typography, and no card glow, blur, gradients or soft shadows. Includes a dark & light theme switcher (persisted in `localStorage`, pre-paint inline script to avoid theme flash) and a clean `AppShell` with a far-right burger menu for Profile, Sign in/out, theme switching, and compact-screen navigation and search.
- **Full Q&A flow** — ask, edit and delete questions; markdown-free clean text bodies; tag assignment; tag index and tag-filtered pages; search and filters (`Newest`, `Unanswered`, `Most voted`, `Solved`); answers with author-only edit/delete; accepted/solved answers chosen by the question author; up/down voting with optimistic UI (`useFetcher`).
- **Discord-only authentication** — Better Auth social sign-in with `prompt: "consent"`, secure HttpOnly session cookies, and a deterministic email fallback for phone-only Discord accounts. All routes validate input with Zod and enforce ownership/role permissions.
- **Live Brunch Room** — a shared room (`Sunday Brunch Room`) auto-created on first signed-in visit with a live question queue, an "on the table" active question, community hints, participants presence, host-controlled queue and room open/close state, and 2-second polling with a connection indicator. Includes an **AI Generate** button (`@cf/meta/llama-3.3-70b-instruct-fp8-fast` on Cloudflare Workers AI) that suggests a concise, question-specific hint into the textarea for review before posting.
- **Profile page** — `/profile` shows your Discord identity, question/answer/accepted/solved stats, and your activity history.
- **Database & architecture** — layered repositories → services (returning a typed `Result` with structured `AppError`s) → route loaders/actions, Drizzle ORM on Cloudflare D1, Better Auth tables and domain tables.

## Stack

TypeScript · React 19 · React Router v7 · Tailwind CSS v4 · Cloudflare Workers · Cloudflare D1 · Drizzle ORM · Better Auth · Zod · Vitest · Playwright · GitHub Actions

## Discord OAuth setup

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications) → **OAuth2** and add redirect URIs:
   - Local: `http://localhost:5173/api/auth/callback/discord`
   - Production: `https://banki-brunch.yusufcankaya21.workers.dev/api/auth/callback/discord`
2. Copy `.dev.vars.example` to `.dev.vars` and fill in:
   - `BETTER_AUTH_SECRET` (`openssl rand -base64 32`)
   - `BETTER_AUTH_URL=http://localhost:5173`
   - `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` from the Developer Portal
3. For production, set the Worker secrets and variable:
   ```bash
   pnpm wrangler secret put BETTER_AUTH_SECRET
   pnpm wrangler secret put DISCORD_CLIENT_ID
   pnpm wrangler secret put DISCORD_CLIENT_SECRET
   ```

   `BETTER_AUTH_URL` for production is already set to `https://banki-brunch.yusufcankaya21.workers.dev` in `wrangler.jsonc` `vars` (and overridden locally by `.dev.vars`).

## Local development

```bash
pnpm install
cp .dev.vars.example .dev.vars   # fill in the secrets above
pnpm db:migrate:local
pnpm db:seed:local
pnpm db:seed:demo:local          # optional demo questions, answers and Brunch Room activity
pnpm dev
```

Open `http://localhost:5173`. Sign in with **Continue with Discord**.

### AI hint generation locally

Cloudflare Workers AI has no local simulator, so in `pnpm dev` the `AI` binding proxies to Cloudflare (requires `pnpm wrangler login` or `CLOUDFLARE_API_TOKEN`; uses the free daily neuron allocation). Everything else runs fully locally on D1.

- Set `AI_REMOTE_BINDINGS=false` in `.env` to run `pnpm dev` completely offline without Cloudflare credentials (the **Generate** button returns a 503 message; E2E and CI always run with remote bindings disabled and mock `/api/room-hint`).
- Production uses the `AI` binding from `wrangler.jsonc` once deployed with `pnpm run deploy`.

## Scripts

| Command                                               | Purpose                                                                                                                                                                                                   |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                          | Start the local dev server (Cloudflare Vite plugin)                                                                                                                                                       |
| `pnpm typecheck`                                    | Generate Wrangler & React Router types and run `tsc -b`                                                                                                                                                 |
| `pnpm test`                                         | Run Vitest unit tests (services, permissions, theme, result)                                                                                                                                              |
| `pnpm test:e2e`                                     | Run Playwright E2E scenarios against local D1 (builds and serves a production preview via `vite preview`, reusing an existing server on 5173 locally or starting on `E2E_PORT`; cleans up test users) |
| `pnpm run build`                                    | Build the production client and Worker bundle                                                                                                                                                             |
| `pnpm db:generate`                                  | Generate a new Drizzle migration from schema changes                                                                                                                                                      |
| `pnpm db:migrate:local` / `db:migrate:remote`     | Apply migrations to local or production D1                                                                                                                                                                |
| `pnpm db:seed:local` / `db:seed:remote`           | Seed the base tag list                                                                                                                                                                                    |
| `pnpm db:seed:demo:local` / `db:seed:demo:remote` | Seed demo users, questions, votes and Brunch Room content                                                                                                                                                 |
| `pnpm run deploy`                                   | Build and deploy the Worker with Wrangler                                                                                                                                                                 |

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs two jobs on every push to `main` and pull request:

- **verify** — `pnpm install --frozen-lockfile`, `typecheck`, `test`, `build`
- **e2e** — Playwright Chromium install and `pnpm test:e2e` against a local D1 instance (uploads traces on failure)
