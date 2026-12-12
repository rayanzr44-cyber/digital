import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { canUserHandleMessages, requireApiAuth } from '@/lib/apiAuth';
import { notifyClient } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  try {
    const { session, errorResponse } = await requireApiAuth(request);
    if (errorResponse) {
      return errorResponse;
    }

    if (!canUserHandleMessages(session.user)) {
      return NextResponse.json(
        { error: 'Forbidden: Messages & Order Chat access is required' },
        { status: 403 }
      );
    }

    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    // Atomic conditional update so two sellers can never claim the same PENDING order
    const claimed = await prisma.order.updateMany({
      where: {
        id,
        status: 'PENDING',
        assignedToId: null,
      },
      data: {
        status: 'ACCEPTED',
        assignedToId: session.user.id,
      },
    });

    if (claimed.count === 0) {
      const existing = await prisma.order.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          assignedToId: true,
          assignedTo: {
            select: { id: true, name: true },
          },
        },
      });

      if (!existing) {
        return NextResponse.json(
          { error: 'Order not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          error: existing.assignedTo?.name
            ? `Order was already accepted by ${existing.assignedTo.name}`
            : 'Order is no longer available to accept',
          status: existing.status,
          assignedTo: existing.assignedTo,
        },
        { status: 409 }
      );
    }

    const updatedOrder = await prisma.order.findUnique({
      where: { id },
      include: {
        client: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
        items: {
          include: {
            product: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    const recipientEmail =
      updatedOrder?.client?.email || updatedOrder?.customerEmail || '';
    if (recipientEmail) {
      let requestOrigin = '';
      try {
        requestOrigin = new URL(request.url).origin;
      } catch {
        requestOrigin = '';
      }

      // Strictly await email notification BEFORE returning NextResponse on Vercel Serverless
      try {
        await notifyClient({
          toEmail: recipientEmail,
          username:
            updatedOrder?.customerName ||
            updatedOrder?.client?.username ||
            'Client',
          orderId: updatedOrder.id,
          eventType: 'accepted',
          sellerName: session.user.name || 'Star Services',
          requestOrigin,
        });
      } catch (mailErr) {
        console.error('MAILER ERROR notifying client on order accept:', mailErr);
      }
    }

    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error) {
    console.error('Error accepting order:', error);
    return NextResponse.json(
      { error: 'Failed to accept order' },
      { status: 500 }
    );
  }
}
