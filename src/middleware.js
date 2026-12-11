import { NextResponse } from 'next/server';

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

function base64UrlToUint8Array(base64Url) {
  const normalized = String(base64Url).replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLength);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function verifyEdgeSessionJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return null;

  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  try {
    const [encodedHeader, encodedPayload, encodedSig] = parts;
    const headerJson = new TextDecoder().decode(
      base64UrlToUint8Array(encodedHeader)
    );
    const header = JSON.parse(headerJson);
    if (header?.alg !== 'HS256') return null;

    const encoder = new TextEncoder();
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const sigBytes = base64UrlToUint8Array(encodedSig);
    const isValid = await crypto.subtle.verify(
      'HMAC',
      cryptoKey,
      sigBytes,
      encoder.encode(`${encodedHeader}.${encodedPayload}`)
    );
    if (!isValid) return null;

    const payloadJson = new TextDecoder().decode(
      base64UrlToUint8Array(encodedPayload)
    );
    const payload = JSON.parse(payloadJson);
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (typeof payload?.exp === 'number' && payload.exp <= nowSeconds) {
      return null;
    }
    if (!payload?.sub) return null;

    return payload;
  } catch {
    return null;
  }
}

function extractEdgeToken(request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader && /^Bearer\s+/i.test(authHeader)) {
    const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (bearer) return bearer;
  }
  return (
    request.cookies.get('session_token')?.value ||
    request.cookies.get('api_token')?.value ||
    request.cookies.get('client_token')?.value ||
    null
  );
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // 1. Protect all /admin and /admin/* pages: hide completely (404 Not Found) unless accountType === "STAFF"
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const token = extractEdgeToken(request);
    const payload = await verifyEdgeSessionJwt(token);

    if (!payload || payload.accountType !== 'STAFF') {
      return NextResponse.rewrite(new URL('/_not-found', request.url), {
        status: 404,
      });
    }

    return NextResponse.next();
  }

  // 2. API routes: CORS + Edge pre-guard for /api/admin/*, /api/users/*, and /api/roles/*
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
    const token = extractEdgeToken(request);
    const payload = await verifyEdgeSessionJwt(token);

    if (!payload || payload.accountType !== 'STAFF') {
      const forbidden = NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
      return applyCorsHeaders(forbidden, allowedOrigin);
    }

    // Staff & Role management (/api/users/* and PUT /api/roles) is strictly OWNER-only
    if (
      pathname === '/api/users' ||
      pathname.startsWith('/api/users/') ||
      (pathname.startsWith('/api/roles') && request.method !== 'GET')
    ) {
      if (payload.role !== 'OWNER') {
        const forbidden = NextResponse.json(
          { error: 'Forbidden: Owner role required' },
          { status: 403 }
        );
        return applyCorsHeaders(forbidden, allowedOrigin);
      }
    }
  }

  const response = NextResponse.next();
  return applyCorsHeaders(response, allowedOrigin);
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/:path*'],
};
