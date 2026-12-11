import fs from 'fs';
import path from 'path';

const RECEIPT_WIDTH_PT = 226.77; // 80mm thermal receipt paper width in points

let cachedLogoBytes = undefined;
function loadReceiptLogo() {
  if (cachedLogoBytes !== undefined) return cachedLogoBytes;
  try {
    const logoPath = path.join(
      process.cwd(),
      'public',
      'star-services-logo.webp'
    );
    cachedLogoBytes = fs.existsSync(logoPath)
      ? new Uint8Array(fs.readFileSync(logoPath))
      : null;
  } catch {
    cachedLogoBytes = null;
  }
  return cachedLogoBytes;
}

// Star Services brand palette (RGB)
const BRAND_NAVY = [15, 30, 74];      // #0F1E4A
const BRAND_ORANGE = [244, 91, 26];   // #F45B1A
const BRAND_OFFWHITE = [248, 247, 244]; // #F8F7F4
const BRAND_MUTED = [71, 85, 105];    // #475569
const BRAND_RULE = [148, 163, 184];   // #94A3B8
const ORANGE_TINT = [254, 244, 239];  // Soft tint for total row

/**
 * Ensures text stays printable in jsPDF standard Helvetica (Latin-1 safe),
 * falling back cleanly when non-Latin glyphs appear.
 */
function toPdfSafeText(primaryText, fallbackText = '') {
  const isLatinSafe = (str) =>
    typeof str === 'string' &&
    str.trim().length > 0 &&
    /^[\x20-\x7E\xA0-\xFF]+$/.test(str.trim());

  if (isLatinSafe(primaryText)) return primaryText.trim();
  if (isLatinSafe(fallbackText)) return fallbackText.trim();
  const stripped = String(primaryText || fallbackText || '')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .trim();
  return stripped || fallbackText || 'N/A';
}

function drawDashedSeparator(doc, margin, pageWidth, y) {
  doc.setDrawColor(...BRAND_RULE);
  doc.setLineWidth(0.5);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineDashPattern([], 0);
  return y + 10;
}

function renderReceipt(doc, autoTable, orderData) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;

  const storeName = toPdfSafeText(orderData?.storeName, 'Star Services');
  const logoBytes = loadReceiptLogo();
  const logoSize = logoBytes ? 34 : 0;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  const storeLines = doc.splitTextToSize(storeName, contentWidth);

  // Deep Star Navy (#0F1E4A) header banner with circular logo and Vibrant Orange (#F45B1A) bottom accent rule
  const headerHeight = (logoSize ? logoSize + 14 : 0) + 28 + storeLines.length * 14;
  doc.setFillColor(...BRAND_NAVY);
  doc.rect(0, 0, pageWidth, headerHeight, 'F');

  doc.setFillColor(...BRAND_ORANGE);
  doc.rect(0, headerHeight, pageWidth, 2.5, 'F');

  let y = 18;
  if (logoBytes) {
    try {
      const logoX = (pageWidth - logoSize) / 2;
      doc.addImage(
        logoBytes,
        'WEBP',
        logoX,
        10,
        logoSize,
        logoSize,
        'star-services-logo',
        'FAST'
      );
      y = 10 + logoSize + 16;
    } catch {
      y = 18;
    }
  }

  doc.setTextColor(...BRAND_OFFWHITE);
  doc.text(storeLines, pageWidth / 2, y, { align: 'center' });
  y += storeLines.length * 14 + 1;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(203, 213, 225);
  doc.text('CASH REGISTER RECEIPT / ORDER TICKET', pageWidth / 2, y, {
    align: 'center',
  });

  y = headerHeight + 14;
  doc.setTextColor(...BRAND_NAVY);

  const orderId = orderData?.id || orderData?.orderId || 'N/A';
  const rawDate = orderData?.createdAt || orderData?.date || new Date();
  const formattedDate = new Date(rawDate).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const orderIdLines = doc.splitTextToSize(`Order: #${orderId}`, contentWidth);
  doc.text(orderIdLines, margin, y);
  y += orderIdLines.length * 10 + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_MUTED);
  doc.text(`Date: ${formattedDate}`, margin, y);
  y += 11;

  if (orderData?.status) {
    doc.text(`Status: ${toPdfSafeText(orderData.status, 'PENDING')}`, margin, y);
    y += 11;
  }

  y += 1;
  y = drawDashedSeparator(doc, margin, pageWidth, y);

  const customerName = toPdfSafeText(orderData?.customerName, 'Customer');
  const customerPhone = toPdfSafeText(orderData?.customerPhone, '-');
  const customerEmail = orderData?.customerEmail
    ? toPdfSafeText(orderData.customerEmail, '')
    : '';

  doc.setTextColor(...BRAND_NAVY);
  const nameLines = doc.splitTextToSize(`Customer: ${customerName}`, contentWidth);
  doc.text(nameLines, margin, y);
  y += nameLines.length * 10 + 2;

  doc.setTextColor(...BRAND_MUTED);
  doc.text(`Phone: ${customerPhone}`, margin, y);
  y += 11;

  if (customerEmail) {
    const emailLines = doc.splitTextToSize(`Email: ${customerEmail}`, contentWidth);
    doc.text(emailLines, margin, y);
    y += emailLines.length * 10 + 2;
  }

  y += 2;
  y = drawDashedSeparator(doc, margin, pageWidth, y);

  const items = Array.isArray(orderData?.items) ? orderData.items : [];
  let totalQty = 0;
  const tableRows = items.map((item) => {
    const primary =
      item.product?.nameEn || item.product?.nameFr || item.name || item.productName;
    const fallback =
      item.product?.nameEn || item.nameEn || item.productName || 'Digital Item';
    const name = toPdfSafeText(primary, fallback);
    const qty = Number(item.quantity) || 1;
    totalQty += qty;
    const unitPrice = Number(item.price) || 0;
    const lineTotal =
      item.total !== undefined ? Number(item.total) : qty * unitPrice;

    return [
      name,
      String(qty),
      unitPrice.toFixed(2),
      lineTotal.toFixed(2),
    ];
  });

  const tableOptions = {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Item', 'Qty', 'Price', 'Total']],
    body: tableRows,
    theme: 'plain',
    styles: {
      font: 'helvetica',
      fontSize: 7.8,
      cellPadding: { top: 2.5, right: 2, bottom: 2.5, left: 2 },
      textColor: BRAND_NAVY,
      overflow: 'linebreak',
    },
    headStyles: {
      fontStyle: 'bold',
      fontSize: 8,
      textColor: BRAND_NAVY,
    },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.44, halign: 'left' },
      1: { cellWidth: contentWidth * 0.14, halign: 'center' },
      2: { cellWidth: contentWidth * 0.21, halign: 'right' },
      3: { cellWidth: contentWidth * 0.21, halign: 'right' },
    },
  };

  if (typeof autoTable === 'function') {
    autoTable(doc, tableOptions);
  } else if (typeof doc.autoTable === 'function') {
    doc.autoTable(tableOptions);
  }

  y = (doc.lastAutoTable?.finalY ?? y) + 8;
  y = drawDashedSeparator(doc, margin, pageWidth, y);

  const currency = toPdfSafeText(orderData?.currency, 'DZD');
  const computedTotal = items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
    0
  );
  const totalAmount = Number(
    orderData?.totalAmount ?? orderData?.total ?? computedTotal
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_MUTED);
  doc.text(`Items Count: ${totalQty}`, margin, y);
  y += 10;

  // Star Services Total Accent Box (#0F1E4A label + #F45B1A accent bar & amount)
  const totalBoxHeight = 20;
  doc.setFillColor(...ORANGE_TINT);
  doc.rect(margin, y, contentWidth, totalBoxHeight, 'F');
  doc.setFillColor(...BRAND_ORANGE);
  doc.rect(margin, y, 2.5, totalBoxHeight, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...BRAND_NAVY);
  doc.text('TOTAL:', margin + 6, y + 13.5);
  doc.setTextColor(...BRAND_ORANGE);
  doc.text(`${currency} ${totalAmount.toFixed(2)}`, pageWidth - margin - 4, y + 13.5, {
    align: 'right',
  });
  y += totalBoxHeight + 12;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_MUTED);
  doc.text('Finalization: Direct via WhatsApp', margin, y);
  y += 12;

  y = drawDashedSeparator(doc, margin, pageWidth, y);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND_NAVY);
  doc.text('Thank you for choosing Star Services.', pageWidth / 2, y, {
    align: 'center',
  });
  y += 12;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND_ORANGE);
  doc.text(storeName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
  doc.setTextColor(0, 0, 0);
  y += 14;

  return y;
}

