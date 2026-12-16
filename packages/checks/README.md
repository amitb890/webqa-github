# Webqa checks (version 2)

> This package now lives in `Code/webqa-v2/packages/checks` and is used by the Next.js app. The paragraphs below were
> written for the old `Code/Backend/checks` folder (still there, unchanged, as reference); the registry is the source of truth.

## Adding a test (checklist)
1. A folder `src/<test>/` with the check (a pure function of the fetched page and the rules), its README spec and its tests.
2. `src/<test>/advice.ts` with **`present()`** (the report row), **`howToFix()`**, and **`exportData()`** (the findings for the
   PDF, Excel and CSV downloads: first field = main finding; labels the same for every result; values `string | number | null`;
   optional `tables` for lists; see `Code/webqa-v2/packages/exports/README.md`).
3. One entry in `src/registry.ts` (TypeScript refuses an entry without `exportData`).
4. The test key → check name line in `packages/config/src/live-tests.json` when it is ready to ship.
5. `npm test` from `Code/webqa-v2`: `packages/exports/src/downloads.test.ts` runs every registered check through all
   three download formats, so a missing or broken `exportData()` fails the build. Then `npm run preview -w @webqa/exports`
   and look at the PDF.
6. Add a "Downloads" section to the test's README (which columns, which are marked red).

### The "How to fix this" window (`howToFix()`)
Returns a `FixDoc` (`src/shared/advice-types.ts`); the website draws it (`apps/web/src/components/report/FixDialog.tsx`,
styles in `apps/web/src/styles/casing-modal.css`). Build it from the page's own content, in this order, as meta title
and meta description do:
* `lead`: one sentence on what is wrong ("Your meta title did not pass one rule. Here is how to fix it.").
* "What we checked": a `checklist` of every rule with its result.
* `current`: the page's text now, with `max` / `min` so the window marks the characters past the limit and draws a length bar.
* A suggestion that fixes everything it can, as a `copy` node (Copy button). Code to paste: `copy` with `code: true`.
* `steps`: one numbered step per failed rule (heading says what to do and by how much, then why, tips, an example to copy).
* `video: FIX_VIDEO` (`src/shared/fix-help.ts`). **The video is a sample** (a Google Search Central video) until Webqa's
  own is ready: change `FIX_VIDEO` in one place, or give a test its own `{ youtubeId, title }`. With a video, the window
  opens with a "Read the steps / Watch the video" switch at the top; the YouTube player (youtube-nocookie.com) loads only
  when the visitor picks Watch and presses Play.
`src/shared/fix-help.test.ts` runs every registered check on missing / empty / too long / too short / same-as pages and
checks the window has a lead, the video and something to copy.

The tests Webqa runs on a web page, written in **TypeScript on Node** (confirmed by Amit 2026-11-14).
Node 23.6 or newer runs the `.ts` files directly, so there is **no build step and no dependencies**.

```bash
cd Code/Backend/checks
npm test                                   # all automated tests (local test server, no real sites)
node preflight/cli.ts example.com          # try the preflight on real addresses
```

| Folder | Status | What it is |
|---|---|---|
| `preflight/` | Built 2026-11-14 | Runs first: can this URL be tested? Fetches the page once for all tests. Spec: `preflight/README.md` |
| `meta-title/` | Live 2026-11-14 (analysis page + `/tools/meta-title`) | The Meta Title test. Spec: `meta-title/README.md`. Try: `node meta-title/cli.ts example.com` |
| `meta-description/` | Live 2026-11-14 (analysis page + `/tools/meta-description`) | The Meta Description test. Spec: `meta-description/README.md` |
| `shared/` | | Helpers used by several tests: reading HTML (`html.ts`), title case / sentence case (`casing.ts`) |

Plan (change log, section 25): one folder per test (logic, default rules, automated tests, `README.md` spec);
every test is "fetched page + rules in, result out". The rules and defaults for all 39 tests are in
`Code/Frontend/website/src/data/test-settings.json`. The API in `Code/Backend/api/` connects this to the
website (`POST /api/preflight`, used by the Test Now forms).

`tsconfig.json` is only for editors and an optional `npx tsc` type check.
