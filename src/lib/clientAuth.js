import { cookies } from 'next/headers';
import prisma from './prisma';
import { SESSION_COOKIE_NAME, verifyClientToken } from './jwt';

export const CLIENT_TOKEN_COOKIE = SESSION_COOKIE_NAME;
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
  const token =
    readCookieValue(request, SESSION_COOKIE_NAME) ||
    readCookieValue(request, 'client_token');
  if (!token) return null;

  const payload = verifyClientToken(token);
  if (!payload?.sub || payload.accountType !== 'CLIENT') return null;

  try {
    const client = await prisma.client.findUnique({
      where: { id: payload.sub },
      select: PUBLIC_CLIENT_SELECT,
    });
    if (!client) return null;
    return {
      ...client,
      accountType: 'CLIENT',
      role: 'CLIENT',
      canHandleMessages: false,
    };
  } catch {
    return null;
  }
}

export function attachUnifiedSessionCookie(
  response,
  token,
  expiresIn,
  { clientId = null } = {}
) {
  const isProd = process.env.NODE_ENV === 'production';

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: expiresIn,
  });

  // Clean up legacy separated cookies so only one unified session cookie governs auth
  for (const legacy of ['api_token', 'client_token']) {
    response.cookies.set(legacy, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: 0,
    });
  }

  if (clientId) {
    // Session-only cookie (no maxAge) so page refreshes in the same browser session don't inflate visitCount
    response.cookies.set(CLIENT_VISIT_COOKIE, clientId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
    });
  } else {
    response.cookies.set(CLIENT_VISIT_COOKIE, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: 0,
    });
  }

  return response;
}

export function attachClientAuthCookies(response, token, expiresIn, clientId) {
  return attachUnifiedSessionCookie(response, token, expiresIn, { clientId });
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

export function clearAllAuthCookies(response) {
  const isProd = process.env.NODE_ENV === 'production';
  for (const name of [
    SESSION_COOKIE_NAME,
    'api_token',
    'client_token',
    CLIENT_VISIT_COOKIE,
  ]) {
    response.cookies.set(name, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: 0,
    });
  }
  return response;
}

export const clearClientAuthCookies = clearAllAuthCookies;
