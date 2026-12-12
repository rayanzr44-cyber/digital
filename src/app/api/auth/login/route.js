import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { getRolePermissionsFromDb } from '@/lib/rolePermissionsStore';
import { signApiToken, signClientToken } from '@/lib/jwt';
import {
  attachUnifiedSessionCookie,
  PUBLIC_CLIENT_SELECT,
} from '@/lib/clientAuth';
import {
  getAuthErrorMessage,
  resolveRequestLocale,
} from '@/lib/authMessages';

export const dynamic = 'force-dynamic';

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

    const rawIdentifier =
      typeof body?.identifier === 'string' && body.identifier.trim()
        ? body.identifier.trim()
        : typeof body?.username === 'string' && body.username.trim()
          ? body.username.trim()
          : typeof body?.email === 'string' && body.email.trim()
            ? body.email.trim()
            : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        {
          code: 'MISSING_CREDENTIALS',
          error: getAuthErrorMessage('MISSING_CREDENTIALS', locale),
        },
        { status: 400 }
      );
    }

    // 1. Check Staff / Admin `User` table first (auto-verified, bypasses Client email check)
    const staffCandidates = await prisma.user.findMany({
      where: {
        OR: [
          { email: { equals: rawIdentifier, mode: 'insensitive' } },
          { name: { equals: rawIdentifier, mode: 'insensitive' } },
        ],
      },
    });

    for (const staffUser of staffCandidates) {
      const validStaffPass = await bcrypt.compare(password, staffUser.password);
      if (validStaffPass) {
        const permissions = await getRolePermissionsFromDb(staffUser.role);
        const canHandleMessages =
          staffUser.role === 'OWNER' || Boolean(staffUser.canHandleMessages);

        const safeStaff = {
          id: staffUser.id,
          name: staffUser.name,
          email: staffUser.email,
          role: staffUser.role,
          accountType: 'STAFF',
          canHandleMessages,
          permissions,
        };

        const { token, expiresIn, expiresAt } = signApiToken(safeStaff);

        const response = NextResponse.json(
          {
            authenticated: true,
            accountType: 'STAFF',
            role: safeStaff.role,
            canHandleMessages,
            redirectUrl: '/admin',
            expiresIn,
            expiresAt,
            user: safeStaff,
            client: null,
          },
          { headers: { 'Cache-Control': 'no-store, max-age=0' } }
        );

        return attachUnifiedSessionCookie(response, token, expiresIn, {
          request,
        });
      }
    }

    // 2. Check `Client` table by username OR email (case-insensitive)
    const clientRecord = await prisma.client.findFirst({
      where: {
        OR: [
          { username: { equals: rawIdentifier, mode: 'insensitive' } },
          { email: { equals: rawIdentifier, mode: 'insensitive' } },
        ],
      },
    });

    if (clientRecord) {
      const validClientPass = await bcrypt.compare(
        password,
        clientRecord.passwordHash
      );
      if (validClientPass) {
        // Block unverified Client accounts and prompt them to verify via Gmail
        if (!clientRecord.isVerified) {
          return NextResponse.json(
            {
              code: 'EMAIL_NOT_VERIFIED',
              requiresVerification: true,
              email: clientRecord.email,
              username: clientRecord.username,
              error: getAuthErrorMessage('EMAIL_NOT_VERIFIED', locale),
            },
            { status: 403 }
          );
        }

        let updatedClient = clientRecord;
        try {
          updatedClient = await prisma.client.update({
            where: { id: clientRecord.id },
            data: {
              visitCount: { increment: 1 },
              lastVisitAt: new Date(),
            },
            select: PUBLIC_CLIENT_SELECT,
          });
        } catch (visitErr) {
          console.warn(
            'Non-fatal visitCount update error on login:',
            visitErr?.message
          );
          updatedClient = {
            id: clientRecord.id,
            username: clientRecord.username,
            email: clientRecord.email,
            isVerified: clientRecord.isVerified,
            visitCount: clientRecord.visitCount,
            lastVisitAt: clientRecord.lastVisitAt,
            createdAt: clientRecord.createdAt,
          };
        }

        const safeClient = {
          ...updatedClient,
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
            redirectUrl: '/',
            expiresIn,
            expiresAt,
            client: safeClient,
            user: null,
          },
          { headers: { 'Cache-Control': 'no-store, max-age=0' } }
        );

        return attachUnifiedSessionCookie(response, token, expiresIn, {
          clientId: safeClient.id,
          request,
        });
      }
    }

    return NextResponse.json(
      {
        code: 'INVALID_CREDENTIALS',
        error: getAuthErrorMessage('INVALID_CREDENTIALS', locale),
      },
      { status: 401 }
    );
  } catch (error) {
    const isDbError =
      (typeof error?.code === 'string' && error.code.startsWith('P1')) ||
      error?.name === 'PrismaClientInitializationError';
    console.error('Error during unified login:', error);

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
