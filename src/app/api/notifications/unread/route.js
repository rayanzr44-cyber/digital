import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  canUserHandleMessages,
  getAuthenticatedSession,
} from '@/lib/apiAuth';
import { getAuthenticatedClient } from '@/lib/clientAuth';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = (searchParams.get('scope') || '').trim().toLowerCase();

    if (scope === 'seller') {
      const session = await getAuthenticatedSession(request);
      if (!session?.user || !canUserHandleMessages(session.user)) {
        return NextResponse.json(
          { unreadCount: 0, latestOrderIds: [], items: [] },
          { headers: { 'Cache-Control': 'no-store, max-age=0' } }
        );
      }

      const whereOrder =
        session.user.role === 'OWNER'
          ? { status: 'ACCEPTED' }
          : { status: 'ACCEPTED', assignedToId: session.user.id };

      const unreadMessages = await prisma.message.findMany({
        where: {
          senderRole: 'CLIENT',
          isRead: false,
          order: whereOrder,
        },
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
      });

      const unreadCount = await prisma.message.count({
        where: {
          senderRole: 'CLIENT',
          isRead: false,
          order: whereOrder,
        },
      });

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
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    // Default / Client scope
    const client = await getAuthenticatedClient(request);
    if (!client) {
      return NextResponse.json(
        { scope: 'client', unreadCount: 0, latestOrderIds: [], items: [] },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    const [unreadMessages, unreadCount] = await Promise.all([
      prisma.message.findMany({
        where: {
          senderRole: 'SELLER',
          isRead: false,
          order: {
            clientId: client.id,
          },
        },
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
        where: {
          senderRole: 'SELLER',
          isRead: false,
          order: {
            clientId: client.id,
          },
        },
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
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('Error fetching unread notifications:', error);
    return NextResponse.json(
      { unreadCount: 0, latestOrderIds: [], items: [] },
      { status: 500 }
    );
  }
}
