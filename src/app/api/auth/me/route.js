import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthenticatedSession } from '@/lib/apiAuth';
import {
  CLIENT_VISIT_COOKIE,
  getAuthenticatedClient,
  PUBLIC_CLIENT_SELECT,
  readCookieValue,
  setVisitSessionCookie,
} from '@/lib/clientAuth';

export async function GET(request) {
  try {
    // 1. Check for authenticated STAFF session
    const staffSession = await getAuthenticatedSession(request);
    if (staffSession?.user && staffSession.accountType === 'STAFF') {
      return NextResponse.json(
        {
          authenticated: true,
          accountType: 'STAFF',
          role: staffSession.user.role,
          canHandleMessages: staffSession.user.canHandleMessages,
          user: staffSession.user,
          client: null,
        },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    // 2. Check for authenticated CLIENT session
    const client = await getAuthenticatedClient(request);
    if (client) {
      const visitCookie = readCookieValue(request, CLIENT_VISIT_COOKIE);

      if (visitCookie !== client.id) {
        const updated = await prisma.client.update({
          where: { id: client.id },
          data: {
            visitCount: { increment: 1 },
            lastVisitAt: new Date(),
          },
          select: PUBLIC_CLIENT_SELECT,
        });

        const safeClient = {
          ...updated,
          accountType: 'CLIENT',
          role: 'CLIENT',
          canHandleMessages: false,
        };

        const response = NextResponse.json(
          {
            authenticated: true,
            accountType: 'CLIENT',
            role: 'CLIENT',
            canHandleMessages: false,
            client: safeClient,
            user: null,
          },
          { headers: { 'Cache-Control': 'no-store, max-age=0' } }
        );
        return setVisitSessionCookie(response, updated.id);
      }

      return NextResponse.json(
        {
          authenticated: true,
          accountType: 'CLIENT',
          role: 'CLIENT',
          canHandleMessages: false,
          client,
          user: null,
        },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    return NextResponse.json(
      {
        authenticated: false,
        accountType: null,
        role: null,
        canHandleMessages: false,
        user: null,
        client: null,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('Error reading unified session:', error);
    return NextResponse.json(
      {
        authenticated: false,
        accountType: null,
        role: null,
        canHandleMessages: false,
        user: null,
        client: null,
      },
      { status: 500 }
    );
  }
}
