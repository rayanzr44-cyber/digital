import { NextResponse } from 'next/server';
import { headers, cookies } from 'next/headers';
import { getServerSession } from 'next-auth';
import prisma from './prisma';
import { authOptions } from './auth';
import { hasPermission } from './permissions';
import { getRolePermissionsFromDb } from './rolePermissionsStore';
import { verifyApiToken } from './jwt';

function extractApiToken(request) {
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
      return bearer;
    }
  }

  let cookieToken = request?.cookies?.get?.('api_token')?.value || null;
  if (!cookieToken) {
    try {
      cookieToken = cookies().get('api_token')?.value || null;
    } catch {
      cookieToken = null;
    }
  }

  return cookieToken;
}

/**
 * Resolves the authenticated session from either:
 * 1. `Authorization: Bearer <jwt>` header (or `api_token` cookie) issued by POST /api/auth/login
 * 2. NextAuth JWT session cookie
 * Always loads live role and RBAC permissions from the SQL database.
 */
export async function getAuthenticatedSession(request = null) {
  const token = extractApiToken(request);
  if (token) {
    const payload = verifyApiToken(token);
    if (payload?.sub) {
      const dbUser = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          canHandleMessages: true,
        },
      });
      if (dbUser) {
        const permissions = await getRolePermissionsFromDb(dbUser.role);
        return {
          user: {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            role: dbUser.role,
            canHandleMessages: Boolean(dbUser.canHandleMessages),
            permissions,
          },
        };
      }
    }
  }

  try {
    const session = await getServerSession(authOptions);
    if (session?.user) {
      const livePermissions = await getRolePermissionsFromDb(session.user.role);
      session.user.permissions = livePermissions;
      return session;
    }
  } catch {
    // Ignore if outside NextAuth context
  }

  return null;
}

/**
 * Validates an API session against a required permission.
 */
export function checkApiPermission(session, permission) {
  if (!session || !session.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!hasPermission(session.user, permission)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return null;
}

export function canUserHandleMessages(user) {
  return Boolean(
    user && (user.role === 'OWNER' || user.canHandleMessages === true)
  );
}

/**
 * Requires any authenticated user (regardless of specific permission).
 */
export async function requireApiAuth(request = null) {
  const session = await getAuthenticatedSession(request);
  if (!session || !session.user) {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  return { session, errorResponse: null };
}

/**
 * Loads the current authenticated user and verifies the required permission against live DB rules.
 */
export async function requireApiPermission(permission, request = null) {
  const session = await getAuthenticatedSession(request);
  if (!session || !session.user) {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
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
