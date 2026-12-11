import { NextResponse } from 'next/server';
import { PERMISSIONS } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';
import {
  getWhatsAppData,
  sendOrderToVendorWhatsApp,
} from '@/lib/whatsapp';
import { generateReceiptPdfBuffer } from '@/lib/receiptPdf';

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

    const origin = new URL(request.url).origin;
    const data = await getWhatsAppData(id, origin);
    return NextResponse.json({
      orderId: id,
      configured: data.configured,
      recipients: data.recipients,
      storeName: data.storeName,
      currency: data.currency,
      receiptPdfUrl: data.receiptPdfUrl,
      message: data.message,
    });
  } catch (error) {
    if (error?.message === 'Order not found') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    console.error('Error building WhatsApp summary:', error);
    return NextResponse.json(
      { error: 'Failed to build WhatsApp summary' },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.MANAGE_ORDERS,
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

    const origin = new URL(request.url).origin;
    const data = await getWhatsAppData(id, origin);
    const filename = `receipt-${data.order.id}.pdf`;
    const pdfBuffer = await generateReceiptPdfBuffer({
      ...data.order,
      storeName: data.storeName,
      currency: data.currency,
    });

    const result = await sendOrderToVendorWhatsApp({
      order: data.order,
      storeName: data.storeName,
      currency: data.currency,
      pdfBuffer,
      filename,
      receiptPdfUrl: data.receiptPdfUrl,
      recipients: data.recipients,
    });

    return NextResponse.json({
      orderId: id,
      attempted: result.attempted,
      sent: result.sent,
      provider: result.provider,
      recipientCount: result.recipientCount,
      sentCount: result.sentCount,
      failedCount: result.failedCount,
      results: result.results,
      receiptPdfUrl: data.receiptPdfUrl,
    });
  } catch (error) {
    if (error?.message === 'Order not found') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    console.error('Error dispatching WhatsApp notification:', error);
    return NextResponse.json(
      { error: 'Failed to dispatch WhatsApp notification' },
      { status: 500 }
    );
  }
}
