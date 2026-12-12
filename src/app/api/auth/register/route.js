import crypto from 'crypto';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { PUBLIC_CLIENT_SELECT } from '@/lib/clientAuth';
import { sendClientVerificationEmail } from '@/lib/mailer';
import {
  getAuthErrorMessage,
  isValidEmail,
  isValidUsername,
  resolveRequestLocale,
} from '@/lib/authMessages';

/**
 * Public Client Registration (`POST /api/client/register` & `POST /api/auth/register`):
 * - Strictly whitelists ONLY `username`, `email`, and `password` (ignoring `role`, `isAdmin`, `accountType`).
 * - Saves `Client` with `isVerified: false` and a random `verificationToken`.
 * - Dispatches a Gmail HTML verification link: `${NEXT_PUBLIC_APP_URL}/api/auth/verify?token=...`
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

    // Strict input whitelist: ONLY username, email, and password
    const rawUsername =
      typeof body?.username === 'string' ? body.username.trim() : '';
    const rawEmail =
      typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!rawUsername || !rawEmail || !password) {
      return NextResponse.json(
        {
          code: 'MISSING_REGISTER_FIELDS',
          error: getAuthErrorMessage('MISSING_REGISTER_FIELDS', locale),
        },
        { status: 400 }
      );
    }

    if (!isValidUsername(rawUsername)) {
      return NextResponse.json(
        {
          code: 'INVALID_USERNAME',
          error: getAuthErrorMessage('INVALID_USERNAME', locale),
        },
        { status: 400 }
      );
    }

    if (!isValidEmail(rawEmail)) {
      return NextResponse.json(
        {
          code: 'INVALID_EMAIL',
          error: getAuthErrorMessage('INVALID_EMAIL', locale),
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

    // Check uniqueness of both username and email across Client & Staff User tables
    const [clientByUsername, clientByEmail, staffCollision] = await Promise.all([
      prisma.client.findFirst({
        where: { username: { equals: rawUsername, mode: 'insensitive' } },
        select: { id: true },
      }),
      prisma.client.findFirst({
        where: { email: { equals: rawEmail, mode: 'insensitive' } },
        select: { id: true },
      }),
      prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: rawEmail, mode: 'insensitive' } },
            { email: { equals: rawUsername, mode: 'insensitive' } },
            { name: { equals: rawUsername, mode: 'insensitive' } },
          ],
        },
        select: { id: true, email: true },
      }),
    ]);

    if (
      clientByEmail ||
      (staffCollision &&
        staffCollision.email?.toLowerCase() === rawEmail.toLowerCase())
    ) {
      return NextResponse.json(
        {
          code: 'EMAIL_TAKEN',
          error: getAuthErrorMessage('EMAIL_TAKEN', locale),
        },
        { status: 409 }
      );
    }

    if (clientByUsername || staffCollision) {
      return NextResponse.json(
        {
          code: 'USERNAME_TAKEN',
          error: getAuthErrorMessage('USERNAME_TAKEN', locale),
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const createdClient = await prisma.client.create({
      data: {
        username: rawUsername,
        email: rawEmail,
        passwordHash,
        isVerified: false,
        verificationToken,
        visitCount: 1,
        lastVisitAt: new Date(),
      },
      select: PUBLIC_CLIENT_SELECT,
    });

    let requestOrigin = '';
    try {
      requestOrigin = new URL(request.url).origin;
    } catch {
      requestOrigin = '';
    }

    const mailResult = await sendClientVerificationEmail({
      to: rawEmail,
      username: createdClient.username,
      token: verificationToken,
      locale,
      requestOrigin,
    });

    return NextResponse.json(
      {
        requiresVerification: true,
        emailSent: mailResult.sent,
        email: createdClient.email,
        username: createdClient.username,
        message: getAuthErrorMessage(
          mailResult.sent ? 'VERIFICATION_SENT' : 'MAIL_NOT_CONFIGURED',
          locale
        ),
      },
      {
        status: 201,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );
  } catch (error) {
    if (error?.code === 'P2002') {
      const target = String(error?.meta?.target || '').toLowerCase();
      const code = target.includes('email') ? 'EMAIL_TAKEN' : 'USERNAME_TAKEN';
      return NextResponse.json(
        {
          code,
          error: getAuthErrorMessage(code, locale),
        },
        { status: 409 }
      );
    }

    const isDbError =
      (typeof error?.code === 'string' && error.code.startsWith('P1')) ||
      error?.name === 'PrismaClientInitializationError';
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
