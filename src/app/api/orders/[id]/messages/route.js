import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  canUserHandleMessages,
  getAuthenticatedSession,
} from '@/lib/apiAuth';

export async function GET(request, { params }) {
  try {
    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    const [session, order, settings] = await Promise.all([
      getAuthenticatedSession(request),
      prisma.order.findUnique({
        where: { id },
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
            orderBy: { createdAt: 'asc' },
          },
        },
      }),
      prisma.setting.findMany({
        where: { key: { in: ['store_name', 'currency'] } },
      }),
    ]);

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    const settingsMap = Object.fromEntries(
      settings.map((s) => [s.key, s.value])
    );
    const storeName = settingsMap.store_name || 'Star Services';
    const currency = settingsMap.currency || 'DZD';

    const isSeller = Boolean(session?.user);
    if (isSeller && !canUserHandleMessages(session.user)) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to view order messages' },
        { status: 403 }
      );
    }

    const safeOrder = {
      id: order.id,
      status: order.status,
      customerName: order.customerName,
      ...(isSeller
        ? {
            customerPhone: order.customerPhone,
            customerEmail: order.customerEmail,
          }
        : {}),
      totalAmount: order.totalAmount,
      assignedToId: order.assignedToId,
      assignedTo: order.assignedTo,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items,
    };

    return NextResponse.json(
      {
        order: safeOrder,
        messages: order.messages,
        storeName,
        currency,
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching order messages:', error);
    return NextResponse.json(
      { error: 'Failed to load order chat' },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  try {
    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      );
    }

    const rawContent = typeof body?.content === 'string' ? body.content.trim() : '';
    if (!rawContent) {
      return NextResponse.json(
        { error: 'Message content cannot be empty' },
        { status: 400 }
      );
    }
    if (rawContent.length > 2000) {
      return NextResponse.json(
        { error: 'Message is too long (maximum 2000 characters)' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        customerName: true,
        assignedToId: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    if (order.status !== 'ACCEPTED') {
      return NextResponse.json(
        {
          error:
            order.status === 'PENDING'
              ? 'Chat is locked until a seller accepts this order'
              : 'Chat is closed because this order is no longer active',
          status: order.status,
        },
        { status: 403 }
      );
    }

    const requestedRole = String(body?.senderRole || '').trim().toUpperCase();
    const session = await getAuthenticatedSession(request);

    if (session?.user && !canUserHandleMessages(session.user)) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to handle order messages' },
        { status: 403 }
      );
    }

    let senderRole = 'CLIENT';
    let senderName = order.customerName || 'Client';

    if (requestedRole === 'SELLER') {
      if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      if (!canUserHandleMessages(session.user)) {
        return NextResponse.json(
          { error: 'Forbidden: Messages access is required' },
          { status: 403 }
        );
      }
      if (
        order.assignedToId &&
        order.assignedToId !== session.user.id &&
        session.user.role !== 'OWNER'
      ) {
        return NextResponse.json(
          { error: 'This order is assigned to another seller' },
          { status: 403 }
        );
      }
      senderRole = 'SELLER';
      senderName = session.user.name || 'Seller';
    }

    const createdMessage = await prisma.message.create({
      data: {
        orderId: order.id,
        senderRole,
        senderName,
        content: rawContent,
      },
    });

    return NextResponse.json(createdMessage, { status: 201 });
  } catch (error) {
    console.error('Error sending order message:', error);
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    );
  }
}
