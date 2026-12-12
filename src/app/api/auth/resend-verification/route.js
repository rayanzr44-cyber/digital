import crypto from 'crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendVerificationEmail } from '@/lib/mailer';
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

    const rawLookup =
      typeof body?.email === 'string' && body.email.trim()
        ? body.email.trim()
        : typeof body?.identifier === 'string' && body.identifier.trim()
          ? body.identifier.trim()
          : typeof body?.username === 'string' && body.username.trim()
            ? body.username.trim()
            : '';

    if (!rawLookup) {
      return NextResponse.json(
        {
          code: 'ACCOUNT_NOT_FOUND',
          error: getAuthErrorMessage('ACCOUNT_NOT_FOUND', locale),
        },
        { status: 400 }
      );
    }

    const client = await prisma.client.findFirst({
      where: {
        OR: [
          { email: { equals: rawLookup, mode: 'insensitive' } },
          { username: { equals: rawLookup, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        username: true,
        email: true,
        isVerified: true,
      },
    });

    if (!client) {
      return NextResponse.json(
        {
          code: 'ACCOUNT_NOT_FOUND',
          error: getAuthErrorMessage('ACCOUNT_NOT_FOUND', locale),
        },
        { status: 404 }
      );
    }

    if (client.isVerified) {
      return NextResponse.json({
        alreadyVerified: true,
        message: getAuthErrorMessage('ALREADY_VERIFIED', locale),
      });
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    await prisma.client.update({
      where: { id: client.id },
      data: { verificationToken },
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
        client.email,
        client.username,
        verificationToken,
        { locale, requestOrigin }
      );
    } catch (mailErr) {
      console.error('MAILER ERROR during resend-verification:', mailErr);
      const isNotConfigured = mailErr?.code === 'MAIL_NOT_CONFIGURED';
      const errCode = isNotConfigured
        ? 'MAIL_NOT_CONFIGURED'
        : 'EMAIL_SEND_FAILED';

      return NextResponse.json(
        {
          code: errCode,
          error: getAuthErrorMessage(errCode, locale),
        },
        { status: isNotConfigured ? 503 : 502 }
      );
    }

    return NextResponse.json({
      sent: true,
      email: client.email,
      message: getAuthErrorMessage('RESEND_SUCCESS', locale),
    });
  } catch (error) {
    console.error('Error resending verification email:', error);
    return NextResponse.json(
      {
        code: 'AUTH_FAILED',
        error: getAuthErrorMessage('AUTH_FAILED', locale),
      },
      { status: 500 }
    );
  }
}
