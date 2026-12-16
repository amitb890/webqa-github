// The words shown to the visitor when a URL cannot be tested, and the warnings shown when it can.
// Drafts, agreed with Amit 2026-11-14: he will review them after the first build. Change wording here only.

export type ReasonCode =
  | 'invalid-url' | 'unsupported-scheme' | 'private-address' | 'multiple-urls' | 'email-address' | 'invalid-host' | 'port-not-allowed'
  | 'dns-not-found' | 'dns-failed' | 'connection-refused' | 'connection-reset' | 'unreachable' | 'timeout'
  | 'tls-error' | 'too-large' | 'bad-response'
  | 'redirect-loop' | 'too-many-redirects' | 'redirect-without-location' | 'redirect-not-allowed'
  | 'http-status' // a 4xx / 5xx (or other non-success) status; the message depends on the code
  | 'no-content' | 'not-html' | 'empty-page' | 'blocked' | 'login-required'
  | 'cancelled'; // stopped by the caller (URL discovery: the Stop button)

export type WarningCode = 'ssl-invalid' | 'soft-404' | 'insecure-redirect' | 'meta-refresh' | 'http-fallback';

/** Standard names of status codes, for messages like "returned a 404 (Not Found)". */
export const STATUS_NAMES: Record<number, string> = {
  200: 'OK', 203: 'Non-Authoritative Information', 204: 'No Content', 205: 'Reset Content', 206: 'Partial Content',
  300: 'Multiple Choices', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified',
  307: 'Temporary Redirect', 308: 'Permanent Redirect',
  400: 'Bad Request', 401: 'Unauthorized', 402: 'Payment Required', 403: 'Forbidden', 404: 'Not Found',
  405: 'Method Not Allowed', 406: 'Not Acceptable', 407: 'Proxy Authentication Required', 408: 'Request Timeout',
  409: 'Conflict', 410: 'Gone', 411: 'Length Required', 412: 'Precondition Failed', 413: 'Content Too Large',
  414: 'URI Too Long', 415: 'Unsupported Media Type', 416: 'Range Not Satisfiable', 417: 'Expectation Failed',
  418: "I'm a Teapot", 421: 'Misdirected Request', 422: 'Unprocessable Content', 423: 'Locked', 424: 'Failed Dependency',
  425: 'Too Early', 426: 'Upgrade Required', 428: 'Precondition Required', 429: 'Too Many Requests',
  431: 'Request Header Fields Too Large', 451: 'Unavailable For Legal Reasons',
  500: 'Internal Server Error', 501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable',
  504: 'Gateway Timeout', 505: 'HTTP Version Not Supported', 507: 'Insufficient Storage', 508: 'Loop Detected',
  511: 'Network Authentication Required',
  // Cloudflare
  520: 'Web Server Returned an Unknown Error', 521: 'Web Server Is Down', 522: 'Connection Timed Out',
  523: 'Origin Is Unreachable', 524: 'A Timeout Occurred', 525: 'SSL Handshake Failed', 526: 'Invalid SSL Certificate',
  527: 'Railgun Error', 530: 'Origin DNS Error',
};

export const statusLabel = (code: number) => (STATUS_NAMES[code] ? `${code} (${STATUS_NAMES[code]})` : `${code}`);

/** Extra sentence for the status codes that need one. */
const STATUS_EXTRA: Record<number, string> = {
  401: 'The page needs a login.',
  403: 'The website refused access to the page. Some websites block automated checks.',
  404: 'The page does not exist.',
  405: 'The server refused this kind of request.',
  406: 'The server refused this kind of request.',
  408: 'The server took too long to answer.',
  410: 'The page has been removed permanently.',
  429: 'The website received too many requests. Please try again later.',
  451: 'The page is not available for legal reasons.',
  500: 'The website had an internal error.',
  502: 'A server between us and the website gave an invalid answer.',
  503: 'The website is temporarily unavailable, possibly for maintenance.',
  504: 'A server between us and the website did not answer in time.',
  520: 'Cloudflare could not get a valid answer from the website.',
  521: 'Cloudflare could not reach the website: its server is down.',
  522: 'Cloudflare could not reach the website in time.',
  523: 'Cloudflare could not reach the website.',
  524: 'Cloudflare reached the website but it did not answer in time.',
  525: 'Cloudflare could not set up a secure connection to the website.',
  526: 'Cloudflare found an invalid certificate on the website.',
  530: 'Cloudflare could not find the website.',
};

