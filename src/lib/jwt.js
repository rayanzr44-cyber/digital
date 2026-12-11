import crypto from 'crypto';

const DEFAULT_EXPIRES_IN_SECONDS = 7 * 24 * 60 * 60; // 7 days

function getJwtSecret() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error('NEXTAUTH_SECRET environment variable is required');
  }
  return secret;
}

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

function verifyRawJwt(token) {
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
 * Signs an HS256 JWT for Admin / Staff authentication.
 */
export function signApiToken(
  user,
  expiresInSeconds = DEFAULT_EXPIRES_IN_SECONDS
) {
  const secret = getJwtSecret();
  const nowSeconds = Math.floor(Date.now() / 1000);
  const exp = nowSeconds + expiresInSeconds;

  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    accountType: 'STAFF',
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
 * Verifies an Admin / Staff JWT (strictly rejects CLIENT tokens).
 */
export function verifyApiToken(token) {
  const payload = verifyRawJwt(token);
  if (!payload || payload.accountType === 'CLIENT') {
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
  const secret = getJwtSecret();
  const nowSeconds = Math.floor(Date.now() / 1000);
  const exp = nowSeconds + expiresInSeconds;

  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: client.id,
    username: client.username,
    accountType: 'CLIENT',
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
 * Verifies a Storefront Client JWT (strictly requires accountType === 'CLIENT').
 */
export function verifyClientToken(token) {
  const payload = verifyRawJwt(token);
  if (!payload || payload.accountType !== 'CLIENT') {
    return null;
  }
  return payload;
}
