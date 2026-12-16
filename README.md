# Webqa version 2

The Webqa website, its API, the tests and the database in one npm workspace. It replaces the Astro site in
`Code/Frontend/website` and the small servers in `Code/Backend/` (those folders are left as they were, for
reference, until this one goes live).

Built 2026-12-15. Stack: Next.js 16 (App Router, React 19), Tailwind CSS 4, TypeScript, PostgreSQL with Drizzle ORM,
zod for validation. Node 22.18 or newer.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

### Database
The app uses **PostgreSQL**, set by `DATABASE_URL` in `apps/web/.env.local` (git-ignored; `npm run db:*` reads it too).
On Amit's Mac, PostgreSQL 17 runs as a Homebrew service (`brew services start|stop postgresql@17`) with a `webqa`
database and user; the password is in `.env.local`. On a new computer, either:

- install PostgreSQL the same way, create a `webqa` user and database, set `DATABASE_URL`; or
- run `docker compose up -d` here and set `DATABASE_URL=postgres://webqa:webqa@localhost:5432/webqa`;

then run `npm run db:migrate`. With no `DATABASE_URL` at all, development falls back to an embedded PostgreSQL
(PGlite) in `.data/pglite`: one process at a time, and refused in production.

Going live: see `deploy/README.md` (Docker Compose with PostgreSQL on the VPS, backups, web server set-up).
All settings are listed in `.env.example`.

## Commands (from this folder)

| Command | What it does |
|---|---|
| `npm run dev` | Website with hot reload |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests of every package (Node's test runner) |
| `npm run typecheck` | TypeScript check of every package |
| `npm run preview -w @webqa/exports` | Writes sample PDF / Excel / CSV downloads to `packages/exports/.preview/` to look at |
| `npm run db:generate` | New migration after changing `packages/db/src/schema.ts` |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` |
| `npm run db:studio` | Browse the database (Drizzle Studio) |

## Folders

| Folder | Contents |
|---|---|
| `apps/web/` | The Next.js app: every page of the website, the API routes, the test runner. See its `README.md`. |
| `packages/config/` | **Rules and settings in one place**: tool list, test definitions, test settings and their limits, which tests are live. JSON files, so they can be changed without touching code. |
| `packages/validation/` | zod schemas for everything the server accepts (URLs, test settings, list queries). Used by the API routes and the forms. |
| `packages/checks/` | The tests themselves: `preflight/` (can this URL be tested? fetch it once) and one folder per test (`meta-title/`, `meta-description/`, …) with its own README spec. Plain TypeScript, no Next.js. |
| `packages/exports/` | **PDF, Excel and CSV downloads** of an analysis report and of a tool run. Built from each test's `exportData()`, so every new test is in the downloads automatically. Read its `README.md`. |
| `packages/discovery/` | URL discovery: finds every HTML page of a site from its sitemaps and links. |
| `packages/db/` | Tables (`src/schema.ts`), migrations, and the only functions that read or write the database (`src/repositories/`). |
| `deploy/` + `Dockerfile` | Production set-up for the VPS: Docker Compose with PostgreSQL, migrations and the app. Read `deploy/README.md`. |

How a part depends on another: `web` → `db`, `checks`, `exports`, `discovery`, `validation` → `config`; `exports` → `checks`, `config`. Packages never import
from `apps/`.

### Where to change things

- A test's rules (lengths, defaults, which options a user can set): `packages/config/src/test-settings.json`.
- The help text shown next to each test: `packages/config/src/test-definitions.json`.
- What a test checks and its "How to fix" advice: `packages/checks/src/<test>/` (e.g. `meta-title/advice.ts`).
- What a test puts in the PDF / Excel / CSV downloads: its `exportData()` in the same `advice.ts`. **A new test must have one** (the registry requires it); nothing else is needed for it to appear in the downloads. How the files look: `packages/exports/src/pdf/theme.ts` and `components.tsx`.
- Turn a test on or off on the website: `packages/config/src/live-tests.json`.
- What the server accepts: `packages/validation/src/index.ts`.
- Limits (concurrency, rate limit): environment variables, see `.env.example` and `apps/web/src/server/config.ts`.
- Page copy: `apps/web/src/content/` (articles, support, tools, features and about texts).

## Built for many visitors

- Tests run in a queue with a fixed number of runs per process (`WEBQA_RUNNER_CONCURRENCY`) and a cap on pages
  fetched at the same time (`WEBQA_FETCH_CONCURRENCY`), so a rush of visitors waits instead of overloading the server.
- The queue's state is the `tests` table (queued → running → done / untestable / failed). A test is claimed with a
  conditional update, so two processes never run the same one; tests left "running" by a crash are put back.
- Endpoints that fetch other websites are rate-limited per IP.
- Static pages (articles, support, tools, features) are pre-rendered at build time.
- The test archive is paged and sorted in the database with indexes; version 1's slowness came from loading and
  sorting whole tables in PHP.

Next steps for scale (not done yet): Redis + BullMQ so test runs move to separate worker processes; a shared rate
limit (Redis) once there is more than one app process; a trigram index for the archive search.

## Not finished

- No login. The admin section (`/admin`) shows sample data and is switched off in production
  (`WEBQA_ENABLE_ADMIN`); it must not go live until it has a real login.
- Contact form and "Was this helpful?" votes are not connected yet.
- Some copy is placeholder text and some testimonials are not verified (marked in `apps/web/src/content/`).
