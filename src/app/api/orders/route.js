import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PERMISSIONS } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';
import { generateReceiptPdfBuffer } from '@/lib/receiptPdf';
import { sendOrderToVendorWhatsApp } from '@/lib/whatsapp';

const VALID_STATUSES = new Set(['PENDING', 'COMPLETED', 'CANCELLED']);

export async function GET(request) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.VIEW_ORDERS,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get('status')?.trim().toUpperCase();
    const where = {};

    if (statusFilter) {
      if (!VALID_STATUSES.has(statusFilter)) {
        return NextResponse.json(
          { error: 'Invalid status filter. Allowed: PENDING, COMPLETED, CANCELLED' },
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
      locale = 'en',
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

      const qty = parseInt(item.quantity, 10);
      if (!Number.isInteger(qty) || qty <= 0) {
        return NextResponse.json(
          { error: `Invalid quantity for product ${item.productId}` },
          { status: 400 }
        );
      }

      const productId = item.productId.trim();
      requestedByProduct.set(
        productId,
        (requestedByProduct.get(productId) || 0) + qty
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
          paymentMethod: 'WHATSAPP',
          status: 'PENDING',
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

    // 1. Generate compact 80mm cash-register PDF receipt ticket immediately on the server
    const receiptFilename = `receipt-${createdOrder.id}.pdf`;
    const pdfBuffer = await generateReceiptPdfBuffer({
      ...createdOrder,
      storeName,
      currency,
    });

    const reqOrigin = new URL(request.url).origin.replace(/\/$/, '');
    const relativePdfUrl = `/api/orders/${createdOrder.id}/receipt`;
    const relativeDownloadUrl = `/api/orders/${createdOrder.id}/receipt?download=1`;
    const absolutePdfUrl = `${reqOrigin}${relativePdfUrl}`;

    // 2. Automatically dispatch order summary + attached PDF receipt to ALL saved vendor WhatsApp numbers
    const dispatchTask = sendOrderToVendorWhatsApp({
      order: createdOrder,
      storeName,
      currency,
      pdfBuffer,
      filename: receiptFilename,
      receiptPdfUrl: absolutePdfUrl,
      locale,
    }).catch((dispatchError) => {
      console.error('Automatic WhatsApp dispatch failed:', dispatchError);
      return { attempted: true, sent: false, sentCount: 0, failedCount: 0, recipientCount: 0 };
    });

    // Keep checkout responsive: wait briefly for Green-API, then let remaining uploads finish in the background
    const backgroundTimeout = new Promise((resolve) =>
      setTimeout(() => resolve({ queuedInBackground: true }), 4000)
    );
    const dispatchOutcome = await Promise.race([
      dispatchTask,
      backgroundTimeout,
    ]);

    return NextResponse.json(
      {
        ...createdOrder,
        storeName,
        currency,
        receipt: {
          filename: receiptFilename,
          pdfUrl: relativePdfUrl,
          absolutePdfUrl,
          downloadUrl: relativeDownloadUrl,
          jsonUrl: `/api/orders/${createdOrder.id}/receipt?format=json`,
        },
        whatsapp: dispatchOutcome.queuedInBackground
          ? {
              autoDispatched: true,
              status: 'DISPATCHING_IN_BACKGROUND',
            }
          : {
              autoDispatched: true,
              status: dispatchOutcome.sent
                ? 'SENT'
                : dispatchOutcome.attempted
                  ? 'FAILED'
                  : 'NOT_CONFIGURED',
              attempted: dispatchOutcome.attempted,
              sent: dispatchOutcome.sent,
              recipientCount: dispatchOutcome.recipientCount,
              sentCount: dispatchOutcome.sentCount,
              failedCount: dispatchOutcome.failedCount,
            },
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
