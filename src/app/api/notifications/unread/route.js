import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  canUserHandleMessages,
  getAuthenticatedSession,
} from '@/lib/apiAuth';
import { getAuthenticatedClient } from '@/lib/clientAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedScope = (searchParams.get('scope') || '').trim().toLowerCase();

    // Auto-detect Staff vs Client from the unified session cookie unless scope explicitly forces 'client'
    const staffSession =
      requestedScope === 'client'
        ? null
        : await getAuthenticatedSession(request);

    if (requestedScope === 'seller' || staffSession?.user) {
      if (!staffSession?.user || !canUserHandleMessages(staffSession.user)) {
        return NextResponse.json(
          { scope: 'seller', unreadCount: 0, latestOrderIds: [], items: [] },
          { headers: NO_STORE_HEADERS }
        );
      }

      const whereOrder =
        staffSession.user.role === 'OWNER'
          ? { status: { in: ['PENDING', 'ACCEPTED', 'COMPLETED'] } }
          : {
              status: { in: ['ACCEPTED', 'COMPLETED'] },
              assignedToId: staffSession.user.id,
            };

      const whereUnreadSeller = {
        senderRole: 'CLIENT',
        isRead: false,
        order: whereOrder,
      };

      const [unreadMessages, unreadCount] = await Promise.all([
        prisma.message.findMany({
          where: whereUnreadSeller,
          select: {
            id: true,
            orderId: true,
            senderName: true,
            content: true,
            attachmentType: true,
            attachmentName: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 25,
        }),
        prisma.message.count({
          where: whereUnreadSeller,
        }),
      ]);

      const seenOrders = new Set();
      const items = [];
      for (const msg of unreadMessages) {
        if (!seenOrders.has(msg.orderId)) {
          seenOrders.add(msg.orderId);
          items.push(msg);
        }
      }

      return NextResponse.json(
        {
          scope: 'seller',
          unreadCount,
          latestOrderIds: Array.from(seenOrders),
          items: items.slice(0, 8),
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    // Client scope (explicit ?scope=client or auto-detected logged-in Client)
    const client = await getAuthenticatedClient(request);
    if (!client) {
      return NextResponse.json(
        { scope: 'client', unreadCount: 0, latestOrderIds: [], items: [] },
        { headers: NO_STORE_HEADERS }
      );
    }

    const clientOrderFilter = client.email
      ? {
          OR: [
            { clientId: client.id },
            { customerEmail: { equals: client.email, mode: 'insensitive' } },
          ],
        }
      : { clientId: client.id };

    const whereUnreadClient = {
      senderRole: 'SELLER',
      isRead: false,
      order: clientOrderFilter,
    };

    const [unreadMessages, unreadCount] = await Promise.all([
      prisma.message.findMany({
        where: whereUnreadClient,
        select: {
          id: true,
          orderId: true,
          senderName: true,
          content: true,
          attachmentType: true,
          attachmentName: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      prisma.message.count({
        where: whereUnreadClient,
      }),
    ]);

    const seenOrders = new Set();
    const items = [];
    for (const msg of unreadMessages) {
      if (!seenOrders.has(msg.orderId)) {
        seenOrders.add(msg.orderId);
        items.push(msg);
      }
    }

    return NextResponse.json(
      {
        scope: 'client',
        unreadCount,
        latestOrderIds: Array.from(seenOrders),
        items: items.slice(0, 8),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Error fetching unread notifications:', error);
    return NextResponse.json(
      { unreadCount: 0, latestOrderIds: [], items: [] },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
