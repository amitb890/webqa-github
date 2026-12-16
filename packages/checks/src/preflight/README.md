# Preflight: can this URL be tested?

`checkTestable(url)` runs **before any test**. It fetches the page once and decides whether it can be
tested. If yes, it hands the fetched page to the tests (nobody fetches it again). If no, it returns a
short message for the visitor, e.g. *"This URL returned a 404 (Not Found) and cannot be tested."*

Agreed with Amit on 2026-11-14 (plan, then build). Messages are drafts; Amit reviews them after this
first build. Wording lives in `messages.ts` only.

## Files
| File | What it does |
|---|---|
| `preflight.ts` | `checkTestable()`: the steps below, redirects, retries, the result |
| `address.ts` | Tidies the address (adds `https://`), refuses invalid, non-web and private addresses |
| `net.ts` | One careful HTTP(S) request: private-address check at DNS time, timeouts, size cap, decompression, error codes |
| `detect.ts` | Checks on a successful page: web page or file, empty page, security-check page, soft 404, login redirect |
| `messages.ts` | Every message and warning the visitor sees, and the status-code names |
| `cli.ts` | Try it on real addresses: `node preflight/cli.ts example.com https://example.com/x` |
| `preflight.test.ts` | Automated tests against a local server (`npm test`) |
| `fixtures/` | Self-signed certificate for the SSL test. Test-only, never used on a real server. |

