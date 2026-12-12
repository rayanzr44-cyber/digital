import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PERMISSIONS, hasPermission } from '@/lib/permissions';
import { requireApiAuth, requireApiPermission } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = ['PENDING', 'ACCEPTED', 'COMPLETED', 'CANCELLED'];

export async function GET(request, { params }) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.VIEW_ORDERS,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const id = params?.id;

    if (!id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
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

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    return NextResponse.json(
      { error: 'Failed to fetch order' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { session, errorResponse } = await requireApiAuth(request);
    if (errorResponse) {
      return errorResponse;
    }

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

    const { status } = body || {};

    if (!status || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        {
          error: `Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const existingOrder = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!existingOrder) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    const canManageOrders = hasPermission(session.user, PERMISSIONS.MANAGE_ORDERS);
    const isAssignedSeller = existingOrder.assignedToId === session.user.id;

    if (!canManageOrders && !(isAssignedSeller && status === 'COMPLETED')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      if (status === 'CANCELLED' && existingOrder.status !== 'CANCELLED') {
        for (const item of existingOrder.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              quantity: { increment: item.quantity },
            },
          });
        }
      }

      if (existingOrder.status === 'CANCELLED' && status !== 'CANCELLED') {
        for (const item of existingOrder.items) {
          const updated = await tx.product.updateMany({
            where: {
              id: item.productId,
              quantity: { gte: item.quantity },
            },
            data: {
              quantity: { decrement: item.quantity },
            },
          });
          if (updated.count === 0) {
            throw new Error(
              `INSUFFICIENT_STOCK:${item.product?.nameEn || item.productId}`
            );
          }
        }
      }

      return tx.order.update({
        where: { id },
        data: { status },
        include: {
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
    });

    return NextResponse.json(updatedOrder);
  } catch (error) {
    if (error?.message?.startsWith('INSUFFICIENT_STOCK:')) {
      const productName = error.message.slice('INSUFFICIENT_STOCK:'.length);
      return NextResponse.json(
        { error: `Insufficient stock to reactivate "${productName}"` },
        { status: 400 }
      );
    }
    console.error('Error updating order:', error);
    return NextResponse.json(
      { error: 'Failed to update order' },
      { status: 500 }
    );
  }
}
