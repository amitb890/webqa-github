// Step 1 of the preflight: tidy up the address the visitor typed and refuse addresses we must not fetch.
// Also used for every redirect target and every DNS answer, so a public address cannot redirect or
// resolve to our own network (protection against server-side request forgery).
import net from 'node:net';

export const MAX_URL_LENGTH = 2048;

export type AddressProblem =
  | 'invalid-url' | 'unsupported-scheme' | 'private-address'
  | 'multiple-urls' // "a.com b.com": the form takes one address
  | 'email-address' // "info@example.com"
  | 'invalid-host' // "exa_mple..com", "example.c0m", a label over 63 characters
  | 'port-not-allowed'; // ports browsers refuse for web pages (SMTP, SSH, ...)

/**
 * Ports browsers refuse to fetch web pages from (the Fetch standard's "bad ports"), so they cannot be pages
 * a visitor sees, and fetching them could be used to poke at mail, SSH or other services.
 */
export const BAD_PORTS = new Set([
  0, 1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79, 87, 95, 101, 102, 103, 104, 109, 110,
  111, 113, 115, 117, 119, 123, 135, 137, 139, 143, 161, 179, 389, 427, 465, 512, 513, 514, 515, 526, 530, 531, 532, 540,
  548, 554, 556, 563, 587, 601, 636, 989, 990, 993, 995, 1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000,
  6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080,
]);

