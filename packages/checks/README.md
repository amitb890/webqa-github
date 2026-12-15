# Webqa checks (version 2)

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
