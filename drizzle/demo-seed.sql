-- Optional demo dataset: realistic Q&A threads and a Brunch Room in progress.
-- Safe to run repeatedly (INSERT OR IGNORE with deterministic IDs).
-- Seed the base tags first with `pnpm db:seed:local` (or `db:seed:remote`).

INSERT OR IGNORE INTO user (id, name, email, email_verified, role, created_at, updated_at) VALUES
  ('demo-ada', 'Ada Yilmaz', 'ada.demo@discord.placeholder.invalid', 1, 'user', (unixepoch() * 1000) - 604800000, (unixepoch() * 1000) - 604800000),
  ('demo-mert', 'Mert Kaya', 'mert.demo@discord.placeholder.invalid', 1, 'user', (unixepoch() * 1000) - 518400000, (unixepoch() * 1000) - 518400000),
  ('demo-selin', 'Selin Demir', 'selin.demo@discord.placeholder.invalid', 1, 'user', (unixepoch() * 1000) - 432000000, (unixepoch() * 1000) - 432000000),
  ('demo-can', 'Can Ozturk', 'can.demo@discord.placeholder.invalid', 1, 'user', (unixepoch() * 1000) - 345600000, (unixepoch() * 1000) - 345600000);

INSERT OR IGNORE INTO question (id, author_id, title, body, solved_answer_id, created_at, updated_at) VALUES
  ('demo-q1', 'demo-mert',
   'Drizzle correlated subquery returns NULL inside D1 — how should I alias it?',
   'I am building a Q&A feed on Cloudflare D1 with Drizzle ORM and computing voteScore with a correlated subquery in select().\n\nOn the surface it works, but once I add joins for author and tags, the subquery references the wrong table alias and returns NULL.\n\nIs there a clean pattern for referencing the outer table column inside a raw sql subquery with Drizzle?',
   'demo-a1', (unixepoch() * 1000) - 54000000, (unixepoch() * 1000) - 50000000),
  ('demo-q2', 'demo-selin',
   'Better Auth with Discord OAuth only — how do I handle phone-only Discord accounts?',
   'I disabled email/password sign-in completely so users only sign in with Discord. Discord allows accounts that only have a phone number and no email address.\n\nBetter Auth expects a unique non-null email on the user table. What is a clean way to support phone-only Discord profiles without breaking sessions?',
   'demo-a2', (unixepoch() * 1000) - 90000000, (unixepoch() * 1000) - 85000000),
  ('demo-q3', 'demo-ada',
   'How do you structure repository and service layers in React Router v7 actions?',
   'I keep seeing two extremes in React Router v7 apps: either all the Drizzle queries live inside route actions, or there are five abstraction layers for a single insert.\n\nWhere do you draw the line between a repository and a service when using Zod validation and a Result type for errors?',
   NULL, (unixepoch() * 1000) - 21600000, (unixepoch() * 1000) - 21600000),
  ('demo-q4', 'demo-can',
   'Preventing dark mode flash on first paint with React Router and Tailwind v4?',
   'My Tailwind v4 app toggles a .dark class on <html>. On a cold load in dark mode, the page flashes light for a split second before React hydrates.\n\nWhat is the cleanest SSR-friendly way to set the class before first paint and keep a theme switcher synced?',
   'demo-a4', (unixepoch() * 1000) - 172800000, (unixepoch() * 1000) - 160000000),
  ('demo-q5', 'demo-mert',
   'Wrangler local D1 migrations run, but Vite dev server still sees an empty table — why?',
   'I ran `wrangler d1 migrations apply banki-brunch-db --local` and the command succeeded. When I query with `--command` from the CLI I see my rows, but my Worker route in `react-router dev` gets zero rows back.\n\nCould there be two separate SQLite files or a persistence path mismatch?',
   NULL, (unixepoch() * 1000) - 3600000, (unixepoch() * 1000) - 3600000),
  ('demo-q6', 'demo-selin',
   'What made your portfolio Q&A project stand out in remote frontend interviews?',
   'I am preparing my portfolio for junior/mid full-stack roles. I already have CRUD apps, and I am rebuilding a community Q&A project properly with tests, CI and live updates.\n\nWhich details actually make interviewers stop and ask questions about the architecture?',
   NULL, (unixepoch() * 1000) - 1200000, (unixepoch() * 1000) - 1200000);