export function statusMessage(code: number, retryAfter?: string): string {
  let extra = STATUS_EXTRA[code] ?? (code >= 500 ? 'The website had a server error.' : code >= 400 ? 'The website did not return the page.' : '');
  if (code === 503 && retryAfter) {
    const secs = Number(retryAfter);
    extra += Number.isFinite(secs) ? ` It asks to try again in ${formatWait(secs)}.` : ' It asks to try again later.';
  }
  // Status codes are read as numbers ("a four-oh-four"), so "a" fits every code from 100 to 799.
  return `This URL returned a ${statusLabel(code)} and cannot be tested.${extra ? ' ' + extra : ''}`;
}

function formatWait(secs: number): string {
  if (secs < 90) return `${Math.max(1, Math.round(secs))} seconds`;
  if (secs < 5400) return `${Math.round(secs / 60)} minutes`;
  return `${Math.round(secs / 3600)} hours`;
}

/** Messages for every other reason. `d` is the detail (host, file type, etc.). */
export function reasonMessage(code: Exclude<ReasonCode, 'http-status'>, d = ''): string {
  switch (code) {
    case 'invalid-url': return 'This is not a valid web address. Please check it and try again.';
    case 'unsupported-scheme': return `Only web pages (http:// or https://) can be tested, not ${d ? d + ':' : 'this kind of'} addresses.`;
    case 'private-address': return 'This address points to a private or internal network and cannot be tested.';
    case 'multiple-urls': return 'Please enter one URL at a time. To check many pages at once, use one of the free tools.';
    case 'email-address': return 'This looks like an email address. Please enter the address of a web page, e.g. https://example.com.';
    case 'invalid-host': return `${d ? `\u201C${d}\u201D` : 'This'} is not a valid domain name. Please check it for typos.`;
    case 'port-not-allowed': return `Port ${d || 'number'} is not used for web pages, so this address cannot be tested.`;
    case 'dns-not-found': return 'We could not find this domain. Please check the address for typos.';
    case 'dns-failed': return 'We could not look up this domain right now. Please try again in a few minutes.';
    case 'connection-refused': return 'The website refused the connection. Its server may be down.';
    case 'connection-reset': return 'The website closed the connection before sending the page. Please try again later.';
    case 'unreachable': return 'The website could not be reached.';
    case 'timeout': return 'The website took too long to answer and cannot be tested right now. Please try again later.';
    case 'tls-error': return 'We could not set up a secure (HTTPS) connection to this website, so it cannot be tested.';
    case 'too-large': return 'This page is larger than 10 MB and cannot be tested.';
    case 'bad-response': return 'The website sent an answer we could not read, so it cannot be tested.';
    case 'redirect-loop': return 'This URL keeps redirecting in a loop and cannot be tested.';
    case 'too-many-redirects': return 'This URL redirects too many times (more than 10) and cannot be tested.';
    case 'redirect-without-location': return 'This URL returned a redirect without saying where to, so it cannot be tested.';
    case 'redirect-not-allowed': return 'This URL redirects to an address that cannot be tested.';
    case 'no-content': return 'This URL returned no content and cannot be tested.';
    case 'not-html': return `This URL is ${d ? articleFor(d) + ' ' + d : 'a file'}, not a web page, and cannot be tested.`;
    case 'empty-page': return 'This URL returned an empty page and cannot be tested.';
    case 'blocked': return `The website blocked our test with a security check${d ? ` (${d})` : ''}, so the page cannot be tested.`;
    case 'login-required': return 'This page needs a login. Webqa can only test pages that are open to everyone.';
    case 'cancelled': return 'The check was stopped before it finished.';
  }
}

export function warningMessage(code: WarningCode, d = ''): string {
  switch (code) {
    case 'ssl-invalid': return `The page was tested, but its SSL certificate is not valid${d ? ': ' + d : ''}. Visitors' browsers will show a security warning.`;
    case 'insecure-redirect': return 'This URL redirects from a secure (https) address to an insecure (http) one. Browsers mark http pages as "Not secure".';
    case 'meta-refresh': return `This URL redirects with a meta refresh tag${d ? ` to ${d}` : ''}, which was tested. A server redirect (301) is more reliable for visitors and search engines.`;
    case 'http-fallback': return 'This website has no working secure (https) version, so its http:// page was tested. Browsers mark http pages as "Not secure".';
    case 'soft-404': return 'The server says this page is fine (200 OK), but the page itself says it was not found. Search engines may treat it as a missing page ("soft 404").';
  }
}

/** Redirect note added in front of the message when the problem is on the page the URL redirected to. */
export const redirectNote = (finalUrl: string) => `This URL redirects to ${finalUrl}. `;

const articleFor = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
