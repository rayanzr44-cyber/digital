import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  canUserHandleMessages,
  getAuthenticatedSession,
} from '@/lib/apiAuth';
import { notifyClient } from '@/lib/mailer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024; // 3MB strict limit

const ALLOWED_MIME_TYPES = {
  'image/png': 'image',
  'image/jpeg': 'image',
  'image/webp': 'image',
  'application/pdf': 'pdf',
};

function verifyMagicBytes(buffer, mime) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  if (mime === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mime === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mime === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

function validateBase64Attachment(rawData, rawName) {
  if (!rawData) {
    return { valid: true, attachmentData: null, attachmentName: null, attachmentType: null };
  }

  if (typeof rawData !== 'string') {
    return { valid: false, error: 'Invalid attachment payload' };
  }

  const match = /^data:(image\/png|image\/jpeg|image\/webp|application\/pdf);base64,([A-Za-z0-9+/=\s]+)$/.exec(
    rawData.trim()
  );
  if (!match) {
    return {
      valid: false,
      error: 'Unsupported file type. Allowed: PNG, JPEG, WEBP, and PDF only.',
    };
  }

  const mime = match[1];
  const base64Body = match[2].replace(/\s+/g, '');
  const buffer = Buffer.from(base64Body, 'base64');

  if (buffer.length === 0) {
    return { valid: false, error: 'Uploaded file is empty' };
  }

  if (buffer.length > MAX_ATTACHMENT_BYTES) {
    return {
      valid: false,
      error: 'Attachment exceeds the 3MB maximum file size limit',
    };
  }

  if (!verifyMagicBytes(buffer, mime)) {
    return {
      valid: false,
      error: 'File signature does not match the declared MIME type',
    };
  }

  const attachmentType = ALLOWED_MIME_TYPES[mime];
  const fallbackExt = mime === 'application/pdf' ? 'pdf' : mime.split('/')[1];
  const cleanName =
    typeof rawName === 'string' && rawName.trim()
      ? rawName.trim().replace(/[^\w.\- ()\u0600-\u06FF\u00C0-\u017F]/g, '_').slice(0, 120)
      : `attachment.${fallbackExt}`;

  return {
    valid: true,
    attachmentData: `data:${mime};base64,${base64Body}`,
    attachmentName: cleanName,
    attachmentType,
  };
}

export async function GET(request, { params }) {
  try {
    const id = params?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const viewer = (searchParams.get('viewer') || '').trim().toLowerCase();

    const session = await getAuthenticatedSession(request);
    const isSeller = Boolean(session?.user);

    if (viewer === 'seller' && (!isSeller || !canUserHandleMessages(session.user))) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to view order messages' },
        { status: 403 }
      );
    }

    if (isSeller && viewer !== 'client' && !canUserHandleMessages(session.user)) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to view order messages' },
        { status: 403 }
      );
    }

    // Automatically mark messages from the other party as read when the chat is opened
    if (
      (viewer === 'seller' || (!viewer && isSeller)) &&
      isSeller &&
      canUserHandleMessages(session.user)
    ) {
      await prisma.message.updateMany({
        where: {
          orderId: id,
          senderRole: 'CLIENT',
          isRead: false,
        },
        data: { isRead: true },
      });
    } else if ((viewer === 'client' || !viewer) && !isSeller) {
      await prisma.message.updateMany({
        where: {
          orderId: id,
          senderRole: 'SELLER',
          isRead: false,
        },
        data: { isRead: true },
      });
    }

    const [order, settings] = await Promise.all([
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

    const safeOrder = {
      id: order.id,
      status: order.status,
      customerName: order.customerName,
      ...(isSeller && canUserHandleMessages(session.user)
        ? {
            customerPhone: order.customerPhone,
            customerEmail: order.customerEmail,
          }
        : {}),
      totalAmount: order.totalAmount,
      clientId: order.clientId,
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
    const attachmentCheck = validateBase64Attachment(
      body?.attachmentData,
      body?.attachmentName
    );

    if (!attachmentCheck.valid) {
      return NextResponse.json(
        { error: attachmentCheck.error },
        { status: 400 }
      );
    }

    if (!rawContent && !attachmentCheck.attachmentData) {
      return NextResponse.json(
        { error: 'Message content or attachment is required' },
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
        customerEmail: true,
        assignedToId: true,
        client: {
          select: {
            username: true,
            email: true,
          },
        },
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
        attachmentData: attachmentCheck.attachmentData,
        attachmentName: attachmentCheck.attachmentName,
        attachmentType: attachmentCheck.attachmentType,
        isRead: false,
      },
    });

    if (senderRole === 'SELLER') {
      const recipientEmail =
        order.client?.email || order.customerEmail || '';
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
              order.customerName || order.client?.username || 'Client',
            orderId: order.id,
            eventType: 'message',
            sellerName,
            previewText:
              rawContent ||
              (attachmentCheck.attachmentName
                ? `Attachment: ${attachmentCheck.attachmentName}`
                : ''),
            requestOrigin,
          });
        } catch (mailErr) {
          console.error('MAILER ERROR notifying client on seller message:', mailErr);
        }
      }
    }

    return NextResponse.json(createdMessage, { status: 201 });
  } catch (error) {
    console.error('Error sending order message:', error);
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    );
  }
}
