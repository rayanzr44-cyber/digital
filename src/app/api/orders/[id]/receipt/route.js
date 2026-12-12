import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  generateReceiptPdfBuffer,
  buildReceiptSummary,
} from '@/lib/receiptPdf';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    const [order, settings] = await Promise.all([
      prisma.order.findUnique({
        where: { id },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      }),
      prisma.setting.findMany({
        where: {
          key: {
            in: ['store_name', 'currency'],
          },
        },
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

    const orderData = {
      ...order,
      storeName: settingsMap.store_name || 'Star Services',
      currency: settingsMap.currency || 'DZD',
    };

    const { searchParams } = new URL(request.url);
    const format = (searchParams.get('format') || 'pdf').toLowerCase();
    const forceDownload =
      searchParams.get('download') === '1' ||
      searchParams.get('download') === 'true';

    if (format === 'json') {
      return NextResponse.json(buildReceiptSummary(orderData));
    }

    const pdfBuffer = await generateReceiptPdfBuffer(orderData);
    const disposition = forceDownload ? 'attachment' : 'inline';

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposition}; filename="receipt-${order.id}.pdf"`,
        'Content-Length': String(pdfBuffer.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Error generating order receipt:', error);
    return NextResponse.json(
      { error: 'Failed to generate order receipt' },
      { status: 500 }
    );
  }
}
