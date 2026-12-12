import { headers, cookies } from 'next/headers';
import prisma from './prisma';
import { SESSION_COOKIE_NAME, verifyClientToken } from './jwt';

export const CLIENT_TOKEN_COOKIE = SESSION_COOKIE_NAME;
export const CLIENT_VISIT_COOKIE = 'client_visit_session';

export const PUBLIC_CLIENT_SELECT = {
  id: true,
  username: true,
  email: true,
  isVerified: true,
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

function collectClientCandidateTokens(request) {
  const candidates = [];

  let authHeader = request?.headers?.get?.('authorization') || null;
  if (!authHeader) {
    try {
      authHeader = headers().get('authorization');
    } catch {
      authHeader = null;
    }
  }

  if (typeof authHeader === 'string' && /^Bearer\s+/i.test(authHeader)) {
    const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (bearer) candidates.push(bearer);
  }

  for (const name of [SESSION_COOKIE_NAME, 'client_token']) {
    const val = readCookieValue(request, name);
    if (val && !candidates.includes(val)) {
      candidates.push(val);
    }
  }

  return candidates;
}

async function queryClientWithRetry(clientId) {
  try {
    return await prisma.client.findUnique({
      where: { id: clientId },
      select: PUBLIC_CLIENT_SELECT,
    });
  } catch (err) {
    console.warn('Transient DB error reading client session, retrying once:', err?.message);
    await new Promise((r) => setTimeout(r, 250));
    return prisma.client.findUnique({
      where: { id: clientId },
      select: PUBLIC_CLIENT_SELECT,
    });
  }
}

export async function getAuthenticatedClient(request = null) {
  const candidates = collectClientCandidateTokens(request);
  if (candidates.length === 0) return null;

  for (const token of candidates) {
    const payload = verifyClientToken(token);
    if (payload?.sub && payload.accountType === 'CLIENT') {
      try {
        const client = await queryClientWithRetry(payload.sub);
        if (!client || !client.isVerified) continue;
        return {
          ...client,
          accountType: 'CLIENT',
          role: 'CLIENT',
          canHandleMessages: false,
        };
      } catch (error) {
        console.error('Database error resolving authenticated client:', error);
        throw error;
      }
    }
  }

  return null;
}

/**
 * Computes RFC-compliant cookie attributes that work consistently across desktop & mobile
 * browsers, LAN IPs, Vercel preview URLs, and custom domains:
 * - Never locks Domain to `localhost` or IP addresses (omits `domain` unless COOKIE_DOMAIN is a real domain).
 * - Sets `secure: true` ONLY when the request actually arrived over HTTPS (so local/LAN HTTP mobile testing works).
 * - Uses `sameSite: 'none'` + `secure: true` automatically when Origin differs from Host over HTTPS, otherwise `'lax'`.
 */
export function resolveSessionCookieOptions(request = null, overrides = {}) {
  let isHttps = false;
  let requestHost = '';
  let originHost = '';

  if (request) {
    const xfp = request.headers
      ?.get?.('x-forwarded-proto')
      ?.split(',')[0]
      ?.trim()
      ?.toLowerCase();
    if (xfp) {
      isHttps = xfp === 'https';
    } else if (request.url) {
      try {
        isHttps = new URL(request.url).protocol === 'https:';
      } catch {
        isHttps = false;
      }
    }

    const rawHost =
      request.headers?.get?.('x-forwarded-host') ||
      request.headers?.get?.('host') ||
      '';
    requestHost = rawHost.split(',')[0].trim().split(':')[0].toLowerCase();

    const rawOrigin = request.headers?.get?.('origin') || '';
    if (rawOrigin) {
      try {
        originHost = new URL(rawOrigin).hostname.toLowerCase();
      } catch {
        originHost = '';
      }
    }
  } else {
    const envUrl = String(process.env.NEXTAUTH_URL || '').trim().toLowerCase();
    isHttps =
      process.env.NODE_ENV === 'production' &&
      (!envUrl || envUrl.startsWith('https://'));
  }

  const configuredSameSite = String(process.env.COOKIE_SAMESITE || '')
    .trim()
    .toLowerCase();
  const isCrossOrigin =
    Boolean(originHost && requestHost && originHost !== requestHost);

  let sameSite = 'lax';
  if (configuredSameSite === 'none' && isHttps) {
    sameSite = 'none';
  } else if (configuredSameSite === 'strict') {
    sameSite = 'strict';
  } else if (isCrossOrigin && isHttps) {
    sameSite = 'none';
  }

  const secure = sameSite === 'none' ? true : isHttps;

  const options = {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
    ...overrides,
  };

  // Explicit domain handling: never lock to localhost or raw IPs
  const configuredDomain = String(process.env.COOKIE_DOMAIN || '')
    .trim()
    .split(':')[0]
    .toLowerCase();

  if (
    configuredDomain &&
    configuredDomain !== 'localhost' &&
    configuredDomain !== '127.0.0.1' &&
    !/^\d+\.\d+\.\d+\.\d+$/.test(configuredDomain) &&
    (!requestHost ||
      requestHost === configuredDomain.replace(/^\./, '') ||
      requestHost.endsWith(
        configuredDomain.startsWith('.')
          ? configuredDomain
          : `.${configuredDomain}`
      ))
  ) {
    options.domain = configuredDomain;
  }

  return options;
}

export function attachUnifiedSessionCookie(
  response,
  token,
  expiresIn,
  { clientId = null, request = null } = {}
) {
  const baseOpts = resolveSessionCookieOptions(request);

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    ...baseOpts,
    maxAge: expiresIn,
  });

  // Clean up legacy separated cookies so only one unified session cookie governs auth
  for (const legacy of ['api_token', 'client_token']) {
    response.cookies.set(legacy, '', {
      ...baseOpts,
      maxAge: 0,
    });
  }

  if (clientId) {
    // Session-only cookie (no maxAge) so page refreshes in the same browser session don't inflate visitCount
    response.cookies.set(CLIENT_VISIT_COOKIE, clientId, {
      ...baseOpts,
    });
  } else {
    response.cookies.set(CLIENT_VISIT_COOKIE, '', {
      ...baseOpts,
      maxAge: 0,
    });
  }

  return response;
}

export function attachClientAuthCookies(
  response,
  token,
  expiresIn,
  clientId,
  request = null
) {
  return attachUnifiedSessionCookie(response, token, expiresIn, {
    clientId,
    request,
  });
}

export function setVisitSessionCookie(response, clientId, request = null) {
  const baseOpts = resolveSessionCookieOptions(request);
  response.cookies.set(CLIENT_VISIT_COOKIE, clientId, {
    ...baseOpts,
  });
  return response;
}

export function clearAllAuthCookies(response, request = null) {
  const baseOpts = resolveSessionCookieOptions(request);
  for (const name of [
    SESSION_COOKIE_NAME,
    'api_token',
    'client_token',
    CLIENT_VISIT_COOKIE,
  ]) {
    response.cookies.set(name, '', {
      ...baseOpts,
      maxAge: 0,
    });
  }
  return response;
}

export const clearClientAuthCookies = clearAllAuthCookies;
