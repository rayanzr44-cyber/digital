import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { canUserHandleMessages, requireApiAuth } from '@/lib/apiAuth';
import { getAuthenticatedClient } from '@/lib/clientAuth';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = new Set(['PENDING', 'ACCEPTED', 'COMPLETED', 'CANCELLED']);

export async function GET(request) {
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

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get('status')?.trim().toUpperCase();
    const where = {};

    if (statusFilter) {
      if (!VALID_STATUSES.has(statusFilter)) {
        return NextResponse.json(
          {
            error:
              'Invalid status filter. Allowed: PENDING, ACCEPTED, COMPLETED, CANCELLED',
          },
          { status: 400 }
        );
      }
      where.status = statusFilter;
    }

    const orders = await prisma.order.findMany({
      where,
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
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        _count: {
          select: { messages: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      );
    }

    const {
      customerName,
      customerEmail = '',
      customerPhone,
      items,
    } = body || {};

    if (!customerName || typeof customerName !== 'string' || !customerName.trim()) {
      return NextResponse.json(
        { error: 'Customer name is required' },
        { status: 400 }
      );
    }

    if (!customerPhone || typeof customerPhone !== 'string' || !customerPhone.trim()) {
      return NextResponse.json(
        { error: 'Customer phone is required' },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Order must contain at least one item' },
        { status: 400 }
      );
    }

    const requestedByProduct = new Map();
    for (const item of items) {
      if (!item?.productId || typeof item.productId !== 'string') {
        return NextResponse.json(
          { error: 'Each order item must have a valid productId' },
          { status: 400 }
        );
      }

      const rawQty = Number(item.quantity);
      if (!Number.isInteger(rawQty) || rawQty <= 0) {
        return NextResponse.json(
          { error: `Invalid quantity for product ${item.productId}` },
          { status: 400 }
        );
      }

      const productId = item.productId.trim();
      requestedByProduct.set(
        productId,
        (requestedByProduct.get(productId) || 0) + rawQty
      );
    }

    const productIds = Array.from(requestedByProduct.keys());
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const [productId, qty] of requestedByProduct.entries()) {
      const product = productMap.get(productId);
      if (!product) {
        return NextResponse.json(
          { error: `Product not found: ${productId}` },
          { status: 404 }
        );
      }
      if (product.quantity < qty) {
        return NextResponse.json(
          {
            error: `Insufficient stock for "${product.nameEn}". Available: ${product.quantity}, requested: ${qty}`,
          },
          { status: 400 }
        );
      }
    }

    let rawTotal = 0;
    const orderItemsData = [];

    for (const [productId, qty] of requestedByProduct.entries()) {
      const product = productMap.get(productId);
      rawTotal += product.price * qty;
      orderItemsData.push({
        productId,
        quantity: qty,
        price: product.price,
      });
    }

    const totalAmount = Math.round(rawTotal * 100) / 100;

    const loggedInClient = await getAuthenticatedClient(request);

    const createdOrder = await prisma.$transaction(async (tx) => {
      for (const item of orderItemsData) {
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
          const current = productMap.get(item.productId);
          throw new Error(
            `INSUFFICIENT_STOCK:${current?.nameEn || item.productId}`
          );
        }
      }

      return tx.order.create({
        data: {
          customerName: customerName.trim(),
          customerEmail:
            typeof customerEmail === 'string' ? customerEmail.trim() : '',
          customerPhone: customerPhone.trim(),
          paymentMethod: 'IN_APP_CHAT',
          status: 'PENDING',
          clientId: loggedInClient?.id || null,
          assignedToId: null,
          totalAmount,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });
    });

    const settings = await prisma.setting.findMany({
      where: {
        key: {
          in: ['store_name', 'currency'],
        },
      },
    });
    const settingsMap = Object.fromEntries(
      settings.map((s) => [s.key, s.value])
    );

    const storeName = settingsMap.store_name || 'Star Services';
    const currency = settingsMap.currency || 'DZD';

    return NextResponse.json(
      {
        ...createdOrder,
        storeName,
        currency,
        redirectUrl: `/orders/${createdOrder.id}`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error?.message?.startsWith('INSUFFICIENT_STOCK:')) {
      const productName = error.message.slice('INSUFFICIENT_STOCK:'.length);
      return NextResponse.json(
        { error: `Insufficient stock for "${productName}"` },
        { status: 400 }
      );
    }

    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    );
  }
}
