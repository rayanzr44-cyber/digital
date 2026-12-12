import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthenticatedClient } from '@/lib/clientAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request) {
  try {
    const client = await getAuthenticatedClient(request);
    if (!client) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const clientOrderWhere = client.email
      ? {
          OR: [
            { clientId: client.id },
            { customerEmail: { equals: client.email, mode: 'insensitive' } },
          ],
        }
      : { clientId: client.id };

    const [orders, settings] = await Promise.all([
      prisma.order.findMany({
        where: clientOrderWhere,
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  nameEn: true,
                  nameFr: true,
                  nameAr: true,
                  image: true,
                },
              },
            },
          },
          assignedTo: {
            select: {
              id: true,
              name: true,
            },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              id: true,
              senderRole: true,
              senderName: true,
              content: true,
              attachmentType: true,
              attachmentName: true,
              isRead: true,
              createdAt: true,
            },
          },
          _count: {
            select: {
              messages: {
                where: {
                  senderRole: 'SELLER',
                  isRead: false,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.setting.findMany({
        where: { key: { in: ['store_name', 'currency'] } },
      }),
    ]);

    const settingsMap = Object.fromEntries(
      settings.map((s) => [s.key, s.value])
    );

    const formattedOrders = orders.map((order) => ({
      ...order,
      unreadCount: order._count?.messages || 0,
    }));

    return NextResponse.json(
      {
        client,
        orders: formattedOrders,
        storeName: settingsMap.store_name || 'Star Services',
        currency: settingsMap.currency || 'DZD',
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('Error fetching client orders:', error);
    return NextResponse.json(
      { error: 'Failed to load orders' },
      { status: 500 }
    );
  }
}