INSERT OR IGNORE INTO answer (id, question_id, author_id, body, is_accepted, created_at, updated_at) VALUES
  ('demo-a1', 'demo-q1', 'demo-ada',
   'Quote the outer table alias explicitly instead of interpolating `${table.column}` inside raw sql — Drizzle emits the unqualified column name there, so a join with the same column name makes SQL ambiguous or binds the inner table.\n\nWrite the outer reference as `"question".id` (double quotes included) inside the sql template, and give your computed field an explicit alias like `as "voteScore"`. Tested on D1 locally and in production.',
   1, (unixepoch() * 1000) - 52000000, (unixepoch() * 1000) - 52000000),
  ('demo-a1b', 'demo-q1', 'demo-can',
   'Also check that `sql<number>` fields get a column alias (`mapWith(Number)` helps too) — without it SQLite returns strings in some aggregations.',
   0, (unixepoch() * 1000) - 51000000, (unixepoch() * 1000) - 51000000),
  ('demo-a2', 'demo-q2', 'demo-ada',
   'In the Better Auth Discord social provider config, set `mapProfileToUser` and fall back to a deterministic placeholder domain like `${profile.id}@discord.placeholder.invalid` when `profile.email` is missing. Keep `prompt: "consent"` too — Discord defaults to `prompt=none` which skips the consent screen on first login.',
   1, (unixepoch() * 1000) - 87000000, (unixepoch() * 1000) - 87000000),
  ('demo-a3', 'demo-q3', 'demo-mert',
   'The split that worked for me: repositories only know Drizzle queries and return typed rows; services own permissions, Zod schemas and business rules and return `Result<T, AppError>`. Route loaders/actions stay under 30 lines and just translate `Result` into `data`, `redirect` or `throw errorResponse(...)`. Unit testing services with fake repositories takes ~20 lines per case.',
   0, (unixepoch() * 1000) - 18000000, (unixepoch() * 1000) - 18000000),
  ('demo-a4', 'demo-q4', 'demo-ada',
   'Inline a tiny blocking IIFE in `<head>` (via `dangerouslySetInnerHTML` on a `<script>` tag) that reads localStorage, falls back to `prefers-color-scheme`, and toggles `document.documentElement.classList` before the browser paints. Then use `useSyncExternalStore` for the theme toggle button so React never fights the pre-paint script.',
   1, (unixepoch() * 1000) - 165000000, (unixepoch() * 1000) - 165000000),
  ('demo-a5', 'demo-q5', 'demo-selin',
   'Check `persistTo` in your Vite/Wrangler config and make sure both CLI and dev server point to `.wrangler/state/v3/d1`. Also check for an extra copy under `build/server` — running `wrangler d1 execute` from inside `build/server` writes to `build/server/.wrangler`.',
   0, (unixepoch() * 1000) - 2400000, (unixepoch() * 1000) - 2400000);

INSERT OR IGNORE INTO question_tag (question_id, tag_id) VALUES
  ('demo-q1', 'tag-drizzle'), ('demo-q1', 'tag-cloudflare'), ('demo-q1', 'tag-database'), ('demo-q1', 'tag-typescript'),
  ('demo-q2', 'tag-auth'), ('demo-q2', 'tag-typescript'),
  ('demo-q3', 'tag-typescript'), ('demo-q3', 'tag-react'), ('demo-q3', 'tag-database'),
  ('demo-q4', 'tag-css'), ('demo-q4', 'tag-react'),
  ('demo-q5', 'tag-cloudflare'), ('demo-q5', 'tag-database'), ('demo-q5', 'tag-drizzle'),
  ('demo-q6', 'tag-career'), ('demo-q6', 'tag-react');

