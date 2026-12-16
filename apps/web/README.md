# @webqa/web

The Webqa website (and, later, the signed-in web app): Next.js 16 App Router, React 19, Tailwind CSS 4.
Run it from the workspace root with `npm run dev` (port 3000). See `../../README.md` for set-up.

> This Next.js version differs from older ones: `params` and `searchParams` are Promises, `proxy.ts` replaces
> middleware, and route types are generated (`npx next typegen`). Docs: `node_modules/next/dist/docs/`.

## Layout of `src/`

| Folder | Contents |
|---|---|
| `app/(site)/` | Public pages, sharing the header and footer (`components/layout/SiteChrome.tsx`). One folder per address. |
| `app/admin/` | Admin section: `(panel)/` pages with the sidebar, `(auth)/` login and logged-out. **Sample data, no real login**; `proxy.ts` and `admin/layout.tsx` answer 404 in production unless `WEBQA_ENABLE_ADMIN=1`. |
| `app/api/` | API routes: `tests` (start, list, progress), `preflight`, `tools/[check]`, `discovery` (local only), `health`, and the downloads: `tests/[id]/export` and `tool-runs/[id]/export` (`?format=pdf|xlsx|csv`, built by `@webqa/exports`). |
| `app/sitemap.ts`, `app/robots.ts` | `/sitemap.xml` and `/robots.txt`. |
| `components/` | React components, one folder per area (`layout`, `report`, `tools`, `articles`, `support`, `admin`, …); shared bits in `ui/`. Files marked `'use client'` run in the browser; the rest render on the server only. |
| `content/` | Page copy as JSON / TS: articles, support articles, tool articles, feature and about texts, admin sample lists. |
| `lib/` | Helpers used by pages: metadata (`seo.ts`), site constants (`site.ts`), content loaders (`articles.ts`, `support.ts`, `tool-articles.ts`), report building (`report.ts`), `client/` (browser-only helpers). |
| `server/` | Server-only code: settings from env (`config.ts`), the test runner/queue (`runner.ts`), starting tests (`tests-service.ts`), rate limiting, fetch limits, URL discovery jobs. |
| `styles/` | `global.css` (brand tokens, buttons, cards) and section styles (`admin.css`). |
| `instrumentation.ts` | Starts the test runner when the server starts. |
| `proxy.ts` | Hides `/admin` in production. Later: the login check. |

## Conventions

- Rules and limits live in `@webqa/config` (JSON) and env variables, never inside components.
- Everything coming from a visitor is checked with a schema from `@webqa/validation` before use.
- Pages talk to the database only through `@webqa/db` repository functions, never with raw queries.
- `TODO backend:` comments mark what is not connected yet (contact form, votes, admin actions).
- Downloads (PDF, Excel, CSV): the routes only load the stored result and call `@webqa/exports` (shared logic in `server/exports.ts`); what goes into the files is decided by each test's `exportData()` in `packages/checks`, never in the app. See `packages/exports/README.md`.
- After adding pictures to `public/images/`, run `npm run images -w @webqa/web` to update their sizes.
