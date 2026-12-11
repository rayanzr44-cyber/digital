import prisma from './prisma';
import { resolveDispatchRecipients } from './whatsappRecipients';
import { getDictionary, getLocalizedField, normalizeLocale } from './i18n';

/**
 * Formats the order summary used as the WhatsApp caption:
 * Order ID, client name/phone/email, items, total, and receipt link.
 * Supports EN, FR, and AR via the shared i18n dictionary.
 */
export function formatOrderForWhatsApp(
  order,
  items,
  storeName = 'Star Services',
  currency = 'DZD',
  receiptPdfUrl = '',
  locale = 'en'
) {
  const lang = normalizeLocale(locale);
  const dict = getDictionary(lang).whatsappOrder;
  const orderItems = Array.isArray(items) ? items : order?.items || [];

  const lines = [
    `*${storeName || 'Star Services'}* - ${dict.newOrder}`,
    `${dict.orderId}: #${order.id}`,
    '',
    `*${dict.clientInfo}:*`,
    `${dict.name}: ${order.customerName}`,
    `${dict.phone}: ${order.customerPhone}`,
  ];

  if (order.customerEmail) {
    lines.push(`${dict.email}: ${order.customerEmail}`);
  }

  lines.push('', `*${dict.items}:*`);

  for (const item of orderItems) {
    const productName =
      getLocalizedField(item.product || item, 'name', lang) ||
      item.name ||
      dict.fallbackProduct;
    const qty = Number(item.quantity) || 1;
    const unitPrice = Number(item.price) || 0;
    lines.push(
      `- ${productName} x${qty} (${currency} ${(qty * unitPrice).toFixed(2)})`
    );
  }

  lines.push(
    '',
    `*${dict.total}:* ${currency} ${Number(order.totalAmount || 0).toFixed(2)}`
  );

  if (receiptPdfUrl) {
    lines.push(`*${dict.pdfReceipt}:* ${receiptPdfUrl}`);
  }

  lines.push(`${dict.status}: ${order.status || 'PENDING'}`);
  return lines.join('\n');
}

/**
 * Converts any saved number to a Green-API chatId:
 * "+213 563 383 323" / "00213-563383323" -> "213563383323@c.us"
 */
export function toGreenApiChatId(phoneNumber) {
  const digits = String(phoneNumber || '')
    .replace(/\D/g, '')
    .replace(/^00/, '');
  return digits ? `${digits}@c.us` : '';
}

function trimSlash(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

/**
 * Reads Green-API credentials from the environment and reports what is missing.
 */
export function getGreenApiConfig() {
  const idInstance = String(process.env.GREEN_API_ID_INSTANCE || '').trim();
  const apiToken = String(process.env.GREEN_API_TOKEN_INSTANCE || '').trim();
  const apiUrl = trimSlash(process.env.GREEN_API_URL);
  const mediaUrl = trimSlash(process.env.GREEN_API_MEDIA_URL) || apiUrl;

  const problems = [];
  if (!idInstance) problems.push('GREEN_API_ID_INSTANCE is not set');
  if (!apiToken) {
    problems.push('GREEN_API_TOKEN_INSTANCE is not set');
  } else if (!/^[A-Za-z0-9]+$/.test(apiToken)) {
    problems.push(
      'GREEN_API_TOKEN_INSTANCE looks like a placeholder (it must be the apiTokenInstance from the Green-API console)'
    );
  }
  if (!/^https?:\/\//i.test(apiUrl)) problems.push('GREEN_API_URL is not a valid URL');
  if (!/^https?:\/\//i.test(mediaUrl)) {
    problems.push('GREEN_API_MEDIA_URL is not a valid URL');
  }

  return {
    idInstance,
    apiToken,
    sendMessageUrl: `${apiUrl}/waInstance${idInstance}/sendMessage/${apiToken}`,
    sendFileByUploadUrl: `${mediaUrl}/waInstance${idInstance}/sendFileByUpload/${apiToken}`,
    configured: problems.length === 0,
    problems,
  };
}

async function readGreenApiResponse(res) {
  const raw = await res.text();
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return { raw: raw.slice(0, 500) };
  }
}

async function postWithTimeout(url, init, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Sends the PDF receipt (with the order summary as caption) to one chatId via
 * sendFileByUpload. If the upload fails, falls back to a plain sendMessage so
 * the vendor still receives the order details. Logs every Green-API response.
 */
async function sendToGreenApiRecipient({
  config,
  chatId,
  label,
  orderId,
  caption,
  pdfBuffer,
  fileName,
}) {
  const tag = `[Green-API] order=${orderId} chatId=${chatId}${label ? ` (${label})` : ''}`;

  // 1. PDF receipt + caption via sendFileByUpload
  let fileError = null;
  try {
    const form = new FormData();
    form.append('chatId', chatId);
    form.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), fileName);
    form.append('fileName', fileName);
    form.append('caption', caption);

    const res = await postWithTimeout(config.sendFileByUploadUrl, {
      method: 'POST',
      body: form,
    });
    const json = await readGreenApiResponse(res);
    console.log(`${tag} sendFileByUpload -> HTTP ${res.status}`, JSON.stringify(json));

    if (res.ok && json?.idMessage) {
      return { sent: true, method: 'sendFileByUpload', idMessage: json.idMessage };
    }
    fileError = `sendFileByUpload HTTP ${res.status}: ${JSON.stringify(json)}`;
  } catch (error) {
    fileError = `sendFileByUpload ${error?.name === 'AbortError' ? 'timed out' : error?.message}`;
    console.error(`${tag} sendFileByUpload -> ERROR`, fileError);
  }

  // 2. Fallback: order summary as plain text via sendMessage
  try {
    const res = await postWithTimeout(config.sendMessageUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId, message: caption }),
    });
    const json = await readGreenApiResponse(res);
    console.log(`${tag} sendMessage (fallback) -> HTTP ${res.status}`, JSON.stringify(json));

    if (res.ok && json?.idMessage) {
      return {
        sent: true,
        method: 'sendMessage',
        idMessage: json.idMessage,
        warning: `PDF not delivered: ${fileError}`,
      };
    }
    return {
      sent: false,
      error: `${fileError}; sendMessage HTTP ${res.status}: ${JSON.stringify(json)}`,
    };
  } catch (error) {
    const msg = error?.name === 'AbortError' ? 'timed out' : error?.message;
    console.error(`${tag} sendMessage (fallback) -> ERROR`, msg);
    return { sent: false, error: `${fileError}; sendMessage ${msg}` };
  }
}