## Steps
1. **Address** (`address.ts`, no network)
   - Trims it, adds `https://` when there is no scheme, drops `#fragments`, max 2,048 characters.
   - **Copy-paste leftovers removed:** zero-width spaces, BOM, soft hyphens, quotes or `<>`/`()`/`[]` around
     the address, a trailing comma or semicolon.
   - **Scheme typos repaired:** `https//`, `https:/`, `https:///`, `https;//`, `htps://`, `htp://`,
     `https://https://` → `https://` (or `http://`).
   - **Refused with their own message:** several addresses at once (`multiple-urls`), an email address
     (`email-address`), a host that breaks the DNS rules (`invalid-host`: empty part, part over 63
     characters, name over 253, characters a domain cannot have, a hyphen at either end, a top-level
     domain that is not letters or `xn--`), ports browsers refuse for web pages (`port-not-allowed`:
     25 SMTP, 22 SSH, IRC, etc., the Fetch standard's "bad ports").
   - Only `http` and `https`. No `user:password@` in the address.
   - Host must be a public name with a dot, or a public IP. Non-English names (`münchen.de`) and
     underscores in subdomains are accepted.
   - **Refused as private:** `localhost`, `*.local`, `*.internal`, `*.lan`, `intranet`, loopback,
     10.x, 172.16–31.x, 192.168.x, 100.64–127.x, 169.254.x (incl. the cloud metadata address),
     0.x, multicast/reserved, IPv6 `::1`, `fc00::/7`, `fe80::/10`, IPv4-mapped forms of all of these.
     Reason: our server fetches whatever people type, so it must not be usable to reach our own network.
2. **DNS** (`net.ts`): the domain is looked up; if it does not exist → `dns-not-found`. If **every**
   address it points to is private → `private-address` (checked on every request, so a public name
   cannot point us inside, even after a redirect).
3. **Request** (`net.ts`): `GET`, user agent `Mozilla/5.0 (compatible; WebQA/2.0; +https://webqa.co)`,
   accepts gzip / deflate / brotli. **Timeouts:** 10 s to connect, 30 s in total. **Size cap:** 10 MB,
   before and after decompression. A new connection for every request.
4. **Redirects** (`preflight.ts`): followed one hop at a time (301, 302, 303, 307, 308, and 300 with a
   Location), **up to 10**. Every hop is recorded (`redirects`) for the HTTP Status and Canonical tests.
   Each target goes through step 1 again. Stops on: a loop, an 11th hop, no Location, a target that is
   not a web address or is private.
   **Meta refresh** (`<meta http-equiv="refresh" content="0; url=…">`, wait of 5 s or less, not inside
   `<noscript>`, not pointing at the page itself) counts as a redirect too: it is followed with the same
   checks and recorded as a hop with `via: 'meta-refresh'`, plus a `meta-refresh` warning.
   **The page tested is the final one**: `http://problogger.net` is tested, saved and shown as
   `https://problogger.com/` (the report adds "Redirected from http://problogger.net/").
   **Fallbacks for the address as typed** (not for redirect targets): typed without a scheme and https
   refuses, resets or fails the TLS handshake → the `http://` page is tested (`http-fallback` warning);
   the bare domain does not exist → `www.` + domain is tried.
5. **One retry**, after 2 s, for: timeouts, dropped connections, a failed DNS lookup (not "does not
   exist"), and status 502, 503, 504. The second answer is final.
6. **Certificate** (agreed with Amit): if the HTTPS certificate is not valid (expired, self-signed, wrong
   domain, untrusted, revoked), the page is fetched again without checking it and **is tested**, with
   an `ssl-invalid` warning. `page.certificateValid` is `false`; the SSL test reports the problem.
   If no secure connection can be made at all → `tls-error` (not testable).
7. **Security-check pages** are looked for before the status, because they come with 200, 403 or 503:
   Cloudflare (`cf-mitigated: challenge`, challenge-platform script, "Just a moment..." title with a
   Cloudflare header), Imperva/Incapsula, Sucuri, Akamai "Access Denied", DataDome, PerimeterX, AWS WAF,
   Vercel. → `blocked`. Matched by the service's own headers and markers, so a normal page that only
   mentions Cloudflare is not caught.
8. **Status code** of the final answer: 2xx goes on; everything else is not testable (`http-status`)
   with a message per code (table below). 204 and 205 → `no-content`.
9. **Content:**
   - Must be a web page: `text/html` or `application/xhtml+xml`. No or a generic content type → the
     start of the body is checked for HTML. Otherwise `not-html`, naming the type: *"This URL is a PDF
     file / an image / a JSON file…, not a web page"*.
   - **Empty page** → `empty-page`: no title, no `<meta>`, no script, no visible text. A page drawn by
     JavaScript (empty `<div id="root">` + scripts) is **not** empty and is tested.
   - **Login redirect** (agreed with Amit: not testable) → `login-required`, when we were redirected and
     the final address looks like a login address (`/login`, `/signin`, `/auth`, `/wp-login.php`,
     `?redirect_to=`, `?next=`, …) or is a short page (under 1,500 characters of text) with a password
     box. Not when the visitor typed the login page itself, and not for a full page that merely has a
     login box in its header.
   - **Soft 404** (agreed with Amit: tested, with a warning) → `soft-404` warning when the title or the
     first heading says 404 / page not found / does not exist / no longer available (also German,
     Spanish, French, Italian, Dutch).
10. **Warnings** (tested anyway): `ssl-invalid`, `soft-404`, `insecure-redirect` (an https address ends
    on an http page), `meta-refresh`, `http-fallback`.
11. Not blockers, on purpose: `noindex`, robots.txt rules, missing title, slow pages. These are what the
    tests report on.

## Status-code messages (drafts)
Format: *"This URL returned a {code} ({name}) and cannot be tested."* + an extra sentence for some codes.
When the problem is on the page the URL redirected to, the message starts with
*"This URL redirects to {final address}."*

| Code | Extra sentence |
|---|---|
| 401 | The page needs a login. |
| 403 | The website refused access to the page. Some websites block automated checks. |
| 404 | The page does not exist. |
| 405, 406 | The server refused this kind of request. |
| 408 | The server took too long to answer. |
| 410 | The page has been removed permanently. |
| 429 | The website received too many requests. Please try again later. |
| 451 | The page is not available for legal reasons. |
| 500 | The website had an internal error. |
| 502 | A server between us and the website gave an invalid answer. |
| 503 | The website is temporarily unavailable, possibly for maintenance. (+ "It asks to try again in N minutes." from `Retry-After`) |
| 504 | A server between us and the website did not answer in time. |
| 520–526, 530 | Cloudflare-specific sentences (could not reach / connect to / find the website, etc.) |
| other 4xx | The website did not return the page. |
| other 5xx | The website had a server error. |
| anything else (e.g. 999) | (no extra sentence) |

Other reasons and their messages are in `messages.ts` (`reasonMessage`, `warningMessage`).

## Result
```ts
// Testable
{ testable: true, message: null, warnings: [{ code: 'ssl-invalid' | 'soft-404' | 'insecure-redirect' | 'meta-refresh' | 'http-fallback', message, detail? }],
  page: { requestedUrl, finalUrl, status, statusText, headers, contentType, html, bytes,
          redirects: [{ url, status, location }], ip, certificateValid: true | false | null, timeMs } }

// Not testable
{ testable: false, reason, message, detail?, requestedUrl, finalUrl?, status?, redirects, timeMs }
```
`reason` is one of: `invalid-url`, `unsupported-scheme`, `private-address`, `multiple-urls`, `email-address`,
`invalid-host`, `port-not-allowed`, `dns-not-found`, `dns-failed`,
`connection-refused`, `connection-reset`, `unreachable`, `timeout`, `tls-error`, `too-large`, `bad-response`,
`redirect-loop`, `too-many-redirects`, `redirect-without-location`, `redirect-not-allowed`, `http-status`,
`no-content`, `not-html`, `empty-page`, `blocked`, `login-required`. `detail` is technical (for logs and
the admin), not for the visitor.

**Agreed with Amit:** a URL that cannot be tested gets **no test id** and does **not** appear in Previous Tests.

## Differences from version 1
Version 1 (`RunTest.php`) fetched the page with Goutte (redirects followed), stored the status code and
then ran every test anyway; the HTTP Status Code test failed when the code was not in the accepted list.
It ignored certificate errors (`CURLOPT_SSL_VERIFYPEER false`) and detected Cloudflare challenges only
inside the Open Graph test. Version 2 stops before testing when the page cannot be tested, explains why,
and records certificate problems as a warning instead of ignoring them.

## Not done yet
- Not connected to the website: the "Test Now" forms, the loader and the tool pages do not call it yet
  (needs `Code/Backend/api/`, the next step).
- Pages that redirect with JavaScript only are tested as they are (no browser runs their scripts).
- Login and soft-404 detection are pattern-based (English plus a few languages) and can miss cases.
