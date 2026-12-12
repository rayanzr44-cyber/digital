import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { resolvePublicAppUrl } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  let requestOrigin = '';
  try {
    requestOrigin = new URL(request.url).origin;
  } catch {
    requestOrigin = '';
  }
  const appBase = resolvePublicAppUrl(requestOrigin);

  try {
    const { searchParams } = new URL(request.url);
    const token = (searchParams.get('token') || '').trim();

    if (!token || token.length < 16) {
      return NextResponse.redirect(`${appBase}/login?verified=invalid`);
    }

    const client = await prisma.client.findUnique({
      where: { verificationToken: token },
      select: { id: true, isVerified: true },
    });

    if (!client) {
      return NextResponse.redirect(`${appBase}/login?verified=invalid`);
    }

    await prisma.client.update({
      where: { id: client.id },
      data: {
        isVerified: true,
        verificationToken: null,
      },
    });

    return NextResponse.redirect(`${appBase}/login?verified=true`);
  } catch (error) {
    console.error('Error verifying client email token:', error);
    return NextResponse.redirect(`${appBase}/login?verified=error`);
  }
}
