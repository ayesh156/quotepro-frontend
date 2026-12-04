import { formatLKR } from './formatters';
import type { CartItem } from '../types/product';
import { BRAND } from '../config/brand';

export const DEFAULT_WHATSAPP_NUMBER = BRAND.whatsappNumber.replace(/\D/g, '') || '94712500068';

/**
 * Normalizes a Sri Lankan or international phone number for wa.me links.
 * Examples:
 *   "+94 71 250 0068" -> "94712500068"
 *   "0712500068"      -> "94712500068"
 *   "712500068"       -> "94712500068"
 */
export function normalizeWhatsAppPhone(raw?: string | null): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return DEFAULT_WHATSAPP_NUMBER;
  if (digits.startsWith('0') && digits.length === 10) {
    return `94${digits.slice(1)}`;
  }
  if (digits.length === 9 && digits.startsWith('7')) {
    return `94${digits}`;
  }
  return digits;
}

export function buildWhatsAppLink(phone: string | undefined | null, text: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export interface CartOrderPayload {
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  address: string;
  city: string;
  servicePreference: 'equipment-only' | 'with-installation';
  notes?: string;
}

export function formatCartOrderMessage(payload: CartOrderPayload): string {
  const { items, customerName, customerPhone, address, city, servicePreference, notes } = payload;
  const grandTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const lines: string[] = [
    `*New Order — ${BRAND.name}*`,
    '',
    '🛒 *Order Items:*',
  ];

  items.forEach((item, index) => {
    const lineTotal = item.price * item.quantity;
    lines.push(
      `${index + 1}. *${item.name}*${item.sku ? ` (${item.sku})` : ''}`,
      `   Qty: ${item.quantity} × ${formatLKR(item.price)} = *${formatLKR(lineTotal)}*`,
    );
  });

  lines.push(
    '',
    `💰 *Grand Total: ${formatLKR(grandTotal)}*`,
    `🔧 *Service Preference:* ${
      servicePreference === 'with-installation'
        ? 'Equipment + Professional Installation'
        : 'Equipment Only'
    }`,
    '',
    '👤 *Customer Details:*',
    `• Name: ${customerName}`,
    `• Mobile: ${customerPhone}`,
    `• Area / City: ${city}`,
    `• Address: ${address}`,
  );

  if (notes?.trim()) {
    lines.push(`• Notes: ${notes.trim()}`);
  }

  lines.push('', 'Please confirm availability & delivery/installation schedule. Thank you!');
  return lines.join('\n');
}

export function formatSingleProductWhatsAppMessage(product: {
  name: string;
  sku?: string;
  price: number;
  warranty?: string;
  quantity?: number;
}): string {
  const qty = product.quantity ?? 1;
  const total = product.price * qty;
  return [
    `*Product Inquiry / Order — ${BRAND.name}*`,
    '',
    `📷 *Product:* ${product.name}`,
    ...(product.sku ? [`🔖 *SKU / Model:* ${product.sku}`] : []),
    `📦 *Quantity:* ${qty}`,
    `💵 *Unit Price:* ${formatLKR(product.price)}`,
    ...(qty > 1 ? [`💰 *Total:* ${formatLKR(total)}`] : []),
    ...(product.warranty ? [`🛡️ *Warranty:* ${product.warranty}`] : []),
    '',
    'Hi! I would like to order this item / inquire about installation. Please share availability.',
  ].join('\n');
}
