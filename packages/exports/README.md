# @webqa/exports: PDF, Excel and CSV downloads

Built 2026-12-15. Turns a result into a **PDF**, an **Excel (.xlsx)** file or a **CSV** file. It serves two places:

| Where | Address of the file | Document |
|---|---|---|
| The analysis report (`/analysis-report/w/<id>`), three download buttons | `GET /api/tests/<id>/export?format=pdf\|xlsx\|csv` | `AnalysisDocument`: one page, every test, a health score |
| A tool page after Test Now, and a saved result (`/tools/<slug>/archive/<id>`), three buttons above the table | `GET /api/tool-runs/<id>/export?format=pdf\|xlsx\|csv` | `ToolDocument`: one test, many URLs |

> **The rule that matters: every test is in the downloads automatically.** A new test needs **one function**,
> `exportData()` (see "Adding a test" below), and nothing in this package, the API routes or the buttons. A test in
> `downloads.test.ts` runs every check in the registry through all three formats, so a test with a missing or broken
> `exportData()` fails `npm test`.

## What the files contain

**Analysis report** (`webqa-report-<site>-<test id>.<ext>`)

| Format | Contents |
|---|---|
| PDF (A4, portrait) | Amit's design (`Design/pdf-report/sample.pdf`, 2026-12-17). Page 1: cover (title, tested URL, date, link to the online report, "Prepared by" + logo). Page 2: summary (URL, date, a short text summary, one "Test results" table per category). Then one page per test: a light blue band with its name and result, the main finding, the Google preview (title/description tests), one rules table (rule, what we check, what we found, result), how to fix. Last: "About this report". Footer on every page but the cover: report name, page number, site and date. |
| Excel | Sheets **Summary** (score, counts, categories), **Results** (one block per test, as on webqa.co: its name, a label and value per finding, issues, any list-shaped findings, the result in colour), **Action items**, **Criteria**. Print-ready. |
| CSV | One table, one line per test: `#`, Category, Test, Content, Length, Details, Result, Message, Issues, What to fix, Page URL. The first field of `exportData()` is Content, a field labelled "Length" gets its own column, the others go in Details. Several items in a cell are separated by ` \| `; no cell holds a line break. List-shaped findings follow below, each under its own heading. UTF-8 with BOM so Excel reads accents and Arabic. |

**Tool run** (`webqa-<tool>-<site or N-urls>-<date>.<ext>`)

