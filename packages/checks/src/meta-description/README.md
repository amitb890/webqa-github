# Meta Description test: spec

**Status: approved by Amit 2026-11-14 ("Approve as proposed": all five answers in section 9 are yes). Built, tested
and live on the website 2026-11-14.**

| File | What it is |
|---|---|
| `meta-description.ts` | `metaDescription(page, rules)`, `DEFAULT_RULES` (max 160 on, min 50 off, not-title off), `rulesFromSettings()` |
| `meta-description.test.ts` | 12 automated tests (section 7, settings mapping, defaults match `test-settings.json`) |
| `../shared/html.ts` | `metaTags()` (reads `<meta name="…">`), `firstParagraph()` (starting point for suggestions) |
| Website | row in `src/scripts/report-live.js` (`fillMetaDescription`), `src/scripts/meta-description-fix.js` (How to fix, action items, criteria), `src/scripts/tool-tables/meta-description.js` |

The test reads the page's meta description (`<meta name="description" content="…">`) and checks it against the
rules the visitor chose in the settings panel (homepage Test Settings or the tool page's "Add Test Criteria").
Each rule passes or fails; the test fails if any rule fails. It follows the Meta Title test (`../meta-title/`) in
everything that is the same, so the two behave alike.

Same code for:
- **Analysis page** (`/analysis-report/w/<id>`): the Meta Description row, revealed when the test ships (added to
  `src/data/live-tests.json`).
- **Tool page** (`/tools/meta-description`): up to 100 URLs, one table row per URL (the `tools-page-table` layout:
  #, URL, Content, Length (optional), Result).

The page is fetched once by the preflight (`../preflight/`); this test only reads `page.html`. It never fetches.

## 1. Finding the description
1. Every `<meta>` tag whose `name` is `description` (any capitals, any quote style), outside comments, scripts,
   templates and SVG. `og:description` and `twitter:description` are **not** the meta description (they have their
   own tests).
2. The first one is used (as search engines do). Its `content` is decoded (`&amp;` → `&`), line breaks and repeated
   spaces are cleaned, and the ends trimmed: this is "the description".
3. Note how many there are.

Limit (as for the title): read from the HTML the server sends; a description set later by JavaScript is not seen.

## 2. Always checked
**The page must have a meta description, and it must not be empty.** Proposal: as agreed for the title, the checkbox
"Every page must have a meta description tag" becomes a fixed rule ("Always checked"), so a page without a description
can never pass.
- No tag → **fail**: "Your page has no meta description tag."
- A tag with no `content`, or only spaces → **fail**: "Your page's meta description tag is empty."
- The other rules are then "Not checked".

## 3. The rules the visitor chooses
Setting ids as in `Code/Frontend/website/src/data/test-settings.json` (and version 1).

| Rule | Setting (default) | Passes when |
|---|---|---|
| Maximum length | `max_desc_length` on, `max_desc_length_val` = 160 | length ≤ maximum |
| Minimum length | `min_desc_length` off, `min_desc_length_val` = 0 → **proposal: 50** | length ≥ minimum |

Length is counted in visible characters, like the title (version 1 counted bytes).

**Proposal, new optional rule (question 4):** "Meta description must not be the same as the meta title" (off by
default): a description that only repeats the title tells searchers nothing new.

## 4. Warnings (do not fail the test)
- **More than one meta description tag:** "Your page has 2 meta description tags. Search engines use the first one;
  remove the others." Status **Warning** if everything else passed.

## 5. Result
```ts
metaDescription(page, rules) => {
  status: 'pass' | 'warn' | 'fail',
  message: string,
  description: string | null,          // cleaned; null when there is no tag
  length: number,
  tagCount: number,
  title: string | null,                // the page's meta title, for the Google preview and the "same as title" rule
  rules: { id, status: 'pass' | 'fail' | 'not-checked', text }[],  // 'present', 'max-length', 'min-length' (+ 'not-title')
  warnings: { code, message }[],
}
```
Wording follows the Meta Title test as Amit approved it:
- "Your page has a meta description tag, but it did not pass one of the rules chosen for this test."
- "Your page has a meta description tag and it passed all the rules chosen for this test."
- "The meta description is 214 characters long. The maximum allowed is 160." / "…long, within the maximum of 160."

**Analysis page row** (same layout as Meta Title): message; "Meta description content" box; Length chip; the Google
search preview on the right (the same Google look; here the description is the part that matters, cut after two lines
where Google cuts it); "Test results" and "Chosen acceptance criteria" panels; "How to fix this" when it fails; action
items as bullets with examples made from the page's own description.

**How to fix this / action items (rule-based, no AI, like Meta Title):**
- Too long: a shorter version cut at the end of a sentence where possible, else at a whole word, within the maximum.
- Too short: say what the page offers and why to click; no automatic example unless the page has a first paragraph
  long enough to suggest (its first sentences, within the maximum).
- Missing / empty: the tag to add, with the page's first paragraph as a starting point when there is one.
- Same as title (if that rule is added): explain the difference, suggest the first paragraph as a starting point.

**Tool page row:** #, URL, Content (the description; why it failed in small red text under it, and "How to fix
this"), Length (when a length rule is ticked), Result.

## Downloads (PDF, Excel, CSV)
`exportData()` in `advice.ts` lists what this test adds to the downloads (analysis report and tool page, built by
`packages/exports`; see its README). Columns, in order, for the default rules:

| Column | Value | Marked red when |
|---|---|---|
| Content | the cleaned description (empty = nothing found) | |
| Length | characters (a number) | over the maximum / under the minimum |
| Same as meta title | Yes / No (only when that rule is on) | Yes |

A column is left out when its rule is switched off. The wording is the same as on the page, from `present()` and
`howToFix()`. The Google preview is drawn in the PDF.

## 6. Differences from version 1 (`RunTest.php` `description()`)
| Version 1 | Version 2 |
|---|---|
| "Must have a meta description" was a checkbox; unticked, a page without one could pass | Always checked (proposal) |
| Length in bytes (`strlen`) | Visible characters |
| Minimum default 0 (checked nothing) | Proposal: 50 |
| Several description tags not noticed | First one used, warning |
| No Google preview of the description | Google preview, as on Meta Title |

## 7. Automated tests to write (with the code)
Missing tag; `content` missing; empty / spaces; entities and line breaks; `NAME="Description"` and single quotes;
`og:description` ignored; tag inside a comment / script ignored; two tags (warning, first used); length in visible
characters (é, emoji, Japanese); max and min at, below and above the limit; rules off; settings mapping; defaults
match `test-settings.json`; (if added) same as title.

## 8. Website changes when it ships
`test-settings.json`: fixed "must have" rule, minimum default (question 2), new rule if agreed; API endpoint
`POST /api/tests/meta-description`; analysis row (`report-live.js`, snippet shared with Meta Title); tool page table
`src/scripts/tool-tables/meta-description.js`; add `"description": "meta-description"` to `src/data/live-tests.json`
(this reveals it in the Test Settings panel, the loader, the analysis page and its tool page).

## 9. Amit's answers (2026-11-14: "Approve as proposed")
1. "Every page must have a meta description tag" is a fixed, always-checked rule: **yes**.
2. Minimum length default when ticked: **50** characters.
3. Two meta description tags: **warning**.
4. New optional rule "Meta description must not be the same as the meta title" (`is_desc_equal_title`, off by default): **yes**.
5. Google preview in the Meta Description row: **yes** (same look as Meta Title).
