import { NextResponse } from 'next/server';
import { headers, cookies } from 'next/headers';
import { getServerSession } from 'next-auth';
import prisma from './prisma';
import { authOptions } from './auth';
import { hasPermission } from './permissions';
import { getRolePermissionsFromDb } from './rolePermissionsStore';
import {
  SESSION_COOKIE_NAME,
  verifyApiToken,
  verifySessionToken,
} from './jwt';
import { STAFF_ROLES } from './authConstants';

export function collectCandidateTokens(request) {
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
    if (bearer) {
      candidates.push(bearer);
    }
  }

  const cookieNames = [SESSION_COOKIE_NAME, 'api_token', 'client_token'];
  for (const name of cookieNames) {
    const fromReq = request?.cookies?.get?.(name)?.value;
    if (fromReq && !candidates.includes(fromReq)) {
      candidates.push(fromReq);
    }
  }

  try {
    const cookieStore = cookies();
    for (const name of cookieNames) {
      const val = cookieStore.get(name)?.value;
      if (val && !candidates.includes(val)) {
        candidates.push(val);
      }
    }
  } catch {
    // Ignore outside request context
  }

  return candidates;
}

export function extractRawSessionToken(request) {
  const candidates = collectCandidateTokens(request);
  for (const token of candidates) {
    if (verifySessionToken(token)) {
      return token;
    }
  }
  return candidates[0] || null;
}

/**
 * Checks whether the request carries ANY valid JWT (including a CLIENT JWT),
 * allowing staff routes to return 403 Forbidden (no self-escalation) when a CLIENT tries to hit them.
 */
function hasNonStaffSession(request) {
  const raw = extractRawSessionToken(request);
  if (!raw) return false;
  const payload = verifySessionToken(raw);
  return Boolean(payload && payload.accountType !== 'STAFF');
}

/**
 * Resolves the authenticated STAFF session (`accountType === "STAFF"`).
 * Always loads live role, canHandleMessages, and RBAC permissions from PostgreSQL.
 */
async function findStaffUserWithRetry(userId) {
  const select = {
    id: true,
    name: true,
    email: true,
    role: true,
    canHandleMessages: true,
  };
  try {
    return await prisma.user.findUnique({ where: { id: userId }, select });
  } catch (err) {
    console.warn('Transient DB error reading staff session, retrying once:', err?.message);
    await new Promise((r) => setTimeout(r, 250));
    return prisma.user.findUnique({ where: { id: userId }, select });
  }
}

export async function getAuthenticatedSession(request = null) {
  const candidates = collectCandidateTokens(request);
  for (const token of candidates) {
    const payload = verifyApiToken(token);
    if (
      payload?.sub &&
      (payload.accountType === 'STAFF' || STAFF_ROLES.includes(payload.role))
    ) {
      const dbUser = await findStaffUserWithRetry(payload.sub);
      if (dbUser && STAFF_ROLES.includes(dbUser.role)) {
        const permissions = await getRolePermissionsFromDb(dbUser.role);
        const canHandleMessages =
          dbUser.role === 'OWNER' || Boolean(dbUser.canHandleMessages);
        return {
          accountType: 'STAFF',
          user: {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            role: dbUser.role,
            accountType: 'STAFF',
            canHandleMessages,
            permissions,
          },
        };
      }
    }
  }

  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.id) {
      const dbUser = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          canHandleMessages: true,
        },
      });
      if (dbUser) {
        const livePermissions = await getRolePermissionsFromDb(dbUser.role);
        return {
          accountType: 'STAFF',
          user: {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            role: dbUser.role,
            accountType: 'STAFF',
            canHandleMessages:
              dbUser.role === 'OWNER' || Boolean(dbUser.canHandleMessages),
            permissions: livePermissions,
          },
        };
      }
    }
  } catch {
    // Ignore if outside NextAuth context
  }

  return null;
}

export function canUserHandleMessages(user) {
  return Boolean(
    user &&
      user.accountType === 'STAFF' &&
      (user.role === 'OWNER' || user.canHandleMessages === true)
  );
}

/**
 * Validates an API session against a required permission.
 */
export function checkApiPermission(session, permission) {
  if (!session || !session.user || session.accountType !== 'STAFF') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!hasPermission(session.user, permission)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return null;
}

/**
 * Requires an authenticated STAFF user (`accountType === "STAFF"`).
 * Returns 403 Forbidden if a CLIENT session attempts to access a staff route.
 */
export async function requireApiAuth(request = null) {
  const session = await getAuthenticatedSession(request);
  if (!session || !session.user || session.accountType !== 'STAFF') {
    const status = hasNonStaffSession(request) ? 403 : 401;
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: status === 403 ? 'Forbidden' : 'Unauthorized' },
        { status }
      ),
    };
  }
  return { session, errorResponse: null };
}

/**
 * Strict STAFF + Role check returning 403 Forbidden whenever `accountType !== "STAFF"`
 * or the user lacks the required role (e.g. `OWNER`).
 */
export async function requireStaffRole(allowedRoles, request = null) {
  const session = await getAuthenticatedSession(request);
  if (!session || !session.user || session.accountType !== 'STAFF') {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }

  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  if (!roles.includes(session.user.role)) {
    return {
      session,
      errorResponse: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }

  return { session, errorResponse: null };
}

/**
 * Loads the current authenticated STAFF user and verifies the required permission against live DB rules.
 */
export async function requireApiPermission(permission, request = null) {
  const session = await getAuthenticatedSession(request);
  if (!session || !session.user || session.accountType !== 'STAFF') {
    const status = hasNonStaffSession(request) ? 403 : 401;
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: status === 403 ? 'Forbidden' : 'Unauthorized' },
        { status }
      ),
    };
  }

  const livePermissions = Array.isArray(session.user.permissions)
    ? session.user.permissions
    : await getRolePermissionsFromDb(session.user.role);
  session.user.permissions = livePermissions;

  if (session.user.role !== 'OWNER' && !livePermissions.includes(permission)) {
    return {
      session,
      errorResponse: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }

  return { session, errorResponse: null };
}
