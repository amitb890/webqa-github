// One HTTP(S) request, made carefully: refuses private addresses at DNS time, has a connect timeout and a
// total timeout, caps the page size, and turns low-level network errors into a small set of codes.
// Redirects are NOT followed here; preflight.ts follows them one hop at a time.
import http from 'node:http';
import https from 'node:https';
import dns from 'node:dns';
import zlib from 'node:zlib';
import { isIP, type LookupFunction } from 'node:net';
import { isPrivateIp } from './address.ts';

export type NetCode =
  | 'dns-not-found' // the domain does not exist
  | 'dns-failed' // the DNS lookup failed for another reason (try again later)
  | 'private-address' // the domain points to a private / internal address
  | 'connection-refused'
  | 'connection-reset'
  | 'unreachable'
  | 'timeout'
  | 'cert-invalid' // the certificate is not valid; preflight retries without checking it
  | 'tls-error' // the secure connection could not be set up at all
  | 'too-large'
  | 'bad-response' // the server sent something that is not valid HTTP
  | 'cancelled'; // stopped by the caller (URL discovery: the Stop button)

export class NetError extends Error {
  code: NetCode;
  detail: string;
  constructor(code: NetCode, detail: string) {
    super(`${code}: ${detail}`);
    this.code = code;
    this.detail = detail;
  }
}

export type RequestOptions = {
  timeoutMs: number; // whole request, including reading the page
  connectTimeoutMs: number;
  maxBytes: number; // page size limit, before and after decompression
  userAgent: string;
  allowPrivate: boolean; // only for the automated tests, which use a local server
  insecure: boolean; // true = do not check the certificate (used on the retry after 'cert-invalid')
  readBody: boolean; // false for redirects: the body is not needed
  // Used by URL discovery (Code/Backend/discovery), not by preflight:
  agents?: { http: http.Agent; https: https.Agent }; // keep-alive connections shared within one crawl (same site)
  bodyIf?: (status: number, headers: Record<string, string>) => boolean; // false = stop after the headers (e.g. not HTML)
  signal?: AbortSignal; // cancels the request ('cancelled')
};

export type RawResponse = {
  url: string;
  status: number;
  statusText: string;
  headers: Record<string, string>; // lower-case names; repeated headers joined with ", "
  body: Buffer; // decompressed
  ip: string;
};

// Certificate problems we can work around (retry without checking, add a warning).
const CERT_CODES = new Set([
  'CERT_HAS_EXPIRED', 'CERT_NOT_YET_VALID', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'UNABLE_TO_GET_ISSUER_CERT', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'ERR_TLS_CERT_ALTNAME_INVALID', 'CERT_REVOKED', 'CERT_UNTRUSTED', 'CERT_REJECTED', 'INVALID_CA',
  'CERT_SIGNATURE_FAILURE', 'HOSTNAME_MISMATCH',
]);

/** Plain-language name of a certificate problem, for the warning. */
export function describeCertCode(code: string): string {
  if (code === 'CERT_HAS_EXPIRED') return 'the certificate has expired';
  if (code === 'CERT_NOT_YET_VALID') return 'the certificate is not valid yet';
  if (code === 'DEPTH_ZERO_SELF_SIGNED_CERT' || code === 'SELF_SIGNED_CERT_IN_CHAIN') return 'the certificate is self-signed';
  if (code === 'ERR_TLS_CERT_ALTNAME_INVALID' || code === 'HOSTNAME_MISMATCH') return 'the certificate is for a different domain';
  if (code === 'CERT_REVOKED') return 'the certificate has been revoked';
  return 'the certificate is not trusted';
}

function classify(err: NodeJS.ErrnoException): NetError {
  if (err instanceof NetError) return err;
  const code = err.code ?? '';
  if (CERT_CODES.has(code)) return new NetError('cert-invalid', code);
  if (code === 'ENOTFOUND') return new NetError('dns-not-found', code);
  if (code === 'EAI_AGAIN' || code === 'ESERVFAIL' || code === 'ENODATA') return new NetError('dns-failed', code);
  if (code === 'ECONNREFUSED') return new NetError('connection-refused', code);
  if (code === 'ECONNRESET' || code === 'EPIPE' || /socket hang up/i.test(err.message)) return new NetError('connection-reset', code || 'socket hang up');
  if (code === 'EHOSTUNREACH' || code === 'ENETUNREACH' || code === 'EADDRNOTAVAIL') return new NetError('unreachable', code);
  if (code === 'ETIMEDOUT') return new NetError('timeout', code);
  if (code === 'EPROTO' || code.startsWith('ERR_SSL') || code.startsWith('ERR_TLS')) return new NetError('tls-error', code);
  if (code.startsWith('HPE_') || code === 'ERR_INVALID_HTTP_RESPONSE') return new NetError('bad-response', code);
  return new NetError('connection-reset', code || err.message);
}

