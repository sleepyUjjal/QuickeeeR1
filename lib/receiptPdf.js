const BLUE = [64, 121, 255];
const SLATE = [69, 70, 85];
const MIST = [169, 170, 188];
const ROSE = [243, 50, 87];
const LIGHT = [244, 245, 248];
const LINE = [226, 228, 236];
const WHITE = [255, 255, 255];

const PAGE_W = 210;
const PAGE_H = 297;
const M = 16;
const CW = PAGE_W - M * 2;

function money(value) {
  const n = Math.max(0, Math.round(Number(value) || 0));
  return `Rs. ${n.toLocaleString('en-IN')}`;
}

function formatDateTime(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

function fit(doc, text, maxWidth) {
  let out = String(text ?? '');
  if (doc.getTextWidth(out) <= maxWidth) return out;
  while (out.length > 1 && doc.getTextWidth(`${out}...`) > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}...`;
}

export async function buildReceiptPdf(order) {
  if (!order) return null;
  const mod = await import('jspdf');
  const JsPDF = mod.jsPDF || mod.default?.jsPDF || mod.default;
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });

  const summary = order.summary || {};
  const items = Array.isArray(order.items) ? order.items : [];
  const itemCount = items.reduce((count, item) => count + (Number(item.qty) || 0), 0);

  // ---- Header band ----
  doc.setFillColor(...BLUE);
  doc.rect(0, 0, PAGE_W, 36, 'F');
  doc.setFillColor(...ROSE);
  doc.rect(0, 36, PAGE_W, 1.2, 'F');

  doc.setTextColor(...WHITE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.text('QUICKEEE.', M, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setCharSpace(1.4);
  doc.text('AERO DRIFT  ·  RUN BEYOND', M, 23.5);
  doc.setCharSpace(0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('ORDER RECEIPT', PAGE_W - M, 15, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('MOCK · NO REAL PAYMENT PROCESSED', PAGE_W - M, 21.5, { align: 'right' });

  // ---- Meta grid (2 x 2) ----
  const meta = [
    ['ORDER ID', order.orderId || '—'],
    ['PLACED', formatDateTime(order.createdAt)],
    ['PAYMENT METHOD', order.paymentMethodLabel || '—'],
    ['DELIVERY SLOT', order.deliverySlot || order.estimatedDelivery || '—'],
  ];

  const boxW = (CW - 6) / 2;
  let y = 46;
  meta.forEach(([label, value], index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = M + col * (boxW + 6);
    const by = y + row * 17;

    doc.setFillColor(...LIGHT);
    doc.roundedRect(x, by, boxW, 14, 2, 2, 'F');

    doc.setTextColor(...MIST);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(label, x + 4, by + 5.4);

    doc.setTextColor(...SLATE);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(fit(doc, value, boxW - 8), x + 4, by + 11);
  });
  y += 2 * 17 + 2;

  const pageBottom = PAGE_H - 26;
  const ensureSpace = (needed) => {
    if (y + needed <= pageBottom) return;
    doc.addPage();
    doc.setFillColor(...BLUE);
    doc.rect(0, 0, PAGE_W, 12, 'F');
    doc.setTextColor(...WHITE);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('QUICKEEE.', M, 8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Order ${order.orderId || ''} (continued)`, PAGE_W - M, 8, { align: 'right' });
    y = 22;
  };

  // ---- Items ----
  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('ITEMS', M, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MIST);
  doc.text(`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`, PAGE_W - M, y, {
    align: 'right',
  });

  y += 4;

  const qtyX = M + CW - 64;
  const priceX = M + CW - 34;
  const amountX = M + CW - 4;

  doc.setFillColor(...SLATE);
  doc.roundedRect(M, y, CW, 8, 1.5, 1.5, 'F');
  doc.setTextColor(...WHITE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('ITEM', M + 4, y + 5.2);
  doc.text('QTY', qtyX, y + 5.2, { align: 'right' });
  doc.text('PRICE', priceX, y + 5.2, { align: 'right' });
  doc.text('AMOUNT', amountX, y + 5.2, { align: 'right' });
  y += 8;

  items.forEach((item, index) => {
    ensureSpace(14);
    const rowH = 13;
    if (index % 2 === 0) {
      doc.setFillColor(...LIGHT);
      doc.rect(M, y, CW, rowH, 'F');
    }

    doc.setTextColor(...SLATE);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(fit(doc, item.name, CW - 100), M + 4, y + 5.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MIST);
    doc.text(
      fit(doc, `${item.colourway || ''} · ${item.size || ''}`, CW - 100),
      M + 4,
      y + 10
    );

    doc.setTextColor(...SLATE);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(String(item.qty ?? 1), qtyX, y + 7, { align: 'right' });
    doc.text(money(item.price), priceX, y + 7, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.text(money((Number(item.price) || 0) * (Number(item.qty) || 0)), amountX, y + 7, {
      align: 'right',
    });

    y += rowH;
  });

  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.3);
  doc.line(M, y, M + CW, y);
  y += 8;

  // ---- Address + Totals ----
  ensureSpace(50);

  const totalsW = 80;
  const totalsX = PAGE_W - M - totalsW;
  const addressW = CW - totalsW - 10;

  doc.setTextColor(...MIST);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('DELIVER TO', M, y);

  const addr = order.address || {};
  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(fit(doc, addr.name || '—', addressW), M, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  let ay = y + 11.5;
  const addrLines = [
    addr.line1,
    [addr.city, addr.state, addr.pincode].filter(Boolean).join(', '),
    addr.phone ? `Phone: +91 ${addr.phone}` : '',
  ].filter(Boolean);
  addrLines.forEach((line) => {
    doc.text(fit(doc, line, addressW), M, ay);
    ay += 4.6;
  });

  // Totals card
  const totalsRows = [
    ['Total MRP', money(summary.totalMrp)],
    ['Savings', `- ${money(summary.totalSavings)}`],
    ['Delivery fee', summary.deliveryFee ? money(summary.deliveryFee) : 'FREE'],
  ];
  if (summary.slotSurcharge > 0) {
    totalsRows.push([
      `${summary.slotTierLabel || 'Slot'} delivery`,
      money(summary.slotSurcharge),
    ]);
  }

  const totalsH = totalsRows.length * 7 + 20.5;
  doc.setFillColor(...LIGHT);
  doc.roundedRect(totalsX, y - 4, totalsW, totalsH, 3, 3, 'F');

  let ty = y + 3;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  totalsRows.forEach(([label, value]) => {
    doc.setTextColor(...MIST);
    doc.text(label, totalsX + 6, ty);
    doc.setTextColor(...SLATE);
    doc.setFont('helvetica', 'bold');
    doc.text(value, totalsX + totalsW - 6, ty, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    ty += 7;
  });

  // Amount paid highlight
  doc.setFillColor(...BLUE);
  doc.roundedRect(totalsX, ty - 3.5, totalsW, 13, 2, 2, 'F');
  doc.setTextColor(...WHITE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('AMOUNT PAID', totalsX + 6, ty + 4);
  doc.setFontSize(12);
  doc.text(money(summary.amountPayable), totalsX + totalsW - 6, ty + 4.4, {
    align: 'right',
  });

  y = Math.max(ay, ty + 13) + 8;

  // ---- Footer ----
  const footerY = Math.max(y + 6, PAGE_H - 20);
  if (footerY <= PAGE_H - 12) {
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(M, footerY - 6, PAGE_W - M, footerY - 6);

    doc.setTextColor(...MIST);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      'Thank you for running with Quickeee. This is a demo receipt and not a valid tax invoice.',
      M,
      footerY
    );
    doc.text(`Generated ${formatDateTime(new Date().toISOString())}`, PAGE_W - M, footerY, {
      align: 'right',
    });
  }

  return doc;
}

export async function downloadReceiptPdf(order) {
  const doc = await buildReceiptPdf(order);
  if (doc) doc.save(`${order.orderId || 'quickeee-receipt'}.pdf`);
}
