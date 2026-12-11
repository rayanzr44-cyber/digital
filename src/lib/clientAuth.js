import { cookies } from 'next/headers';
import prisma from './prisma';
import { verifyClientToken } from './jwt';

export const CLIENT_TOKEN_COOKIE = 'client_token';
export const CLIENT_VISIT_COOKIE = 'client_visit_session';

export const PUBLIC_CLIENT_SELECT = {
  id: true,
  username: true,
  visitCount: true,
  lastVisitAt: true,
  createdAt: true,
};

export function readCookieValue(request, name) {
  const fromReq = request?.cookies?.get?.(name)?.value;
  if (fromReq) return fromReq;
  try {
    return cookies().get(name)?.value || null;
  } catch {
    return null;
  }
}

export async function getAuthenticatedClient(request = null) {
  const token = readCookieValue(request, CLIENT_TOKEN_COOKIE);
  if (!token) return null;

  const payload = verifyClientToken(token);
  if (!payload?.sub) return null;

  try {
    const client = await prisma.client.findUnique({
      where: { id: payload.sub },
      select: PUBLIC_CLIENT_SELECT,
    });
    return client || null;
  } catch {
    return null;
  }
}

export function attachClientAuthCookies(response, token, expiresIn, clientId) {
  const isProd = process.env.NODE_ENV === 'production';

  response.cookies.set(CLIENT_TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: expiresIn,
  });

  // Session-only cookie (no maxAge) so page refreshes in the same browser session don't inflate visitCount
  response.cookies.set(CLIENT_VISIT_COOKIE, clientId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  });

  return response;
}

export function setVisitSessionCookie(response, clientId) {
  const isProd = process.env.NODE_ENV === 'production';
  response.cookies.set(CLIENT_VISIT_COOKIE, clientId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  });
  return response;
}

export function clearClientAuthCookies(response) {
  const isProd = process.env.NODE_ENV === 'production';
  response.cookies.set(CLIENT_TOKEN_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 0,
  });
  response.cookies.set(CLIENT_VISIT_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 0,
  });
  return response;
}
