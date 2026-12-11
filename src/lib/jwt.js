import crypto from 'crypto';
import {
  AUTH_COOKIE_NAME,
  getJwtSecret,
  STAFF_ROLES,
} from './authConstants';

export const SESSION_COOKIE_NAME = AUTH_COOKIE_NAME;
const DEFAULT_EXPIRES_IN_SECONDS = 7 * 24 * 60 * 60; // 7 days

function base64UrlEncode(input) {
  const buffer = Buffer.isBuffer(input)
    ? input
    : Buffer.from(
        typeof input === 'string' ? input : JSON.stringify(input),
        'utf8'
      );
  return buffer
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecodeToString(input) {
  const normalized = String(input).replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLength);
  return Buffer.from(padded, 'base64').toString('utf8');
}

function signSegment(signingInput, secret) {
  return base64UrlEncode(
    crypto.createHmac('sha256', secret).update(signingInput).digest()
  );
}

/**
 * Verifies any HS256 session JWT and returns its decoded payload, or null if invalid/expired.
 */
export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const parts = token.trim().split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const secret = getJwtSecret();
    const [encodedHeader, encodedPayload, providedSignature] = parts;

    const header = JSON.parse(base64UrlDecodeToString(encodedHeader));
    if (header?.alg !== 'HS256') {
      return null;
    }

    const expectedSignature = signSegment(
      `${encodedHeader}.${encodedPayload}`,
      secret
    );

    const providedBuf = Buffer.from(providedSignature, 'utf8');
    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecodeToString(encodedPayload));
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (typeof payload?.exp === 'number' && payload.exp <= nowSeconds) {
      return null;
    }

    if (!payload?.sub) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Signs a unified HS256 JWT explicitly encoding accountType, role, and canHandleMessages.
 */
export function signUnifiedSessionToken(
  {
    id,
    accountType, // 'STAFF' | 'CLIENT'
    role, // 'OWNER' | 'CO_OWNER' | 'CATALOG_MANAGER' | 'EMPLOYEE' | 'CLIENT'
    canHandleMessages = false,
    identifier = '',
    name = '',
  },
  expiresInSeconds = DEFAULT_EXPIRES_IN_SECONDS
) {
  const secret = getJwtSecret();
  const nowSeconds = Math.floor(Date.now() / 1000);
  const exp = nowSeconds + expiresInSeconds;

  const isStaff = accountType === 'STAFF' || STAFF_ROLES.includes(role);
  const resolvedType = isStaff ? 'STAFF' : 'CLIENT';
  const resolvedRole = isStaff ? role : 'CLIENT';
  const resolvedMsgAccess =
    isStaff && (resolvedRole === 'OWNER' || Boolean(canHandleMessages));

  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: id,
    accountType: resolvedType,
    role: resolvedRole,
    canHandleMessages: resolvedMsgAccess,
    identifier,
    name,
    iat: nowSeconds,
    exp,
  };

  const signingInput = `${base64UrlEncode(header)}.${base64UrlEncode(payload)}`;
  const signature = signSegment(signingInput, secret);

  return {
    token: `${signingInput}.${signature}`,
    expiresIn: expiresInSeconds,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

/**
 * Signs an HS256 JWT for Admin / Staff authentication.
 */
export function signApiToken(
  user,
  expiresInSeconds = DEFAULT_EXPIRES_IN_SECONDS
) {
  return signUnifiedSessionToken(
    {
      id: user.id,
      accountType: 'STAFF',
      role: user.role,
      canHandleMessages:
        user.role === 'OWNER' || Boolean(user.canHandleMessages),
      identifier: user.email || user.name || '',
      name: user.name || '',
    },
    expiresInSeconds
  );
}

/**
 * Verifies an Admin / Staff JWT (accepts accountType === 'STAFF' or a valid STAFF_ROLES role).
 */
export function verifyApiToken(token) {
  const payload = verifySessionToken(token);
  if (!payload) {
    return null;
  }
  if (
    payload.accountType === 'CLIENT' ||
    (!STAFF_ROLES.includes(payload.role) && payload.accountType !== 'STAFF')
  ) {
    return null;
  }
  return payload;
}

/**
 * Signs an HS256 JWT for Storefront Client accounts.
 */
export function signClientToken(
  client,
  expiresInSeconds = DEFAULT_EXPIRES_IN_SECONDS
) {
  return signUnifiedSessionToken(
    {
      id: client.id,
      accountType: 'CLIENT',
      role: 'CLIENT',
      canHandleMessages: false,
      identifier: client.username || '',
      name: client.username || '',
    },
    expiresInSeconds
  );
}

/**
 * Verifies a Storefront Client JWT (strictly requires accountType === 'CLIENT').
 */
export function verifyClientToken(token) {
  const payload = verifySessionToken(token);
  if (!payload || payload.accountType !== 'CLIENT') {
    return null;
  }
  return payload;
}
