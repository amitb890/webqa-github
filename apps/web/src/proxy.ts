// Runs before matching requests. For now it only hides the admin section in production.
//
// The admin pages show SAMPLE DATA and have no real login (see app/admin/). In production every /admin address
// answers 404 unless WEBQA_ENABLE_ADMIN=1. Do not set that flag on a public server until the admin login is built
// and checked here (and again inside every admin server action / route; a proxy alone is not enough).
import { NextResponse, type NextRequest } from 'next/server';

const adminEnabled = () => process.env.NODE_ENV !== 'production' || process.env.WEBQA_ENABLE_ADMIN === '1';

export function proxy(request: NextRequest) {
  if (!adminEnabled()) {
    return new NextResponse('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' } });
  }
  // TODO backend: check the admin session cookie here and redirect to /admin/login when it is missing.
  void request;
  return NextResponse.next();
}

export const config = { matcher: ['/admin', '/admin/:path*'] };
