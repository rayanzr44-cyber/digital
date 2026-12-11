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

export function middleware(request) {
  const allowedOrigin = resolveAllowedOrigin(request);

  if (request.method === 'OPTIONS') {
    const preflight = new NextResponse(null, { status: 204 });
    return applyCorsHeaders(preflight, allowedOrigin);
  }

  const response = NextResponse.next();
  return applyCorsHeaders(response, allowedOrigin);
}

export const config = {
  matcher: ['/api/:path*'],
};
