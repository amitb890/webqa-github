// Step 1 of the preflight: tidy up the address the visitor typed and refuse addresses we must not fetch.
// Also used for every redirect target and every DNS answer, so a public address cannot redirect or
// resolve to our own network (protection against server-side request forgery).
import net from 'node:net';

export const MAX_URL_LENGTH = 2048;

export type AddressProblem = 'invalid-url' | 'unsupported-scheme' | 'private-address';

/**
 * Adds https:// when there is no scheme, then parses. Returns the URL or the reason it is refused.
 * `allowPrivate` is only for the automated tests, which run against a local server on 127.0.0.1.
 */
export function normaliseUrl(input: string, allowPrivate = false): { url: URL } | { problem: AddressProblem; detail: string } {
  let text = (input ?? '').trim();
  if (!text) return { problem: 'invalid-url', detail: 'empty' };
  if (text.length > MAX_URL_LENGTH) return { problem: 'invalid-url', detail: `longer than ${MAX_URL_LENGTH} characters` };
  // "example.com/page" or "//example.com" -> https://example.com/page
  if (text.startsWith('//')) text = 'https:' + text;
  else if (!/^[a-z][a-z0-9+.-]*:/i.test(text) || /^[^/:]+:\d+(\/|$)/.test(text)) text = 'https://' + text;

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
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (!host) return { problem: 'invalid-url', detail: 'no host name' };
  if (net.isIP(host)) {
    if (!allowPrivate && isPrivateIp(host)) return { problem: 'private-address', detail: host };
  } else {
    if (/(^|\.)(localhost|local|internal|intranet|lan|home\.arpa)$/i.test(host)) return { problem: 'private-address', detail: host };
    // A real public host name has at least one dot and no spaces (rules out "intranet", "myserver", etc.).
    if (!host.includes('.') || /\s/.test(host)) return { problem: 'invalid-url', detail: 'not a public host name' };
  }
  url.hash = '';
  return { url };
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
