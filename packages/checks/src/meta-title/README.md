# Meta Title test: spec

**Status: approved by Amit 2026-11-14 (answers in section 9). Built, tested and live on the website 2026-11-14:
the analysis page row (`src/scripts/report-live.js`) and `/tools/meta-title` (`src/scripts/tool-tables/meta-title.js`),
through `POST /api/tests/meta-title`.**

| File | What it is |
|---|---|
| `meta-title.ts` | `metaTitle(page, rules)`, `DEFAULT_RULES`, `rulesFromSettings(settings)` (website setting ids → rules) |
| `meta-title.test.ts` | 26 automated tests (section 8, plus: defaults match the website's `test-settings.json`) |
| `cli.ts` | Try it on real sites: `node meta-title/cli.ts --casing=sentence --max=60 example.com` |
| `../shared/casing.ts` | Title case / sentence case (shared with the Open Graph and Twitter title tests later) |
| `../shared/html.ts` | Reading `<title>` / `<h1>`, entities, visible length |

One rule detail settled while coding: when the first word of a title (or of a part, in sentence case) is a skipped
word such as "SEO" or "2026", the next word is not treated as the first word: "SEO tips: How to start" and
"2026 guide to leather bags" are sentence case.

The test reads the page's meta title (`<title>` in the HTML) and checks it against the rules the visitor chose
in the settings panel (homepage "Customise" panel or the tool page's "Add Test Criteria"). Each rule passes or
fails; the test fails if any rule fails.

Same code for both places:
- **Analysis page** (`/analysis-report/w/<id>`): one URL, shown as a test row with rules, the title found, chips,
  a Google preview and an action item.
- **Tool page** (`/tools/meta-title`): up to 100 URLs, one table row per URL.

The page is fetched once by the preflight (`../preflight/`); this test only reads `page.html`. It never fetches.

## 1. Finding the title
1. Take the **first `<title>` element that is not inside `<svg>`** (an SVG's `<title>` is a picture label, not the
   page title). This is the title browsers and search engines use.
2. Decode HTML entities (`&amp;` → `&`, `&#8211;` → `–`), replace line breaks and tabs with spaces, collapse
   repeated spaces, and trim the ends. This cleaned text is "the title" for every rule below.
3. Also note **how many** `<title>` elements the page has (outside SVG).

Limit: the title is read from the HTML as the server sends it. A title that JavaScript changes after the page
loads is not seen (that needs a real browser; later).

## 2. Always checked (not a setting any more)
**The page must have a meta title, and it must not be empty.** Agreed with Amit 2026-11-14: this was the
checkbox "Every page must have a meta title tag"; it becomes a fixed rule because a page without a title must
never pass the Meta Title test.
- No `<title>` → **fail**: "Your page has no meta title tag."
- `<title>` with nothing in it (or only spaces) → **fail**: "Your page's meta title tag is empty."
- In both cases the other rules are **not** checked (there is nothing to check) and are shown as "Not checked".

Settings panel change (website, after approval): the checkbox is replaced by a fixed line,
"Every page must have a meta title tag (always checked)", in the homepage panel and on the tool page.

## 3. The rules the visitor chooses
Setting names are the ones already used in `Code/Frontend/website/src/data/test-settings.json` (and in version 1).

| Rule | Setting (default) | Passes when |
|---|---|---|
| Maximum length | `max_title_length` on, `max_title_length_val` = 65 | title length ≤ maximum |
| Minimum length | `min_title_length` off, `min_title_length_val` = **10** (was 0; Amit 2026-11-14) | title length ≥ minimum |
| Not the same as H1 | `is_title_equal_h1` on | the title is not the same text as an H1 (see below) |
| Casing | `enableTitleCasingChecks` on, then one of `title_casing_both` (default) / `title_casing_camel` (shown as **title case**) / `title_casing_sentence` | the title follows the chosen casing (see section 4) |
| Excluded words | `is_excluded_words` off, `excluded_words` = "" | not a rule: words listed here are skipped by the casing check |

**Length** is counted in characters as a person sees them (an emoji, "é" or a Japanese character counts as 1),
on the cleaned title. Version 1 counted bytes, so "Café" was 5 and Japanese titles were about 3 times too long.

**Not the same as H1:** compare the title with **every** `<h1>` on the page (their visible text, cleaned the same
way). They count as the same when they match **ignoring capital letters, extra spaces and punctuation at the
ends**. No H1 on the page → this rule passes (the H1 test reports a missing H1).

## 4. Casing
The title is split into words at spaces. **Skipped words** (never cause a casing failure):
- words in the visitor's excluded list (comma separated, case-insensitive; "Example Store" excludes both words);
- words containing a digit ("2026", "10x", "H1");
- all-capital words of 2+ letters ("SEO", "USA", "HTML");
- words with a capital inside ("iPhone", "WordPress", "eBay", "McDonald");
- separators and symbols on their own ("|", "-", "–", "—", ":", "&", "+", "/", "•").

Punctuation at the start or end of a word is ignored ("(Free)" is read as "Free", "Bags," as "Bags").

**Title case** (version 1 called it "camel casing"; **renamed on the website, Amit 2026-11-14**. The setting id
`title_casing_camel` stays, so saved settings keep working): Each Main Word Starts With A Capital.
- every checked word starts with a capital letter and has no other capitals;
- short joining words may be lowercase when they are not the first word (**agreed**): a, an, the, and, or, but,
  nor, of, in, on, at, to, for, by, with, from, as, vs, via. ("Handmade Leather Bags and Wallets" passes.)

**Sentence casing** (Only the first word starts with a capital):
- the first checked word starts with a capital; every other checked word is all lowercase;
- the title is split into parts at " | ", " - ", " – ", " — " and ": ", and each part is a sentence of its own
  (**agreed**; so "Handmade leather bags | Example store" and "SEO tips: How to start" pass).

**Either** (default): passes if title case passes **or** sentence case passes.

Both are explained for visitors in the support article `/support/title-case-and-sentence-case` (linked from a
tooltip next to "Enable Casing Checks" in the settings panel).

The detected casing is always reported as a chip: "Title case", "Sentence case" or "Neither". A title with
no checkable words (e.g. only numbers or acronyms) passes the casing rule and is reported as "Not applicable".

## 5. Warnings (do not fail the test)
- **More than one `<title>` tag:** "Your page has 2 meta title tags. Search engines use the first one; remove
  the others." Test status becomes **Warning** if everything else passed.

## 6. Result
```ts
metaTitle(page: FetchedPage, rules: MetaTitleRules) => {
  status: 'pass' | 'warn' | 'fail',
  message: string,                     // one sentence, see below
  title: string | null,                // the cleaned title; null when missing
  length: number,                      // characters, as in section 3
  casing: 'title' | 'sentence' | 'neither' | 'not-applicable' | null,
  titleCount: number,                  // <title> tags found
  rules: { id, text, status: 'pass' | 'fail' | 'not-checked', detail }[],   // one per enabled rule, in panel order
  warnings: { code, message }[],
  actions: string[],                   // what to fix, one per failed rule
}
```
This fills the analysis page row as it looks today (`src/lib/report.ts`): `found` = the title, chips = Length
and Casing, preview = Google-style snippet (title + the page's meta description), action items = `actions`.

**Messages (drafts):**
- Pass: "Your page has a meta title and it follows all your rules."
- Warning: "Your page has a meta title and it follows your rules, but there is something to check."
- Fail, missing / empty: see section 2.
- Fail, rules: "Your page has a meta title, but it does not follow 2 of your rules."

**Rule lines (drafts):**
- "Length: 72 characters. The maximum is 65." / "Length: 48 characters (maximum 65)."
- "Length: 8 characters. The minimum is 30."
- "The meta title is the same as the H1 heading: "Leather Bags"." / "The meta title is different from the H1 heading."
- "Casing: neither title case nor sentence case." / "Casing: sentence case."

**Action items (drafts):**
- "Shorten the meta title to 65 characters or fewer (now 72). Search engines cut long titles in results."
- "Lengthen the meta title to at least 30 characters (now 8)."
- "Write a meta title that is different from the H1 heading."
- "Write the meta title in title case, e.g. "Handmade Leather Bags and Wallets"."
- "Add a <title> tag to the page's <head>." / "Write text in the page's <title> tag."

**Tool page row:** URL | Meta title | Length | Casing | Result | Problems (the failed rule lines).

## Downloads (PDF, Excel, CSV)
`exportData()` in `advice.ts` lists what this test adds to the downloads (analysis report and tool page, built by
`packages/exports`; see its README). Columns, in order, for the default rules:

| Column | Value | Marked red when |
|---|---|---|
| Content | the cleaned title (empty = nothing found) | |
| Length | characters (a number) | over the maximum / under the minimum |
| Title equal to H1 | Yes / No | Yes |
| Casing | Title case / Sentence case / Neither / Not applicable | Neither |

A column is left out when its rule is switched off. The wording (message, test results, criteria, how to fix) is the
same as on the page, from `present()` and `howToFix()`. The Google preview is drawn in the PDF.

## 7. Differences from version 1 (`RunTest.php` `title()`, `Helpers.php` casing functions)
| Version 1 | Version 2 |
|---|---|
| Minimum length default 0 (checked nothing) | Default 10 |
| "Every page must have a meta title tag" was a checkbox; unticked, the other rules ran on an empty title, so a page with no title could pass | Always checked; the other rules are "Not checked" when the title is missing or empty (section 2) |
| Length in bytes (`strlen`) | Length in visible characters |
| "Title must not equal H1" was saved but **never checked** | Checked, against every H1 |
| "Camel casing": every word capitalised, so "Bags **and** Wallets" failed | Called title case; short joining words may be lowercase |
| Sentence casing: any capital after the first word failed, incl. "SEO", "Google", "iPhone", the site name | Acronyms and inner-capital words skipped; each part after " \| ", " - ", ": " is its own sentence |
| Words with brackets or symbols, e.g. "(Free)", failed casing | Punctuation at word edges ignored |
| Multiple `<title>` tags not noticed; an SVG `<title>` could be picked up by the page parser | First `<title>` outside SVG; a warning when there are several |

## 8. Automated tests to write (with the code)
Missing title; empty title; title of spaces; entities and line breaks cleaned; SVG title ignored; two titles
(warning, first one used); length in characters (é, emoji, Japanese); max and min at, below and above the limit;
min off; title equal to H1 (case and spacing differences), different from H1, equal to the second H1, no H1;
title case: "Handmade Leather Bags and Wallets" pass, "Handmade leather bags" fail; sentence: "Handmade leather bags |
Example store" pass, "Handmade Leather Bags" fail; either; casing off; excluded words; digits, acronyms,
"iPhone", "(Free)"; title with only numbers → not applicable; all rules off → pass.

## 9. Amit's answers (2026-11-14)
1. "Camel casing" → renamed **title case** on the website (settings panel, report chips, messages).
2. Short joining words may be lowercase in title case: **yes**.
3. Sentence case: each part after " | ", " - ", ": " is its own sentence: **yes**.
4. Minimum length default when ticked: **10** characters.
5. Two `<title>` tags: **warning**.
6. Title case and sentence case are explained in detail in a support article, with a tooltip in the Meta Title
   settings that describes them briefly and links to it.

Not changed yet (one test at a time): Open Graph title and Twitter title still say "camel casing"; rename them
when those tests are done.
