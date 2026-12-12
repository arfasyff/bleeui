/**
 * Normalizes a Malaysian/international phone string for WhatsApp `wa.me` links.
 * e.g. "012-345 6789" -> "60123456789", "+60123456789" -> "60123456789".
 */
export function normalizeWhatsAppPhone(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) {
    return `60${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppUrl(text: string, phone?: string | null): string {
  const normalized = normalizeWhatsAppPhone(phone);
  const encoded = encodeURIComponent(text);
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function formatOrderReceiptText(params: {
  storeName: string;
  queueNumber: string;
  currency: string;
  items: Array<{ title: string; qty: number; unitPriceSen: number; optionSummary?: string | null }>;
  subtotalSen: number;
  discountSen?: number;
  deliveryFeeSen?: number;
  totalSen: number;
  fulfillmentLabel?: string;
  paymentLabel?: string;
  customerName?: string | null;
}): string {
  const fmt = (sen: number) => `${params.currency} ${(sen / 100).toFixed(2)}`;
  const lines: string[] = [
    `*${params.storeName}* — Order *#${params.queueNumber}*`,
    ...(params.customerName ? [`Customer: ${params.customerName}`] : []),
    ...(params.fulfillmentLabel ? [`Fulfillment: ${params.fulfillmentLabel}`] : []),
    '',
    ...params.items.map((it) => {
      const opts = it.optionSummary ? ` (${it.optionSummary})` : '';
      return `• ${it.qty}x ${it.title}${opts} — ${fmt(it.unitPriceSen * it.qty)}`;
    }),
    '',
    `Subtotal: ${fmt(params.subtotalSen)}`,
  ];
  if (params.discountSen && params.discountSen > 0) {
    lines.push(`Discount: -${fmt(params.discountSen)}`);
  }
  if (params.deliveryFeeSen && params.deliveryFeeSen > 0) {
    lines.push(`Shipping: ${fmt(params.deliveryFeeSen)}`);
  }
  lines.push(`*Total: ${fmt(params.totalSen)}*`);
  if (params.paymentLabel) {
    lines.push(`Payment: ${params.paymentLabel}`);
  }
  lines.push('', 'Thank you for shopping with us!');
  return lines.join('\n');
}