/** Characters that come along when an address is copied from a document or chat: zero-width spaces, BOM, soft hyphen. */
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF\u00AD]/g;
/** Quotes or brackets around the whole address: "https://example.com", <https://example.com>, (example.com). */
const WRAPPED = /^(["'\u201C\u201D\u2018\u2019`<(\[])([\s\S]*)(["'\u201C\u201D\u2018\u2019`>)\]])$/;

/**
 * Repairs the usual typos in the scheme, so the visitor is not refused for them:
 * "https//x.com", "https:/x.com", "https:///x.com", "https;//x.com", "htps://x.com", "https://https://x.com".
 */
export function repairScheme(text: string): string {
  let t = text;
  t = t.replace(/^(?:https?:\/\/)+(?=https?:\/\/)/i, ''); // doubled scheme: keep the last one
  t = t.replace(/^(?:htps|htttps|hhttps|httsp|htpps|httpss)(?=:|\/\/)/i, 'https');
  t = t.replace(/^(?:htp|htttp|hhttp|httpp)(?=:|\/\/)/i, 'http');
  t = t.replace(/^(https?)(?:[:;]\/{1,}|\/{2,}|:\\{1,2})/i, (_m, s: string) => `${s.toLowerCase()}://`);
  return t;
}

export type Normalised = { url: URL; typedScheme: boolean } | { problem: AddressProblem; detail: string };

/**
 * Tidies what the visitor typed, adds https:// when there is no scheme, then parses and checks it.
 * Returns the URL (and whether a scheme was typed) or the reason it is refused.
 * `allowPrivate` is only for the automated tests, which run against a local server on 127.0.0.1.
 */
export function normaliseUrl(input: string, allowPrivate = false): Normalised {
  let text = String(input ?? '').replace(INVISIBLE, '').trim();
  // Quotes/brackets around it and a trailing comma or semicolon from a sentence, in any order: "example.com",
  for (let before = ''; before !== text;) {
    before = text;
    text = text.replace(/[,;]+$/, '').trim();
    const m = text.match(WRAPPED);
    if (m) text = m[2].trim();
  }
  if (!text) return { problem: 'invalid-url', detail: 'empty' };
  if (text.length > MAX_URL_LENGTH) return { problem: 'invalid-url', detail: `longer than ${MAX_URL_LENGTH} characters` };
  // Several addresses pasted at once ("a.com b.com" or one per line).
  const parts = text.split(/\s+/);
  if (parts.length > 1 && parts.filter((p) => /:\/\/|^www\.|\.[a-z]{2,}(\/|$)/i.test(p)).length > 1) return { problem: 'multiple-urls', detail: `${parts.length} parts` };
  text = repairScheme(text);
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[^/:]+:\d+(\/|$)/.test(text);
  // An email address typed instead of a web address.
  if (!hasScheme && /^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(text)) return { problem: 'email-address', detail: text };
  // "example.com/page" or "//example.com" -> https://example.com/page
  if (text.startsWith('//')) text = 'https:' + text;
  else if (!hasScheme) text = 'https://' + text;

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { problem: 'invalid-url', detail: 'not a valid address' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { problem: 'unsupported-scheme', detail: url.protocol.replace(':', '') };
  }
  if (url.username || url.password) return { problem: 'invalid-url', detail: 'contains a user name or password' };
  if (url.port && BAD_PORTS.has(Number(url.port))) return { problem: 'port-not-allowed', detail: url.port };
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (!host) return { problem: 'invalid-url', detail: 'no host name' };
  if (net.isIP(host)) {
    if (!allowPrivate && isPrivateIp(host)) return { problem: 'private-address', detail: host };
  } else {
    if (/(^|\.)(localhost|local|internal|intranet|lan|home\.arpa)\.?$/i.test(host)) return { problem: 'private-address', detail: host };
    // A real public host name has at least one dot and no spaces (rules out "intranet", "myserver", etc.).
    if (!host.includes('.') || /\s/.test(host)) return { problem: 'invalid-url', detail: 'not a public host name' };
    if (hostProblem(host)) return { problem: 'invalid-host', detail: url.hostname };
  }
  url.hash = '';
  return { url, typedScheme: hasScheme };
}

/**
 * Checks a host name against the DNS rules (the URL parser has already turned non-English names into
 * xn-- form): at most 253 characters, labels of 1 to 63 letters, digits and hyphens (underscores are allowed,
 * some real subdomains use them), no hyphen at either end, and a top-level domain of letters (or xn--).
 */
export function hostProblem(host: string): string {
  const h = host.replace(/\.$/, '');
  if (h.length > 253) return 'longer than 253 characters';
  const labels = h.split('.');
  for (const l of labels) {
    if (!l) return 'empty part (two dots in a row)';
    if (l.length > 63) return 'a part longer than 63 characters';
    if (!/^[a-z0-9_](?:[a-z0-9_-]*[a-z0-9_])?$/i.test(l)) return `"${l}" has characters a domain cannot have`;
  }
  const tld = labels[labels.length - 1];
  if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i.test(tld)) return `".${tld}" is not a top-level domain`;
  return '';
}

/** True for loopback, private, link-local, carrier-grade NAT, multicast, reserved and documentation ranges. */
export function isPrivateIp(ip: string): boolean {
  const v = net.isIP(ip);
  if (v === 4) return isPrivateV4(ip);
  if (v === 6) {
    const s = ip.toLowerCase();
    // IPv4-mapped (::ffff:10.0.0.1) and IPv4-compatible forms: judge the IPv4 part.
    const mapped = s.match(/^(?:0*:)*(?:ffff:)?((?:\d{1,3}\.){3}\d{1,3})$/);
    if (mapped) return isPrivateV4(mapped[1]);
    if (s === '::' || s === '::1') return true;
    const first = parseInt(s.split(':')[0] || '0', 16);
    if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
    if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((first & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    if (s.startsWith('2001:db8:') || s.startsWith('2001:0db8:')) return true; // documentation
    if (s.startsWith('64:ff9b:')) return true; // NAT64, could reach internal IPv4
    return false;
  }
  return true; // not an IP address at all: refuse
}

function isPrivateV4(ip: string): boolean {
  const [a, b] = ip.split('.').map(Number);
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, includes the cloud metadata address 169.254.169.254
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) || // 192.0.0.0/24 and 192.0.2.0/24
    (a === 198 && (b === 18 || b === 19)) || // benchmarking
    (a === 198 && b === 51) || (a === 203 && b === 0) || // documentation
    a >= 224 // multicast and reserved
  );
}