/** DNS lookup that refuses private answers, so a public name cannot point us at our own network. */
function safeLookup(allowPrivate: boolean): LookupFunction {
  return (hostname, options, callback) => {
    dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
      if (err) return callback(err, '', 0);
      const list = addresses as dns.LookupAddress[];
      const ok = allowPrivate ? list : list.filter((a) => !isPrivateIp(a.address));
      if (!ok.length) {
        const e = new NetError('private-address', list.map((a) => a.address).join(', ')) as unknown as NodeJS.ErrnoException;
        return callback(e, '', 0);
      }
      if ((options as dns.LookupOptions).all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, ok);
      callback(null, ok[0].address, ok[0].family);
    });
  };
}

function decompress(body: Buffer, encoding: string, maxBytes: number): Buffer {
  const opts = { maxOutputLength: maxBytes };
  const enc = encoding.trim().toLowerCase();
  try {
    if (enc === 'gzip' || enc === 'x-gzip') return zlib.gunzipSync(body, opts);
    if (enc === 'deflate') {
      try { return zlib.inflateSync(body, opts); } catch { return zlib.inflateRawSync(body, opts); }
    }
    if (enc === 'br') return zlib.brotliDecompressSync(body, opts);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ERR_BUFFER_TOO_LARGE') throw new NetError('too-large', `over ${maxBytes} bytes`);
    throw new NetError('bad-response', `could not decompress (${enc})`);
  }
  return body; // identity or an encoding we did not ask for
}

export function requestOnce(target: URL, o: RequestOptions): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    if (o.signal?.aborted) return reject(new NetError('cancelled', 'stopped'));
    const lib = target.protocol === 'https:' ? https : http;
    let settled = false;
    const fail = (e: unknown) => { if (!settled) { settled = true; clearTimeout(total); reject(classify(e as NodeJS.ErrnoException)); } };

    const req = lib.request(target, {
      method: 'GET',
      lookup: safeLookup(o.allowPrivate),
      rejectUnauthorized: !o.insecure,
      // SNI name for HTTPS; not allowed (and not needed) when the address is an IP number.
      ...(isIP(target.hostname.replace(/^\[|\]$/g, '')) ? {} : { servername: target.hostname }),
      headers: {
        'user-agent': o.userAgent,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'accept-language': 'en;q=0.9,*;q=0.5',
        'accept-encoding': 'gzip, deflate, br',
      },
      // Preflight: a fresh connection per request, no shared state between different users' tests.
      // URL discovery passes keep-alive agents: one crawl, one site, so reusing connections is safe and much faster.
      agent: o.agents ? (target.protocol === 'https:' ? o.agents.https : o.agents.http) : false,
    });

    // Errors we raise ourselves go through stop(): after the response has started, req.destroy(err) does not
    // always reach the 'error' listener, so we settle the promise first and then close the connection.
    const stop = (e: NetError) => { fail(e); req.destroy(); };
    const total = setTimeout(() => stop(new NetError('timeout', `no complete answer within ${o.timeoutMs} ms`)), o.timeoutMs);
    req.on('socket', (socket) => {
      if (!socket.connecting) return; // a kept-alive connection that is already open (URL discovery)
      const connect = setTimeout(() => stop(new NetError('timeout', `could not connect within ${o.connectTimeoutMs} ms`)), o.connectTimeoutMs);
      socket.once(target.protocol === 'https:' ? 'secureConnect' : 'connect', () => clearTimeout(connect));
      socket.once('close', () => clearTimeout(connect));
    });
    req.on('error', fail);
    if (o.signal) {
      {
        const onAbort = () => stop(new NetError('cancelled', 'stopped'));
        o.signal.addEventListener('abort', onAbort, { once: true });
        req.once('close', () => o.signal!.removeEventListener('abort', onAbort)); // one crawl makes thousands of requests
      }
    }

    req.on('response', (res) => {
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(res.headers)) if (v !== undefined) headers[k] = Array.isArray(v) ? v.join(', ') : v;
      const base = { url: target.href, status: res.statusCode ?? 0, statusText: res.statusMessage ?? '', headers, ip: res.socket?.remoteAddress ?? '' };

      if (!o.readBody || (o.bodyIf && !o.bodyIf(base.status, headers))) {
        res.resume();
        settled = true;
        clearTimeout(total);
        resolve({ ...base, body: Buffer.alloc(0) });
        req.destroy();
        return;
      }
      const declared = Number(headers['content-length']);
      if (declared > o.maxBytes) return stop(new NetError('too-large', `${declared} bytes`));
      const chunks: Buffer[] = [];
      let size = 0;
      res.on('data', (c: Buffer) => {
        size += c.length;
        if (size > o.maxBytes) return stop(new NetError('too-large', `over ${o.maxBytes} bytes`));
        chunks.push(c);
      });
      res.on('error', fail);
      res.on('aborted', () => fail(new NetError('connection-reset', 'the server closed the connection mid-page')));
      res.on('end', () => {
        if (settled) return;
        try {
          const body = decompress(Buffer.concat(chunks), headers['content-encoding'] ?? '', o.maxBytes);
          settled = true;
          clearTimeout(total);
          resolve({ ...base, body });
        } catch (e) {
          fail(e);
        }
      });
    });
    req.end();
  });
}
