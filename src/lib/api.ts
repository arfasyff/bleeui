import { previewFetch } from './previewMockApi';
import { getTenantHeaders } from './tenantContext';
import type {
  MenuCategory,
  ModifierGroup,
  PaymentMethod,
  PlacedOrder,
  StoreInfo,
  Voucher,
} from '../types/menu';

export interface StorefrontPayload {
  store: StoreInfo;
  categories: MenuCategory[];
  modifiers: ModifierGroup[];
  promoSlides: Array<{
    id: string;
    categoryId: string;
    kicker: string;
    title: string;
    subtitle: string;
    imageUrl: string | null;
    imageKey: string | null;
  }>;
}

export async function fetchStorefront(): Promise<StorefrontPayload> {
  const res = await previewFetch('/api/storefront', { headers: getTenantHeaders() });
  if (!res.ok) {
    throw new Error(`Failed to load storefront (${res.status})`);
  }
  return res.json() as Promise<StorefrontPayload>;
}

export async function validateVoucherApi(
  code: string,
  subtotalSen: number
): Promise<{ valid: boolean; voucher?: Voucher; error?: string }> {
  const res = await previewFetch('/api/vouchers/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getTenantHeaders() },
    body: JSON.stringify({ code, subtotalSen }),
  });
  const data = (await res.json()) as {
    valid?: boolean;
    error?: string;
    voucher?: {
      code: string;
      title: string;
      subtitle: string;
      discountSen: number;
      minSpendSen: number;
    };
  };

  if (!res.ok || !data.valid || !data.voucher) {
    return { valid: false, error: data.error || 'Invalid promo code' };
  }

  return {
    valid: true,
    voucher: {
      code: data.voucher.code,
      title: data.voucher.title,
      subtitle: data.voucher.subtitle,
      discount: data.voucher.discountSen / 100,
      minSpend: data.voucher.minSpendSen / 100,
    },
  };
}

export async function geocodeAddressApi(
  query: string
): Promise<Array<{ address: string; lat: string; lng: string }>> {
  const res = await previewFetch(`/api/delivery/geocode?q=${encodeURIComponent(query)}`, {
    headers: getTenantHeaders(),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    results?: Array<{ address: string; lat: string; lng: string }>;
  };
  return data.results ?? [];
}

export async function getDeliveryQuoteApi(payload: {
  address: string;
  lat: string;
  lng: string;
}): Promise<{
  quotationId: string;
  pickupStopId: string;
  dropoffStopId: string;
  deliveryFeeSen: number;
  currency: string;
  expiresAt: string;
}> {
  const res = await previewFetch('/api/delivery/quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getTenantHeaders() },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    quote?: {
      quotationId: string;
      pickupStopId: string;
      dropoffStopId: string;
      deliveryFeeSen: number;
      currency: string;
      expiresAt: string;
    };
    error?: string;
  };
  if (!res.ok || !data.quote) {
    throw new Error(data.error || 'Could not calculate delivery fee');
  }
  return data.quote;
}

export async function createOrderApi(payload: {
  items: Array<{
    menuItemId: string;
    variantId?: string;
    qty: number;
    modifierOptionIds?: string[];
    optionSummary?: string;
    notes?: string;
  }>;
  paymentMethod: PaymentMethod;
  fulfillmentType?: 'pickup' | 'delivery' | 'postage';
  postageZone?: 'west' | 'east';
  deliveryAddress?: string;
  deliveryNotes?: string;
  deliveryLat?: string;
  deliveryLng?: string;
  deliveryFeeSen?: number;
  lalamoveQuotationId?: string;
  lalamovePickupStopId?: string;
  lalamoveDropoffStopId?: string;
  voucherCode?: string | null;
  customerName?: string;
  customerPhone?: string;
  tableOrPickup?: string;
}): Promise<PlacedOrder> {
  const res = await previewFetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getTenantHeaders() },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { order?: PlacedOrder; error?: string };
  if (!res.ok || !data.order) {
    throw new Error(data.error || 'Could not place order');
  }
  return data.order;
}

export async function uploadPaymentProofApi(
  orderId: string,
  file: File
): Promise<{ paymentStatus: 'pending_verification'; paymentProofUrl: string }> {
  const form = new FormData();
  form.append('file', file);
  const res = await previewFetch(`/api/orders/${encodeURIComponent(orderId)}/payment-proof`, {
    method: 'POST',
    headers: getTenantHeaders(),
    body: form,
  });
  const data = (await res.json()) as {
    paymentStatus?: 'pending_verification';
    paymentProofUrl?: string;
    error?: string;
  };
  if (!res.ok || !data.paymentStatus || !data.paymentProofUrl) {
    throw new Error(data.error || 'Upload failed');
  }
  return {
    paymentStatus: data.paymentStatus,
    paymentProofUrl: data.paymentProofUrl,
  };
}

export interface TrackedOrder {
  id: string;
  queueNumber: string;
  status: 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  paymentMethod: PaymentMethod;
  paymentStatus: 'unpaid' | 'pending_verification' | 'partial' | 'paid';
  fulfillmentType: 'pickup' | 'delivery' | 'postage';
  postageZone: 'west' | 'east' | null;
  courierName: string | null;
  trackingNumber: string | null;
  deliveryAddress: string | null;
  lalamoveStatus: string | null;
  lalamoveShareLink: string | null;
  subtotalSen: number;
  discountSen: number;
  deliveryFeeSen: number;
  totalSen: number;
  currency: string;
  duitnowQrUrl: string | null;
  duitnowLabel: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    titleSnapshot: string;
    optionSummary: string | null;
    qty: number;
    lineTotalSen: number;
  }>;
}

export async function fetchOrderStatusApi(refOrId: string): Promise<TrackedOrder> {
  const res = await previewFetch(
    `/api/orders/track?ref=${encodeURIComponent(refOrId.trim())}`,
    { headers: getTenantHeaders() }
  );
  const data = (await res.json().catch(() => ({}))) as { order?: TrackedOrder; error?: string };
  if (!res.ok || !data.order) {
    throw new Error(data.error || 'Order not found');
  }
  return data.order;
}

export interface ProductDetailResponse {
  id: string;
  description: string;
  longDescription: string | null;
  imageUrl: string | null;
  images: Array<{ id: string; imageUrl: string; sortOrder: number }>;
}

const productDetailCache = new Map<string, ProductDetailResponse>();

export async function fetchProductDetail(productId: string): Promise<ProductDetailResponse> {
  const cached = productDetailCache.get(productId);
  if (cached) return cached;
  const res = await previewFetch(`/api/products/${encodeURIComponent(productId)}`, {
    headers: getTenantHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Product detail error (${res.status})`);
  }
  const data = (await res.json()) as ProductDetailResponse;
  productDetailCache.set(productId, data);
  return data;
}