/**
 * Sends the order summary + generated PDF receipt to ALL saved vendor numbers
 * through Green-API. Each recipient is handled independently.
 */
export async function sendOrderToVendorWhatsApp({
  order,
  storeName = 'Star Services',
  currency = 'DZD',
  pdfBuffer,
  filename,
  receiptPdfUrl = '',
  recipients: providedRecipients,
  locale = 'en',
}) {
  const recipients = Array.isArray(providedRecipients)
    ? providedRecipients
    : await resolveDispatchRecipients();
  const config = getGreenApiConfig();
  const fileName = filename || `receipt-${order.id}.pdf`;
  const caption = formatOrderForWhatsApp(
    order,
    order?.items,
    storeName,
    currency,
    receiptPdfUrl,
    locale
  );

  const base = { provider: 'green-api', recipientCount: recipients.length, message: caption };

  if (!config.configured || recipients.length === 0) {
    const reason = !config.configured
      ? config.problems.join('; ')
      : 'No vendor WhatsApp numbers saved';
    console.error(`[Green-API] order=${order.id} not dispatched: ${reason}`);
    return {
      ...base,
      attempted: false,
      sent: false,
      sentCount: 0,
      failedCount: recipients.length,
      error: reason,
      results: [],
    };
  }

  const settled = await Promise.allSettled(
    recipients.map(async (recipient) => {
      const chatId = toGreenApiChatId(recipient.phone);
      if (!chatId) {
        return { sent: false, error: `Invalid number: ${recipient.phone}` };
      }
      return sendToGreenApiRecipient({
        config,
        chatId,
        label: recipient.label,
        orderId: order.id,
        caption,
        pdfBuffer,
        fileName,
      });
    })
  );

  const results = settled.map((outcome, i) => {
    const recipient = recipients[i];
    const chatId = toGreenApiChatId(recipient.phone);
    if (outcome.status === 'fulfilled') {
      return { phone: recipient.phone, label: recipient.label, chatId, ...outcome.value };
    }
    console.error(`[Green-API] order=${order.id} chatId=${chatId} unexpected error`, outcome.reason);
    return {
      phone: recipient.phone,
      label: recipient.label,
      chatId,
      sent: false,
      error: outcome.reason?.message || 'Unknown error',
    };
  });

  const sentCount = results.filter((r) => r.sent).length;
  console.log(
    `[Green-API] order=${order.id} dispatch complete: ${sentCount}/${results.length} recipients delivered`
  );

  return {
    ...base,
    attempted: true,
    sent: sentCount > 0,
    sentCount,
    failedCount: results.length - sentCount,
    results,
  };
}

/**
 * Loads order details and store settings for admin inspection or re-dispatch.
 */
export async function getWhatsAppData(orderId, origin = '') {
  if (!orderId) throw new Error('Order ID is required');

  const [order, settings, recipients] = await Promise.all([
    prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { product: true } } },
    }),
    prisma.setting.findMany({
      where: { key: { in: ['store_name', 'currency'] } },
    }),
    resolveDispatchRecipients(),
  ]);

  if (!order) throw new Error('Order not found');

  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const storeName = settingsMap.store_name || 'Star Services';
  const currency = settingsMap.currency || 'DZD';

  const baseOrigin = (origin || process.env.NEXTAUTH_URL || '').replace(/\/$/, '');
  const receiptPdfUrl = `${baseOrigin}/api/orders/${order.id}/receipt`;

  return {
    order,
    message: formatOrderForWhatsApp(order, order.items, storeName, currency, receiptPdfUrl),
    receiptPdfUrl,
    downloadPdfUrl: `${receiptPdfUrl}?download=1`,
    recipients,
    configured: recipients.length > 0 && getGreenApiConfig().configured,
    storeName,
    currency,
  };
}
