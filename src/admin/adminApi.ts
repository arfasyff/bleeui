import { previewFetch } from '../lib/previewMockApi';
import { getTenantHeaders } from '../lib/tenantContext';
import type { ModifierGroup, ProductVariant, StoreInfo } from '../types/menu';
import type { StorefrontConfig } from '../types/storefrontConfig';

export type StaffRole = 'owner' | 'manager' | 'staff';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  storeId: string;
}

export interface AuthStatusResponse {
  needsSetup: boolean;
  user: AdminUser | null;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'pending_verification' | 'partial' | 'paid';

export interface AdminOrderItem {
  id: string;
  menuItemId: string;
  titleSnapshot: string;
  unitPriceSen: number;
  qty: number;
  optionSummary: string | null;
  notes: string | null;
}

export interface AdminOrder {
  id: string;
  queueNumber: string;
  orderDate: string;
  status: OrderStatus;
  paymentMethod: 'counter' | 'duitnow_qr';
  paymentStatus: PaymentStatus;
  paymentProofUrl: string | null;
  customerName: string | null;
  customerPhone: string | null;
  tableOrPickup: string | null;
  fulfillmentType: 'pickup' | 'delivery' | 'postage';
  channel?: 'online' | 'pos';
  postageZone?: 'west' | 'east' | null;
  totalWeightGrams?: number;
  courierName?: string | null;
  trackingNumber?: string | null;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  deliveryLat: string | null;
  deliveryLng: string | null;
  deliveryFeeSen: number;
  lalamoveOrderId: string | null;
  lalamoveStatus: string | null;
  lalamoveShareLink: string | null;
  voucherCode: string | null;
  subtotalSen: number;
  discountSen: number;
  totalSen: number;
  paidSen?: number;
  notes: string | null;
  createdAt: string;
  items: AdminOrderItem[];
}

export interface AdminCategory {
  id: string;
  slug: string;
  label: string;
  railLabel: string;
  iconKey: string;
  bannerImageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminMenuItem {
  id: string;
  categoryId: string;
  title: string;
  tag: string;
  description: string;
  longDescription?: string | null;
  priceSen: number;
  costSen?: number | null;
  itemType: string;
  illustrationKey: string;
  imageUrl: string | null;
  images?: Array<{ id: string; imageUrl: string; sortOrder: number }>;
  isAvailable: boolean;
  stockQty?: number | null;
  weightGrams?: number;
  sortOrder: number;
  modifierGroupIds: string[];
  variants: ProductVariant[];
}

export interface AdminSettings extends StoreInfo {
  pickupEnabled: boolean;
  pickupInstructions: string | null;
  deliveryEnabled: boolean;
  deliveryMode: 'self' | 'runner_manual' | 'lalamove';
  deliveryAreaNote: string | null;
  selfDeliveryFeeSen: number;
  postageEnabled: boolean;
  postageWestSen: number;
  postageEastSen: number;
  postageWestPerKgSen: number;
  postageEastPerKgSen: number;
  freePostageMinSen: number | null;
  pickupAddress: string | null;
  pickupLat: string | null;
  pickupLng: string | null;
  pickupPhone: string | null;
  lalamoveEnabled: boolean;
  lalamoveEnv: 'sandbox' | 'production';
  lalamoveMarket: string;
  lalamoveServiceType: string;
  lalamoveApiKey: string | null;
  hasLalamoveSecret: boolean;
}

export interface StaffMember {
  membershipId: string;
  userId: string;
  name: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
}

export type AnalyticsRange = 'today' | '7d' | '30d' | 'all';

export interface AnalyticsResponse {
  range: AnalyticsRange;
  summary: {
    totalRevenueSen: number;
    totalProductRevenueSen: number;
    totalDiscountSen: number;
    totalCostSen: number;
    estimatedProfitSen: number | null;
    profitMarginPct: number | null;
    costCoveragePct: number;
    missingCostProductsCount: number;
    paidRevenueSen: number;
    unpaidRevenueSen: number;
    totalOrders: number;
    cancelledOrders: number;
    totalUnitsSold: number;
    avgOrderValueSen: number;
    paymentBreakdown: {
      counter: { orders: number; revenueSen: number };
      duitnow_qr: { orders: number; revenueSen: number };
    };
    channelBreakdown?: {
      online: { orders: number; revenueSen: number };
      pos: { orders: number; revenueSen: number };
    };
    fulfillmentBreakdown?: {
      postage: { orders: number; revenueSen: number };
      delivery: { orders: number; revenueSen: number };
      pickup: { orders: number; revenueSen: number };
      pos: { orders: number; revenueSen: number };
    };
  };
  byProduct: Array<{
    menuItemId: string;
    title: string;
    unitsSold: number;
    orderCount: number;
    revenueSen: number;
    unitSharePct: number;
    hasCost: boolean;
    totalCostSen: number;
    profitSen: number | null;
    marginPct: number | null;
    avgUnitProfitSen: number | null;
  }>;
  byHour: Array<{
    hour: number;
    label: string;
    orders: number;
    units: number;
    revenueSen: number;
    topProducts: Array<{ title: string; units: number; revenueSen: number }>;
  }>;
  byDay: Array<{
    date: string;
    orders: number;
    units: number;
    revenueSen: number;
  }>;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await previewFetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...getTenantHeaders(),
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const adminApi = {
  getAuthStatus: () => apiJson<AuthStatusResponse>('/api/auth/status'),
  setupOwner: (payload: { name: string; email: string; password: string }) =>
    apiJson<{ user: AdminUser }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    apiJson<{ user: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => apiJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  getStoreInfo: () => apiJson<{ store: StoreInfo }>('/api/storefront').then((r) => r.store),

  getOrders: (status?: string) =>
    apiJson<{ orders: AdminOrder[] }>(
      status && status !== 'all' && status !== 'active'
        ? `/api/admin/orders?status=${encodeURIComponent(status)}`
        : '/api/admin/orders'
    ).then((r) => r.orders),

  createPosOrder: (payload: {
    items: Array<{
      menuItemId: string;
      variantId?: string;
      customTitle?: string;
      customPriceSen?: number;
      qty: number;
      modifierOptionIds?: string[];
      optionSummary?: string;
      notes?: string;
    }>;
    paymentMethod: 'counter' | 'duitnow_qr';
    paymentStatus: 'paid' | 'unpaid' | 'partial';
    paidSen?: number;
    status?: 'pending' | 'preparing' | 'ready' | 'completed';
    channel?: 'pos' | 'online';
    fulfillmentType?: 'pickup' | 'delivery' | 'postage';
    postageZone?: 'west' | 'east' | null;
    deliveryAddress?: string;
    deliveryNotes?: string;
    deliveryFeeSen?: number;
    discountSen?: number;
    customerName?: string;
    customerPhone?: string;
    tableOrPickup?: string;
    notes?: string;
  }) =>
    apiJson<{
      order: {
        id: string;
        queueNumber: string;
        subtotalSen?: number;
        discountSen?: number;
        totalSen: number;
        status: string;
        paymentMethod: string;
        paymentStatus: string;
      };
    }>('/api/admin/pos/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOrderStatus: (id: string, status: OrderStatus) =>
    apiJson<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  updateOrderPayment: (id: string, paymentStatus: PaymentStatus, paidSen?: number) =>
    apiJson<{ ok: boolean; paymentStatus?: PaymentStatus; paidSen?: number }>(
      `/api/admin/orders/${encodeURIComponent(id)}/payment`,
      {
        method: 'PATCH',
        body: JSON.stringify(
          paidSen !== undefined ? { paymentStatus, paidSen } : { paymentStatus }
        ),
      }
    ),

  updateOrderShipping: (
    id: string,
    payload: { courierName?: string | null; trackingNumber?: string | null }
  ) =>
    apiJson<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(id)}/shipping`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  bookLalamove: (orderId: string) =>
    apiJson<{
      ok: boolean;
      lalamoveOrderId: string;
      lalamoveStatus: string;
      lalamoveShareLink: string;
    }>(`/api/admin/orders/${encodeURIComponent(orderId)}/lalamove/book`, {
      method: 'POST',
    }),

  syncLalamove: (orderId: string) =>
    apiJson<{
      ok: boolean;
      lalamoveStatus: string;
      lalamoveShareLink: string;
    }>(`/api/admin/orders/${encodeURIComponent(orderId)}/lalamove/sync`, {
      method: 'POST',
    }),

  getSettings: () =>
    apiJson<{ settings: AdminSettings }>('/api/admin/settings').then((r) => r.settings),

  getAnalytics: (range: AnalyticsRange) =>
    apiJson<AnalyticsResponse>(`/api/admin/analytics?range=${encodeURIComponent(range)}`),

  getMenu: () =>
    apiJson<{
      categories: AdminCategory[];
      items: AdminMenuItem[];
      modifierGroups: ModifierGroup[];
    }>('/api/admin/menu'),

  createCategory: (payload: {
    label: string;
    railLabel?: string;
    iconKey?: string;
    sortOrder?: number;
  }) =>
    apiJson<{ id: string; slug: string }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCategory: (
    id: string,
    payload: Partial<{
      label: string;
      railLabel: string;
      iconKey: string;
      bannerImageUrl: string | null;
      sortOrder: number;
      isActive: boolean;
    }>
  ) =>
    apiJson<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  uploadCategoryBanner: async (id: string, file: File): Promise<{ ok: boolean; bannerImageUrl: string }> => {
    const form = new FormData();
    form.append('file', file);
    const res = await previewFetch(`/api/admin/categories/${encodeURIComponent(id)}/banner`, {
      method: 'POST',
      credentials: 'include',
      headers: getTenantHeaders(),
      body: form,
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      bannerImageUrl?: string;
      error?: string;
    };
    if (!res.ok || !data.bannerImageUrl) {
      throw new Error(data.error || 'Banner upload failed');
    }
    return { ok: true, bannerImageUrl: data.bannerImageUrl };
  },

  deleteCategory: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createMenuItem: (payload: {
    categoryId: string;
    title: string;
    tag: string;
    description: string;
    priceSen: number;
    costSen?: number | null;
    itemType?: string;
    modifierGroupIds?: string[];
  }) =>
    apiJson<{ id: string }>('/api/admin/menu/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMenuItem: (
    id: string,
    payload: Partial<{
      title: string;
      tag: string;
      description: string;
      longDescription: string | null;
      priceSen: number;
      costSen: number | null;
      itemType: string;
      isAvailable: boolean;
      stockQty: number | null;
      weightGrams: number;
      categoryId: string;
      sortOrder: number;
      imageUrl: string | null;
    }>
  ) =>
    apiJson<{ ok: boolean }>(`/api/admin/menu/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  setItemModifiers: (id: string, groupIds: string[]) =>
    apiJson<{ ok: boolean }>(`/api/admin/menu/items/${encodeURIComponent(id)}/modifiers`, {
      method: 'PUT',
      body: JSON.stringify({ groupIds }),
    }),

  setItemVariants: (
    id: string,
    variants: Array<{
      id?: string;
      label: string;
      sku?: string | null;
      priceSen: number;
      isAvailable: boolean;
      stockQty?: number | null;
      weightGrams?: number | null;
    }>
  ) =>
    apiJson<{ ok: boolean; variants: ProductVariant[] }>(
      `/api/admin/menu/items/${encodeURIComponent(id)}/variants`,
      {
        method: 'PUT',
        body: JSON.stringify({ variants }),
      }
    ),

  uploadMenuItemImage: (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiJson<{ ok: boolean; imageUrl: string }>(
      `/api/admin/menu/items/${encodeURIComponent(id)}/image`,
      {
        method: 'POST',
        body: form,
      }
    );
  },

  uploadProductGalleryImage: (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiJson<{ id: string; imageUrl: string; sortOrder: number }>(
      `/api/admin/menu/items/${encodeURIComponent(id)}/images`,
      {
        method: 'POST',
        body: form,
      }
    );
  },

  deleteProductGalleryImage: (id: string, imageId: string) =>
    apiJson<{ ok: boolean }>(
      `/api/admin/menu/items/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
      { method: 'DELETE' }
    ),

  deleteMenuItem: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/admin/menu/items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getModifiers: () =>
    apiJson<{ groups: ModifierGroup[] }>('/api/admin/modifiers').then((r) => r.groups),

  createModifierGroup: (payload: {
    name: string;
    selectionType: 'single' | 'multiple';
    minSelect?: number;
    maxSelect?: number;
    sortOrder?: number;
  }) =>
    apiJson<{ id: string; code: string }>('/api/admin/modifiers/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateModifierGroup: (
    id: string,
    payload: Partial<{
      name: string;
      selectionType: 'single' | 'multiple';
      minSelect: number;
      maxSelect: number;
      sortOrder: number;
    }>
  ) =>
    apiJson<{ ok: boolean }>(`/api/admin/modifiers/groups/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  assignModifierGroupToCategory: (groupId: string, categoryId: string) =>
    apiJson<{ ok: boolean; assignedCount: number }>(
      `/api/admin/modifiers/groups/${encodeURIComponent(groupId)}/assign-category`,
      {
        method: 'POST',
        body: JSON.stringify({ categoryId }),
      }
    ),

  deleteModifierGroup: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/admin/modifiers/groups/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createModifierOption: (
    groupId: string,
    payload: {
      label: string;
      shortLabel?: string;
      priceDeltaSen: number;
      isDefault?: boolean;
    }
  ) =>
    apiJson<{ id: string }>(
      `/api/admin/modifiers/groups/${encodeURIComponent(groupId)}/options`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  updateModifierOption: (
    id: string,
    payload: Partial<{
      label: string;
      shortLabel: string;
      priceDeltaSen: number;
      isDefault: boolean;
    }>
  ) =>
    apiJson<{ ok: boolean }>(`/api/admin/modifiers/options/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteModifierOption: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/admin/modifiers/options/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateSettings: (payload: {
    name?: string;
    themeId?: string;
    bgTheme?: 'white' | 'cream' | 'stone' | 'sage' | 'blush';
    heroStyle?: 'classic' | 'centered' | 'card' | 'compact';
    storefrontConfig?: StorefrontConfig | null;
    heroImageUrl?: string | null;
    heroSubtitle?: string | null;
    liveNotice?: string | null;
    instagramUrl?: string | null;
    threadsUrl?: string | null;
    tiktokUrl?: string | null;
    customUrl?: string | null;
    isOpen?: boolean;
    showBestSelling?: boolean;
    defaultAdminTab?: 'pos' | 'orders';
    partialPaymentEnabled?: boolean;
    duitnowLabel?: string | null;
    pickupEnabled?: boolean;
    pickupInstructions?: string | null;
    deliveryEnabled?: boolean;
    deliveryMode?: 'self' | 'runner_manual' | 'lalamove';
    deliveryAreaNote?: string | null;
    selfDeliveryFeeSen?: number;
    postageEnabled?: boolean;
    postageWestSen?: number;
    postageEastSen?: number;
    postageWestPerKgSen?: number;
    postageEastPerKgSen?: number;
    freePostageMinSen?: number | null;
    pickupAddress?: string | null;
    pickupLat?: string | null;
    pickupLng?: string | null;
    pickupPhone?: string | null;
    lalamoveEnabled?: boolean;
    lalamoveEnv?: 'sandbox' | 'production';
    lalamoveMarket?: string;
    lalamoveServiceType?: string;
    lalamoveApiKey?: string | null;
    lalamoveApiSecret?: string;
  }) =>
    apiJson<{ ok: boolean }>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  uploadDuitnowQr: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiJson<{ ok: boolean; duitnowQrUrl: string }>('/api/admin/settings/duitnow-qr', {
      method: 'POST',
      body: form,
    });
  },

  uploadHeroImage: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiJson<{ ok: boolean; heroImageUrl: string }>('/api/admin/settings/hero-image', {
      method: 'POST',
      body: form,
    });
  },

  getStaff: () => apiJson<{ staff: StaffMember[] }>('/api/admin/staff').then((r) => r.staff),

  createStaff: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'manager' | 'staff';
  }) =>
    apiJson<{ id: string; userId: string }>('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStaff: (membershipId: string, payload: { isActive?: boolean; role?: 'manager' | 'staff' }) =>
    apiJson<{ ok: boolean }>(`/api/admin/staff/${encodeURIComponent(membershipId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getDemoStatus: () =>
    apiJson<{ demoOrders: number; demoProducts: number }>('/api/admin/demo/status'),

  seedDemoData: () =>
    apiJson<{ ok: boolean; seededOrders: number; seededProducts: number }>('/api/admin/demo/seed', {
      method: 'POST',
    }),

  clearDemoData: () =>
    apiJson<{ ok: boolean; clearedOrders: number; clearedProducts: number }>('/api/admin/demo', {
      method: 'DELETE',
    }),
};
