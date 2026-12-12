import type { OrderRow, StoreRow } from '../db/schema';

function getLalamoveBaseUrl(env: string): string {
  return env === 'production'
    ? 'https://rest.lalamove.com'
    : 'https://rest.sandbox.lalamove.com';
}

async function signLalamoveRequest(
  secret: string,
  timestamp: string,
  method: string,
  path: string,
  body: string
): Promise<string> {
  const rawSignature = `${timestamp}\r\n${method}\r\n${path}\r\n\r\n${body}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawSignature));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function lalamoveFetch<T>(
  store: StoreRow,
  method: 'GET' | 'POST',
  path: string,
  payload?: unknown
): Promise<T> {
  if (!store.lalamoveApiKey || !store.lalamoveApiSecret) {
    throw new Error('Lalamove API credentials are not configured in store settings');
  }
  const timestamp = Date.now().toString();
  const body = payload ? JSON.stringify(payload) : '';
  const signature = await signLalamoveRequest(
    store.lalamoveApiSecret,
    timestamp,
    method,
    path,
    body
  );

  const res = await fetch(`${getLalamoveBaseUrl(store.lalamoveEnv)}${path}`, {
    method,
    headers: {
      Authorization: `hmac ${store.lalamoveApiKey}:${timestamp}:${signature}`,
      Market: store.lalamoveMarket || 'MY',
      'Request-ID': crypto.randomUUID(),
      'Content-Type': 'application/json',
    },
    body: method === 'POST' ? body : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as {
    data?: T;
    errors?: Array<{ message?: string; id?: string }>;
    message?: string;
  };

  if (!res.ok || !data.data) {
    const errMsg = data.errors?.[0]?.message || data.message || `Lalamove error (${res.status})`;
    throw new Error(errMsg);
  }
  return data.data;
}

export async function getLalamoveQuote(
  store: StoreRow,
  dropoff: { address: string; lat: string; lng: string }
) {
  if (!store.pickupAddress || !store.pickupLat || !store.pickupLng) {
    throw new Error('Store pickup address and coordinates must be configured for Lalamove');
  }

  const data = await lalamoveFetch<{
    quotationId: string;
    expiresAt: string;
    priceBreakdown: { total: string; currency: string };
    stops: Array<{ stopId: string }>;
  }>(store, 'POST', '/v3/quotations', {
    data: {
      serviceType: store.lalamoveServiceType || 'MOTORCYCLE',
      language: 'en_MY',
      stops: [
        {
          coordinates: { lat: store.pickupLat, lng: store.pickupLng },
          address: store.pickupAddress,
        },
        {
          coordinates: { lat: dropoff.lat, lng: dropoff.lng },
          address: dropoff.address,
        },
      ],
    },
  });

  const totalFloat = parseFloat(data.priceBreakdown?.total || '0');
  return {
    quotationId: data.quotationId,
    pickupStopId: data.stops?.[0]?.stopId ?? '',
    dropoffStopId: data.stops?.[1]?.stopId ?? '',
    deliveryFeeSen: Math.round(totalFloat * 100),
    currency: data.priceBreakdown?.currency || store.currency || 'MYR',
    expiresAt: data.expiresAt,
  };
}

export async function bookLalamoveOrder(store: StoreRow, order: OrderRow) {
  if (!order.lalamoveQuotationId || !order.lalamovePickupStopId || !order.lalamoveDropoffStopId) {
    throw new Error('Order does not have a valid Lalamove quotation');
  }

  const normalizePhone = (raw: string | null) => {
    const digits = (raw || '').replace(/[^\d+]/g, '');
    if (digits.startsWith('+')) return digits;
    if (digits.startsWith('0')) return `+60${digits.slice(1)}`;
    return digits ? `+${digits}` : '+60123456789';
  };

  const data = await lalamoveFetch<{
    orderId: string;
    status: string;
    shareLink: string;
  }>(store, 'POST', '/v3/orders', {
    data: {
      quotationId: order.lalamoveQuotationId,
      sender: {
        stopId: order.lalamovePickupStopId,
        name: store.name,
        phone: normalizePhone(store.pickupPhone),
      },
      recipients: [
        {
          stopId: order.lalamoveDropoffStopId,
          name: order.customerName || 'Customer',
          phone: normalizePhone(order.customerPhone),
          remarks: order.deliveryNotes || `Order ${order.queueNumber}`,
        },
      ],
      metadata: {
        orderId: order.id,
        queueNumber: order.queueNumber,
      },
    },
  });

  return {
    lalamoveOrderId: data.orderId,
    lalamoveStatus: data.status,
    lalamoveShareLink: data.shareLink,
  };
}

export async function syncLalamoveOrder(store: StoreRow, lalamoveOrderId: string) {
  const data = await lalamoveFetch<{
    orderId: string;
    status: string;
    shareLink: string;
  }>(store, 'GET', `/v3/orders/${encodeURIComponent(lalamoveOrderId)}`);

  return {
    lalamoveStatus: data.status,
    lalamoveShareLink: data.shareLink,
  };
}
