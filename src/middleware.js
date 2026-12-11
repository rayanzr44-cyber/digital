import { NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME } from '@/lib/authConstants';

function resolveAllowedOrigin(request) {
  const configured = (process.env.CORS_ORIGIN || '*').trim();
  const requestOrigin = request.headers.get('origin');

  if (configured === '*') {
    return requestOrigin || '*';
  }

  const allowedList = configured
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (requestOrigin && allowedList.includes(requestOrigin)) {
    return requestOrigin;
  }

  return allowedList[0] || '*';
}

function applyCorsHeaders(response, allowedOrigin) {
  response.headers.set('Access-Control-Allow-Origin', allowedOrigin);
  response.headers.set(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  );
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With'
  );
  if (allowedOrigin !== '*') {
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Vary', 'Origin');
  }
  return response;
}

function extractClientIp(request) {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return request.ip || '';
}

function isIpAllowedForAdmin(request) {
  const rawAllowlist = (process.env.ADMIN_ALLOWED_IPS || '').trim();
  if (!rawAllowlist) return true;

  const allowedIps = rawAllowlist
    .split(',')
    .map((ip) => ip.trim())
    .filter(Boolean);

  if (allowedIps.length === 0) return true;
  if (allowedIps.includes('*')) return true;

  const clientIp = extractClientIp(request);
  return Boolean(clientIp && allowedIps.includes(clientIp));
}

function hasSessionCredential(request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader && /^Bearer\s+\S+/i.test(authHeader)) {
    return true;
  }

  return Boolean(
    request.cookies.get(AUTH_COOKIE_NAME)?.value ||
      request.cookies.get('api_token')?.value ||
      request.cookies.get('next-auth.session-token')?.value ||
      request.cookies.get('__Secure-next-auth.session-token')?.value
  );
}

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // 1. Lightweight Edge guard for /admin and /admin/*:
  //    - Enforces optional ADMIN_ALLOWED_IPS allowlist
  //    - Requires session cookie existence (returns 404 Not Found immediately if absent)
  //    - Full cryptographic JWT + live PostgreSQL `accountType === "STAFF"` verification
  //      runs in `src/app/admin/layout.jsx` (calling `notFound()` for CLIENT or invalid tokens).
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (!isIpAllowedForAdmin(request) || !hasSessionCredential(request)) {
      return NextResponse.rewrite(new URL('/_not-found', request.url), {
        status: 404,
      });
    }

    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'no-store, max-age=0');
    return response;
  }

  // 2. API routes: CORS + lightweight credential check for /api/admin/*, /api/users/*, /api/roles/*
  const allowedOrigin = resolveAllowedOrigin(request);

  if (request.method === 'OPTIONS') {
    const preflight = new NextResponse(null, { status: 204 });
    return applyCorsHeaders(preflight, allowedOrigin);
  }

  if (
    pathname.startsWith('/api/admin/') ||
    pathname === '/api/users' ||
    pathname.startsWith('/api/users/') ||
    pathname === '/api/roles' ||
    pathname.startsWith('/api/roles/')
  ) {
    if (!hasSessionCredential(request)) {
      const forbidden = NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
      return applyCorsHeaders(forbidden, allowedOrigin);
    }
  }

  const response = NextResponse.next();
  return applyCorsHeaders(response, allowedOrigin);
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/:path*'],
};