| Format | Contents |
|---|---|
| PDF (A4, landscape) | Summary, the criteria the run used, a table with one row per URL (the check's own columns), then "What to fix": a card per URL that did not pass (full card for one URL; compact for several). The table header repeats on every page. |
| Excel | **Summary** (counts, pass rate, criteria), **Results** (one row per URL: `#`, URL, Redirected from, the check's columns, Result, Summary, Issues, Action items), **Action items**, plus list sheets. |
| CSV | The **Results** sheet, with ` \| ` between several items in a cell instead of line breaks. |

Unlike the table's old built-in export (which only saved the columns and rows on screen), these files always hold
**every URL and every finding**, plus the action items. The table's own CSV / Excel buttons remain only as a fallback for
a run that could not be saved (then there is no id to download from, and no PDF button).

## How it is built

```
analysis report (ReportData)   tool run (saved in tool_runs)
        │  analysisDocument()          │  toolDocument()            src/build.ts
        ▼                              ▼
     ExportDocument  (src/model.ts: plain data, no layout, nothing test-specific)
        │
        ├── tabular()  → one flat table                              src/tabular.ts
        │        ├── CSV   = that table                              src/csv.ts
        │        └── XLSX  = that table, styled, + other sheets      src/xlsx.ts   (exceljs)
        └── PDF  (React elements)                                    src/pdf/*     (@react-pdf/renderer)
```

* Each check already describes one result for the screen with `present()` (message, test results, criteria,
  actions). `exportCheck()` combines that with the check's `exportData()` (labelled findings) into an `ExportCheck`.
  That is all a renderer ever sees, so **no renderer knows about any particular test**.
* CSV and the Excel "Results" sheet come from the same `tabular()` function, so they can never disagree.
* The PDF is built with `@react-pdf/renderer` (pure JavaScript, no browser or Chromium), so it runs inside the Next.js
  server and in plain Node tests.
* `renderExport(doc, format)` in `src/index.ts` is the one entry point; it returns `{ body, contentType, fileName }`.
  The PDF code is loaded only when a PDF is asked for.

Files: `model.ts` (types), `build.ts`, `tabular.ts`, `csv.ts`, `xlsx.ts`, `format.ts` (dates, file names),
`pdf/theme.ts` (colours and sizes), `pdf/components.tsx` (building blocks), `pdf/analysis.tsx`, `pdf/tool.tsx`,
`pdf/render.tsx`, `pdf/fonts.ts`, `pdf/text.ts`, `testing.ts` (sample documents for tests and previews).

## Adding a test (what the next developer or agent must do)

When you add a check to `packages/checks/src/registry.ts` (see `packages/checks/README.md`), also write its
`exportData(output, rules)` in the check's `advice.ts`, and add it to the registry entry. TypeScript refuses an entry
without it. Nothing else.

```ts
export function exportData(t: MetaTitleOutput, rules: MetaTitleRules): ExportData {
  const fields: ExportField[] = [{ label: 'Content', value: t.title ?? '' }];          // 1st field = the main finding
  if (rules.maxLength.on || rules.minLength.on) {
    fields.push({ label: 'Length', value: t.title ? t.length : null,                   // number stays a number in Excel
                  status: failedLength ? 'fail' : undefined });                       // drawn red in Excel and the PDF
  }
  return { fields };                                                                   // plus optional `tables`
}
```

Conventions (all checked by `downloads.test.ts`):

1. **The first field is the main finding** (the title, the canonical URL, the status code, ...). It gets the big box in
   the PDF and the first column after the URL.
2. **Labels are column headings.** Keep them short ("Length", "Casing"). They may depend on the *rules* (a column that is
   switched off is left out) but **never on the result**: every URL of a run uses the same rules, so every result of a
   check must have the same labels in the same order. Use `value: null` for "not applicable".
3. **Values are `string | number | null`.** Plain data, no HTML, no pre-formatted units ("54", not "54 chars"). `null` or
   `''` is an empty cell.
4. `status: 'fail'` on a field marks the finding that made the test fail (shown red). Leave it off otherwise.
5. A finding that is a **list** (every broken link, every image) goes in `tables`:
   `{ title: 'Broken links', columns: ['URL', 'Status'], rows: [[...], ...] }`. It becomes a table in the PDF card and its
   part of the test's block in an analysis report's Excel sheet, or its own sheet for a tool run (sheet names are made safe and unique automatically). Hundreds of rows are fine.
6. The wording (message, test results, acceptance criteria, how to fix) is **not** written again: it comes from
   `present()` and is the same text as on the web page. If you improve that wording, the files improve too, including
   for old reports (they are built when downloaded, from the stored result).

The analysis page, the tool page, the loader, the API and the three buttons already read the registry, so the test also
appears in the analysis report's PDF / Excel / CSV and its tool page's downloads as soon as it is in `live-tests.json`.
For a **tool page** you still write its results table definition (`apps/web/src/components/tools/tables/`) as before,
since that is the on-screen table; the files do not use it.

### Checklist for a new test (copy into your plan)
- [ ] `exportData()` written, registered in `registry.ts`
- [ ] `npm test -w @webqa/exports` passes (it covers the new check automatically)
- [ ] `npm run preview -w @webqa/exports`, open `.preview/` and look at the PDF and Excel of a passing and a failing page
- [ ] If the test has a Google-style preview, `present()` returns a `snippet` (the PDF shows it)
- [ ] Mention it in the test's README under "Downloads"

## Changing the look

* Colours, spacing, font sizes: `src/pdf/theme.ts` (the colours are the website's). Health bands come from
  `packages/config/src/health.ts`, shared with the dial on the page.
* A new piece of the PDF (a new block in every test's card): `src/pdf/components.tsx`, `CheckCard`.
* A new column: `src/tabular.ts` (the CSV files, and a tool run's Excel sheet). The blocks of an analysis report's Excel
  sheet: `resultBlock()` in `src/xlsx.ts`.
* A new format: add it to `FORMATS` in `model.ts`, a renderer, and a case in `renderExport()`. The API routes and
  `downloads.test.ts` pick it up.

Look at the result while you work:

```bash
npm run preview -w @webqa/exports            # writes .preview/*.pdf|xlsx|csv for sample pages (git-ignored)
npm run preview -w @webqa/exports -- tool    # only the tool-run samples
# PDF -> PNG to look at (any PDF viewer works; this needs PyMuPDF: python3 -m venv .data/pyvenv && .data/pyvenv/bin/pip install pymupdf)
.data/pyvenv/bin/python packages/exports/scripts/pdf-to-png.py packages/exports/.preview/analysis-broken.pdf
```

The sample pages (`src/testing.ts`) include a page with a very long URL, an over-long title, Arabic text, and emoji +
Japanese. They run through the real checks, so a new check shows up in them.

## Fonts, logo and what the PDF cannot show

* The PDF carries **Inter** (Latin, Latin Extended, Cyrillic, Greek, Vietnamese) and **Noto Sans Arabic**, both open
  licence (OFL). Circular Std (the website's font) is a commercial font and is not embedded; Inter is the closest
  free match, and the tools table already uses it.
* The fonts and the logo are stored as base64 in `src/pdf/assets.generated.ts` (about 730 KB), because font files read from
  disk do not survive Next.js bundling. After changing fonts or the logo (`apps/web/public/images/webQA_logo.png`) run
  `npm run assets -w @webqa/exports` and commit the generated file.
* **Not shown in the PDF:** Chinese / Japanese / Korean, Hebrew, Thai, Devanagari and other scripts without an embedded
  font appear as `?`, and emoji are removed. **Excel and CSV keep every character.** To add a script: add its
  `@fontsource/noto-sans-*` package to `scripts/build-assets.ts`, to `FONT_FAMILIES`, and to the `UNSUPPORTED` pattern in
  `src/pdf/text.ts`. CJK fonts are several MB each.
* The logo is a PNG from the website; a vector (SVG) logo would be sharper at large sizes. Ask the designer.
* Times are shown in **UTC** (the server does not know the reader's time zone).

## Limits and safety

* **CSV / Excel formula injection:** a page title such as `=HYPERLINK(...)` would run as a formula in a spreadsheet. CSV
  cells starting with `= + - @` or a tab / carriage return get a leading `'` (the OWASP advice); Excel strings are stored as text, never
  as formulas (`csvCell()`, tested in `format.test.ts`).
* **Rate limit and load:** `WEBQA_EXPORT_RATE_LIMIT_PER_MINUTE` (default 20 per visitor) and
  `WEBQA_EXPORT_CONCURRENCY` (default 2 files built at once per process; others wait, more than 25 waiting answers 503).
  A PDF of one URL takes about 50 to 300 ms.
* **PDF size caps** (the Excel and CSV files always hold everything): a tool run's PDF table shows the first 500 URLs and
  cards for the first 60 URLs that need fixing, with a note saying so (`MAX_TABLE_ROWS`, `MAX_DETAIL_CARDS` in
  `pdf/tool.tsx`).
* Only **finished** tests can be downloaded (a running test answers 409). Files are never cached (`no-store`); they are
  built on request from the stored result, so wording improvements reach old reports.
* A file name only has letters, digits, dots and dashes.

## Gotchas found while building (do not remove these workarounds without testing)

* `@react-pdf/renderer` 4.9: a fixed footer whose `render` text ("Page X of Y") sits in an auto-sized view crashes
  ("unsupported number") on documents of about six pages. `Footer` in `components.tsx` gives the boxes fixed
  sizes. `downloads.test.ts` renders a 700-URL run to catch a regression.
* A `render` text (the page number) with a `lineHeight` is silently not drawn. Keep `lineHeight` off it (`Footer` in
  `components.tsx` and in `pdf/analysis.tsx`). Before 2026-12-19 this hid "Page X of Y" in every PDF.
* A zero-width space is **not** a line-break point in react-pdf. Long URLs wrap through the hyphenation callback in
  `pdf/fonts.ts` (breaks after `/ ? & = # - _ .` without adding a hyphen).
* A card (`CheckCard`) is kept whole on one page; only a card with a list table may split. A category title is bound to
  its first card so a title is never alone at the bottom of a page (`pdf/analysis.tsx`).
* `minPresenceAhead` did not reliably keep titles with their content inside nested views, hence the grouping above.

## Tests

`npm test -w @webqa/exports` (about 20 s):

* `downloads.test.ts`: **every check in the registry** × five sample pages (good, broken, too long, Arabic, emoji/CJK) plus an
  empty page and garbage HTML: labels identical across results, plain values, and all three formats for the analysis
  report and for tool runs (including one untestable URL, a single URL, 700 URLs, and a 60-test report). PDFs start with
  `%PDF-` and end with `%%EOF`; Excel files are opened again with exceljs and checked; CSV has its BOM.
* `format.test.ts`: CSV escaping and formula protection, file names, PDF text clean-up.

## Where it is connected

| File | Role |
|---|---|
| `packages/checks/src/*/advice.ts` | `present()` also returns `rows` (the PDF's rules table) and `summary` (the line in the PDF's summary table). Optional: without them the PDF builds the table from the "Test results" lines. |
| `apps/web/src/lib/report.ts` | `ReportRow.exportData` (what the analysis report passes in) |
| `apps/web/src/server/exports.ts` | shared route logic: format check, rate limit, concurrency, headers |
| `apps/web/src/app/api/tests/[id]/export/route.ts` | analysis report download |
| `apps/web/src/app/api/tool-runs/[id]/export/route.ts` | saved tool run download |
| `apps/web/src/lib/client/download.ts` | browser helper: fetch, show "Preparing...", save with the server's file name |
| `apps/web/src/components/report/ReportView.tsx` | the three buttons on the report |
| `apps/web/public/tools-table/js/tools-page-table.js` | the table's buttons (`downloads` option; PDF button) |
| `apps/web/src/components/tools/results.tsx` | passes the saved run's id to the table |
| `apps/web/next.config.ts`, `Dockerfile` | `@webqa/exports` in `transpilePackages`; package file copied for `npm ci` |
| `.env.example` | `WEBQA_EXPORT_CONCURRENCY`, `WEBQA_EXPORT_RATE_LIMIT_PER_MINUTE` |
| `apps/web/src/content/support/download-your-results.json` | the help article for visitors (keep in step with this README) |

## Open points
* Accounts: when projects exist, project-level exports (all URLs of a project) should reuse `ToolDocument`.
* A scheduled / emailed report is not built.
* White-label (client logo and colours) would only need `theme.ts` and a logo argument.
