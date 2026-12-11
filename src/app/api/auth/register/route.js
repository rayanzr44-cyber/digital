import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { signClientToken } from '@/lib/jwt';
import {
  attachUnifiedSessionCookie,
  PUBLIC_CLIENT_SELECT,
} from '@/lib/clientAuth';
import {
  getAuthErrorMessage,
  isValidRegistrationIdentifier,
  resolveRequestLocale,
} from '@/lib/authMessages';

/**
 * Public Client Registration (`POST /api/auth/register` & `POST /api/client/register`):
 * - Accepts `username` (or `identifier` / `email`) and `password`.
 * - Explicitly whitelists ONLY the identifier and password (ignoring `role`, `isAdmin`, `accountType`).
 * - Always creates a `Client` record and sets a cross-device `httpOnly` `session_token` cookie.
 * - Returns clear HTTP status codes (400, 409, 503) and localized error messages (EN/FR/AR).
 */
export async function POST(request) {
  let locale = resolveRequestLocale(request);

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          code: 'INVALID_JSON',
          error: getAuthErrorMessage('INVALID_JSON', locale),
        },
        { status: 400 }
      );
    }

    locale = resolveRequestLocale(request, body?.locale);

    // Strict input whitelist: ONLY username/identifier/email & password
    const rawUsername =
      typeof body?.username === 'string' && body.username.trim()
        ? body.username.trim()
        : typeof body?.identifier === 'string' && body.identifier.trim()
          ? body.identifier.trim()
          : typeof body?.email === 'string' && body.email.trim()
            ? body.email.trim()
            : '';

    const password = typeof body?.password === 'string' ? body.password : '';

    if (!rawUsername || !password) {
      return NextResponse.json(
        {
          code: 'MISSING_CREDENTIALS',
          error: getAuthErrorMessage('MISSING_CREDENTIALS', locale),
        },
        { status: 400 }
      );
    }

    if (!isValidRegistrationIdentifier(rawUsername)) {
      return NextResponse.json(
        {
          code: 'INVALID_IDENTIFIER',
          error: getAuthErrorMessage('INVALID_IDENTIFIER', locale),
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        {
          code: 'PASSWORD_TOO_SHORT',
          error: getAuthErrorMessage('PASSWORD_TOO_SHORT', locale),
        },
        { status: 400 }
      );
    }

    // Prevent collisions with existing Client usernames or Staff identifiers
    const [existingClient, existingStaff] = await Promise.all([
      prisma.client.findFirst({
        where: {
          username: { equals: rawUsername, mode: 'insensitive' },
        },
        select: { id: true },
      }),
      prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: rawUsername, mode: 'insensitive' } },
            { name: { equals: rawUsername, mode: 'insensitive' } },
          ],
        },
        select: { id: true },
      }),
    ]);

    if (existingClient || existingStaff) {
      return NextResponse.json(
        {
          code: 'USERNAME_TAKEN',
          error: getAuthErrorMessage('USERNAME_TAKEN', locale),
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const createdClient = await prisma.client.create({
      data: {
        username: rawUsername,
        passwordHash,
        visitCount: 1,
        lastVisitAt: new Date(),
      },
      select: PUBLIC_CLIENT_SELECT,
    });

    const safeClient = {
      ...createdClient,
      accountType: 'CLIENT',
      role: 'CLIENT',
      canHandleMessages: false,
    };

    const { token, expiresIn, expiresAt } = signClientToken(safeClient);
    const response = NextResponse.json(
      {
        authenticated: true,
        accountType: 'CLIENT',
        role: 'CLIENT',
        canHandleMessages: false,
        expiresIn,
        expiresAt,
        client: safeClient,
        user: null,
      },
      {
        status: 201,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );

    return attachUnifiedSessionCookie(response, token, expiresIn, {
      clientId: safeClient.id,
      request,
    });
  } catch (error) {
    if (error?.code === 'P2002') {
      return NextResponse.json(
        {
          code: 'USERNAME_TAKEN',
          error: getAuthErrorMessage('USERNAME_TAKEN', locale),
        },
        { status: 409 }
      );
    }

    const isDbError =
      typeof error?.code === 'string' && error.code.startsWith('P1');
    console.error('Error registering client:', error);

    return NextResponse.json(
      {
        code: isDbError ? 'DB_ERROR' : 'AUTH_FAILED',
        error: getAuthErrorMessage(
          isDbError ? 'DB_ERROR' : 'AUTH_FAILED',
          locale
        ),
      },
      { status: isDbError ? 503 : 500 }
    );
  }
}
