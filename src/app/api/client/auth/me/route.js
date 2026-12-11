import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  CLIENT_VISIT_COOKIE,
  getAuthenticatedClient,
  PUBLIC_CLIENT_SELECT,
  readCookieValue,
  setVisitSessionCookie,
} from '@/lib/clientAuth';

export async function GET(request) {
  try {
    const client = await getAuthenticatedClient(request);
    if (!client) {
      return NextResponse.json(
        { client: null },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    const visitCookie = readCookieValue(request, CLIENT_VISIT_COOKIE);

    // If this browser session hasn't recorded a visit yet, increment visitCount once
    if (visitCookie !== client.id) {
      const updated = await prisma.client.update({
        where: { id: client.id },
        data: {
          visitCount: { increment: 1 },
          lastVisitAt: new Date(),
        },
        select: PUBLIC_CLIENT_SELECT,
      });
      const response = NextResponse.json(
        { client: updated },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
      return setVisitSessionCookie(response, updated.id);
    }

    return NextResponse.json(
      { client },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('Error checking client session:', error);
    return NextResponse.json({ client: null }, { status: 500 });
  }
}