INSERT OR IGNORE INTO vote (id, user_id, target_type, target_id, value, created_at) VALUES
  ('demo-v1', 'demo-ada', 'question', 'demo-q1', 1, (unixepoch() * 1000) - 53000000),
  ('demo-v2', 'demo-selin', 'question', 'demo-q1', 1, (unixepoch() * 1000) - 52500000),
  ('demo-v3', 'demo-can', 'question', 'demo-q1', 1, (unixepoch() * 1000) - 51500000),
  ('demo-v4', 'demo-ada', 'answer', 'demo-a1', 1, (unixepoch() * 1000) - 51000000),
  ('demo-v5', 'demo-selin', 'answer', 'demo-a1', 1, (unixepoch() * 1000) - 50900000),
  ('demo-v6', 'demo-can', 'answer', 'demo-a1', 1, (unixepoch() * 1000) - 50800000),
  ('demo-v7', 'demo-mert', 'answer', 'demo-a1', 1, (unixepoch() * 1000) - 50700000),
  ('demo-v8', 'demo-mert', 'question', 'demo-q2', 1, (unixepoch() * 1000) - 88000000),
  ('demo-v9', 'demo-can', 'question', 'demo-q2', 1, (unixepoch() * 1000) - 87500000),
  ('demo-v10', 'demo-selin', 'answer', 'demo-a2', 1, (unixepoch() * 1000) - 86000000),
  ('demo-v11', 'demo-can', 'answer', 'demo-a2', 1, (unixepoch() * 1000) - 85000000),
  ('demo-v12', 'demo-ada', 'answer', 'demo-a3', 1, (unixepoch() * 1000) - 17000000),
  ('demo-v13', 'demo-selin', 'answer', 'demo-a3', 1, (unixepoch() * 1000) - 16000000),
  ('demo-v14', 'demo-mert', 'question', 'demo-q3', 1, (unixepoch() * 1000) - 20000000),
  ('demo-v15', 'demo-can', 'question', 'demo-q3', 1, (unixepoch() * 1000) - 19000000),
  ('demo-v16', 'demo-mert', 'question', 'demo-q4', 1, (unixepoch() * 1000) - 170000000),
  ('demo-v17', 'demo-selin', 'answer', 'demo-a4', 1, (unixepoch() * 1000) - 164000000),
  ('demo-v18', 'demo-ada', 'question', 'demo-q5', 1, (unixepoch() * 1000) - 3000000),
  ('demo-v19', 'demo-can', 'question', 'demo-q5', 1, (unixepoch() * 1000) - 2000000),
  ('demo-v20', 'demo-ada', 'question', 'demo-q6', 1, (unixepoch() * 1000) - 1000000);

INSERT OR IGNORE INTO brunch_room (id, title, host_id, status, created_at) VALUES
  ('main', 'Sunday Brunch Room', 'demo-ada', 'open', (unixepoch() * 1000) - 3600000);

INSERT OR IGNORE INTO room_participant (room_id, user_id, joined_at, last_seen_at) VALUES
  ('main', 'demo-ada', (unixepoch() * 1000) - 3500000, (unixepoch() * 1000) - 5000),
  ('main', 'demo-mert', (unixepoch() * 1000) - 3300000, (unixepoch() * 1000) - 20000),
  ('main', 'demo-selin', (unixepoch() * 1000) - 3000000, (unixepoch() * 1000) - 40000);

INSERT OR IGNORE INTO room_question (id, room_id, author_id, body, status, created_at) VALUES
  ('demo-rq1', 'main', 'demo-mert', 'When two users submit answers at the same moment in the Brunch Room, how should the queue decide the next active question?', 'active', (unixepoch() * 1000) - 2400000),
  ('demo-rq2', 'main', 'demo-selin', 'Is 2-second polling enough for a 20-person study room, or is Durable Objects + WebSockets worth the extra setup?', 'queued', (unixepoch() * 1000) - 1800000),
  ('demo-rq3', 'main', 'demo-can', 'What is a clean way to run Drizzle migrations automatically on Cloudflare deploys?', 'queued', (unixepoch() * 1000) - 900000),
  ('demo-rq0', 'main', 'demo-selin', 'Should session cookies stay HttpOnly when React Router loaders read the user on the server?', 'answered', (unixepoch() * 1000) - 3200000);

INSERT OR IGNORE INTO room_hint (id, room_question_id, author_id, body, created_at) VALUES
  ('demo-rh1', 'demo-rq1', 'demo-ada', 'Think about what already orders the table: created_at is monotonic enough if you only promote from queued inside a host transaction.', (unixepoch() * 1000) - 2000000),
  ('demo-rh2', 'demo-rq1', 'demo-selin', 'One constraint that helps: only one question can have status = active, so promoting one can demote or skip others first.', (unixepoch() * 1000) - 1500000);
