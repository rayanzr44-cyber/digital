import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const VISITOR_COOKIE = 'star_vid';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

function sanitizeVisitorKey(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned.length >= 8 ? cleaned : '';
}

function sanitizePath(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('/')) return '/';
  return raw.slice(0, 120);
}

export async function POST(request) {
  try {
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const cookieKey = sanitizeVisitorKey(request.cookies.get(VISITOR_COOKIE)?.value);
    const bodyKey = sanitizeVisitorKey(body?.visitorKey);
    const visitorKey =
      cookieKey || bodyKey || `v_${crypto.randomBytes(12).toString('hex')}`;
    const firstPath = sanitizePath(body?.path);
    const nowIso = new Date().toISOString();
    const rowId = `vis_${crypto.randomBytes(10).toString('hex')}`;

    await prisma.$executeRaw`
      INSERT INTO "StoreVisitor" ("id", "visitorKey", "firstPath", "visitCount", "lastSeenAt", "createdAt")
      VALUES (${rowId}, ${visitorKey}, ${firstPath}, 1, ${nowIso}, ${nowIso})
      ON CONFLICT("visitorKey") DO UPDATE SET
        "visitCount" = "StoreVisitor"."visitCount" + 1,
        "lastSeenAt" = ${nowIso}
    `;

    const response = NextResponse.json(
      { ok: true, tracked: true },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );

    if (!cookieKey) {
      response.cookies.set(VISITOR_COOKIE, visitorKey, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: ONE_YEAR_SECONDS,
      });
    }

    return response;
  } catch (error) {
    console.error('Error tracking store visitor:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to record visit' },
      { status: 500 }
    );
  }
}