/**
 * Generates an 80mm compact cash-register thermal PDF receipt on the server as a Node.js Buffer.
 */
export async function generateReceiptPdfBuffer(orderData) {
  const { jsPDF } = await import('jspdf');
  const autoTableModule = await import('jspdf-autotable');
  const autoTable = autoTableModule.default || autoTableModule;

  const itemCount = Array.isArray(orderData?.items) ? orderData.items.length : 0;
  const probeHeight = Math.max(850, 360 + itemCount * 45);

  const probeDoc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: [RECEIPT_WIDTH_PT, probeHeight],
  });
  const finalHeight = renderReceipt(probeDoc, autoTable, orderData);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: [RECEIPT_WIDTH_PT, Math.max(220, finalHeight)],
  });
  renderReceipt(doc, autoTable, orderData);

  const arrayBuffer = doc.output('arraybuffer');
  return Buffer.from(arrayBuffer);
}

/**
 * Builds structured JSON receipt data for headless API clients.
 */
export function buildReceiptSummary(orderData) {
  const items = Array.isArray(orderData?.items) ? orderData.items : [];
  let itemsCount = 0;
  const lineItems = items.map((item) => {
    const quantity = Number(item.quantity) || 1;
    const unitPrice = Number(item.price) || 0;
    const lineTotal = Math.round(quantity * unitPrice * 100) / 100;
    itemsCount += quantity;
    return {
      productId: item.productId,
      nameEn: item.product?.nameEn || item.nameEn || 'Product',
      nameAr: item.product?.nameAr || item.nameAr || '',
      nameFr: item.product?.nameFr || item.nameFr || '',
      quantity,
      unitPrice,
      lineTotal,
    };
  });

  return {
    storeName: orderData?.storeName || 'Star Services',
    currency: orderData?.currency || 'DZD',
    orderId: orderData?.id,
    status: orderData?.status || 'PENDING',
    createdAt: orderData?.createdAt,
    paymentMethod: orderData?.paymentMethod,
    customer: {
      name: orderData?.customerName,
      email: orderData?.customerEmail || '',
      phone: orderData?.customerPhone,
    },
    itemsCount,
    items: lineItems,
    totalAmount: Number(orderData?.totalAmount || 0),
  };
}
