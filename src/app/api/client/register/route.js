import crypto from 'crypto';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { PUBLIC_CLIENT_SELECT } from '@/lib/clientAuth';
import { sendVerificationEmail } from '@/lib/mailer';
import {
  getAuthErrorMessage,
  isValidEmail,
  isValidUsername,
  resolveRequestLocale,
} from '@/lib/authMessages';

export const dynamic = 'force-dynamic';

/**
 * Public Client Registration (`POST /api/client/register`):
 * - Strictly whitelists ONLY `username`, `email`, and `password` (ignoring `role`, `isAdmin`, `accountType`).
 * - Creates (or refreshes if unverified) the `Client` with `isVerified: false` and a 32-byte hex `verificationToken`.
 * - Strictly `await`s `sendVerificationEmail(...)` BEFORE returning `NextResponse` so Vercel Serverless
 *   never terminates the SMTP handshake prematurely.
 * - Logs and returns a clear error status (502 / 503) if `sendVerificationEmail` throws so it never fails silently.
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
        select: { id: true, isVerified: true, email: true },
      }),
      prisma.client.findFirst({
        where: { email: { equals: rawEmail, mode: 'insensitive' } },
        select: { id: true, isVerified: true, username: true },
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

    // Allow retrying registration when the exact same unverified client account is retrying email delivery
    const isSameUnverifiedRetry =
      clientByEmail &&
      clientByUsername &&
      clientByEmail.id === clientByUsername.id &&
      clientByEmail.isVerified === false &&
      !staffCollision;

    if (!isSameUnverifiedRetry) {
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
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const savedClient = isSameUnverifiedRetry
      ? await prisma.client.update({
          where: { id: clientByEmail.id },
          data: {
            passwordHash,
            verificationToken,
            isVerified: false,
            lastVisitAt: new Date(),
          },
          select: PUBLIC_CLIENT_SELECT,
        })
      : await prisma.client.create({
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

    // Strictly await SMTP dispatch BEFORE returning NextResponse (required on Vercel Serverless)
    try {
      await sendVerificationEmail(
        savedClient.email,
        savedClient.username,
        verificationToken,
        { locale, requestOrigin }
      );
    } catch (mailErr) {
      console.error('MAILER ERROR during client registration:', mailErr);
      const isNotConfigured = mailErr?.code === 'MAIL_NOT_CONFIGURED';
      const errCode = isNotConfigured
        ? 'MAIL_NOT_CONFIGURED'
        : 'EMAIL_SEND_FAILED';

      return NextResponse.json(
        {
          code: errCode,
          requiresVerification: true,
          emailSent: false,
          email: savedClient.email,
          username: savedClient.username,
          error: getAuthErrorMessage(errCode, locale),
        },
        {
          status: isNotConfigured ? 503 : 502,
          headers: { 'Cache-Control': 'no-store, max-age=0' },
        }
      );
    }

    return NextResponse.json(
      {
        requiresVerification: true,
        emailSent: true,
        email: savedClient.email,
        username: savedClient.username,
        message: getAuthErrorMessage('VERIFICATION_SENT', locale),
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
