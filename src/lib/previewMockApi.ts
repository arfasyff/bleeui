import { CATEGORIES, VOUCHERS } from '../data/menuData';
import defaultCoverImage from '../assets/images/atelier_kl_cover_1797024100875.jpg';
import type {
  AdminCategory,
  AdminMenuItem,
  AdminOrder,
  AdminSettings,
  AdminUser,
  AnalyticsRange,
  AnalyticsResponse,
  OrderStatus,
  PaymentStatus,
  StaffMember,
} from '../admin/adminApi';
import type {
  MenuCategory,
  ModifierGroup,
  PlacedOrder,
  ProductVariant,
} from '../types/menu';
import type { StorefrontPayload } from './api';
import {
  DEFAULT_STOREFRONT_CONFIG,
  mergeStorefrontConfig,
  type StorefrontConfig,
} from '../types/storefrontConfig';

const PREVIEW_STOREFRONT_CONFIG_KEY = 'bleemy_storefront_config_v1';

function loadPersistedStorefrontConfig(): StorefrontConfig {
  try {
    if (typeof window === 'undefined') return DEFAULT_STOREFRONT_CONFIG;
    const raw = window.localStorage.getItem(PREVIEW_STOREFRONT_CONFIG_KEY);
    if (!raw) return DEFAULT_STOREFRONT_CONFIG;
    return mergeStorefrontConfig(JSON.parse(raw) as Partial<StorefrontConfig>);
  } catch {
    return DEFAULT_STOREFRONT_CONFIG;
  }
}

function savePersistedStorefrontConfig(config: StorefrontConfig): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(PREVIEW_STOREFRONT_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

const DEFAULT_USER: AdminUser = {
  id: 'usr-owner-1',
  email: 'owner@blee.my',
  name: 'Aiman Hakimi',
  role: 'owner',
  storeId: 'store-bleemy-demo',
};

let currentUser: AdminUser | null = { ...DEFAULT_USER };

let settingsState: AdminSettings = {
  id: 'store-bleemy-demo',
  slug: 'atelier-kl',
  name: 'Atelier KL',
  themeId: 'obsidian',
  bgTheme: 'white',
  heroStyle: 'classic',
  storefrontConfig: loadPersistedStorefrontConfig(),
  heroImageUrl: defaultCoverImage,
  heroSubtitle: 'Thoughtful essentials for everyday living — crafted in Kuala Lumpur.',
  liveNotice: 'Same-day dispatch before 3pm · Fresh restock live today',
  instagramUrl: 'https://instagram.com',
  threadsUrl: null,
  tiktokUrl: 'https://tiktok.com',
  customUrl: null,
  currency: 'RM',
  isOpen: true,
  showBestSelling: true,
  duitnowQrUrl: null,
  duitnowLabel: 'Atelier KL Enterprise (Maybank)',
  pickupEnabled: true,
  pickupInstructions: 'Show your order number at the Bangsar South studio counter.',
  deliveryEnabled: true,
  deliveryMode: 'self',
  deliveryAreaNote: 'Same-day runner across Klang Valley (11am – 7pm)',
  selfDeliveryFeeSen: 800,
  postageEnabled: true,
  postageWestSen: 800,
  postageEastSen: 1500,
  postageWestPerKgSen: 300,
  postageEastPerKgSen: 500,
  freePostageMinSen: 15000,
  pickupAddress: 'Unit 12-3, Vertical Podium, Bangsar South, 59200 Kuala Lumpur',
  pickupLat: '3.1112',
  pickupLng: '101.6657',
  pickupPhone: '012-345 6789',
  lalamoveEnabled: false,
  lalamoveEnv: 'sandbox',
  lalamoveMarket: 'MY',
  lalamoveServiceType: 'MOTORCYCLE',
  lalamoveApiKey: null,
  hasLalamoveSecret: false,
  defaultAdminTab: 'pos',
  partialPaymentEnabled: true,
};

interface PlatformAdminMock {
  id: string;
  email: string;
  name: string;
}

interface PlatformStoreMock {
  id: string;
  slug: string;
  name: string;
  themeId: string;
  currency: string;
  isOpen: boolean;
  productCount: number;
  orderCount: number;
  hasOwner: boolean;
  createdAt: string;
}

let platformAdminState: PlatformAdminMock | null = {
  id: 'plat-admin-1',
  email: 'admin@blee.my',
  name: 'Platform Admin',
};

let platformStoresState: PlatformStoreMock[] = [
  {
    id: settingsState.id,
    slug: settingsState.slug,
    name: settingsState.name,
    themeId: settingsState.themeId,
    currency: settingsState.currency,
    isOpen: settingsState.isOpen,
    productCount: 12,
    orderCount: 3,
    hasOwner: true,
    createdAt: new Date(Date.now() - 10 * 86400 * 1000).toISOString(),
  },
];

let modifierGroupsState: ModifierGroup[] = [
  {
    id: 'mg-gift-wrap',
    code: 'gift_wrap',
    name: 'Gift Wrapping',
    selectionType: 'single',
    minSelect: 0,
    maxSelect: 1,
    options: [
      { id: 'mo-wrap-none', label: 'Standard Packaging', shortLabel: 'Standard', priceDeltaSen: 0, isDefault: true },
      { id: 'mo-wrap-ribbon', label: 'Signature Ribbon Box', shortLabel: 'Ribbon Box', priceDeltaSen: 1200, isDefault: false },
      { id: 'mo-wrap-furoshiki', label: 'Linen Furoshiki Wrap', shortLabel: 'Furoshiki', priceDeltaSen: 2200, isDefault: false },
    ],
  },
  {
    id: 'mg-greeting-card',
    code: 'greeting_card',
    name: 'Handwritten Note Card',
    selectionType: 'single',
    minSelect: 0,
    maxSelect: 1,
    options: [
      { id: 'mo-card-none', label: 'No Card', shortLabel: 'No Card', priceDeltaSen: 0, isDefault: true },
      { id: 'mo-card-bday', label: 'Birthday Card + Note', shortLabel: 'Birthday Card', priceDeltaSen: 500, isDefault: false },
      { id: 'mo-card-thanks', label: 'Thank You Card + Note', shortLabel: 'Thank You Card', priceDeltaSen: 500, isDefault: false },
    ],
  },
];

let categoriesState: AdminCategory[] = CATEGORIES.map((cat, idx) => ({
  id: cat.id,
  slug: cat.id,
  label: cat.label,
  railLabel: cat.railLabel,
  iconKey: cat.iconKey ?? 'sparkles',
  bannerImageUrl: cat.bannerImageUrl ?? null,
  sortOrder: idx,
  isActive: true,
}));

let itemsState: AdminMenuItem[] = CATEGORIES.flatMap((cat) =>
  cat.items.map((item, idx) => ({
    id: item.id,
    categoryId: cat.id,
    title: item.title,
    tag: item.tag,
    description: item.description,
    longDescription: item.longDescription ?? null,
    priceSen: Math.round(item.price * 100),
    costSen: Math.round(item.price * 100 * 0.42),
    itemType: item.itemType ?? 'Retail',
    illustrationKey: item.illustration,
    imageUrl: item.imageUrl ?? null,
    images: item.images ?? [],
    isAvailable: true,
    stockQty: 24,
    weightGrams: item.weightGrams ?? 350,
    sortOrder: idx,
    modifierGroupIds: item.modifierGroupIds ?? [],
    variants: item.variants ?? [],
  }))
);

const nowIso = (minsAgo: number) => new Date(Date.now() - minsAgo * 60_000).toISOString();
const todayStr = () => new Date().toISOString().slice(0, 10);

let ordersState: AdminOrder[] = [
  {
    id: 'ord-demo-104',
    queueNumber: 'A104',
    orderDate: todayStr(),
    status: 'pending',
    paymentMethod: 'duitnow_qr',
    paymentStatus: 'pending_verification',
    paymentProofUrl: null,
    customerName: 'Nurul Izzah',
    customerPhone: '012-889 4412',
    tableOrPickup: 'Self Pickup',
    fulfillmentType: 'pickup',
    channel: 'online',
    postageZone: null,
    totalWeightGrams: 550,
    courierName: null,
    trackingNumber: null,
    deliveryAddress: null,
    deliveryNotes: null,
    deliveryLat: null,
    deliveryLng: null,
    deliveryFeeSen: 0,
    lalamoveOrderId: null,
    lalamoveStatus: null,
    lalamoveShareLink: null,
    voucherCode: 'WELCOME10',
    subtotalSen: 21800,
    discountSen: 1000,
    totalSen: 20800,
    notes: 'Please include gift receipt',
    createdAt: nowIso(14),
    items: [
      {
        id: 'oi-104-1',
        menuItemId: 'relaxed-linen-shirt',
        titleSnapshot: 'Relaxed Linen Overshirt',
        unitPriceSen: 12900,
        qty: 1,
        optionSummary: 'Oat · M',
        notes: null,
      },
      {
        id: 'oi-104-2',
        menuItemId: 'botanical-glow-serum',
        titleSnapshot: 'Botanical Barrier Serum',
        unitPriceSen: 8900,
        qty: 1,
        optionSummary: '30ml Standard',
        notes: null,
      },
    ],
  },
  {
    id: 'ord-demo-103',
    queueNumber: 'A103',
    orderDate: todayStr(),
    status: 'preparing',
    paymentMethod: 'duitnow_qr',
    paymentStatus: 'paid',
    paymentProofUrl: null,
    customerName: 'Daniel Tan',
    customerPhone: '017-612 3098',
    tableOrPickup: null,
    fulfillmentType: 'postage',
    channel: 'online',
    postageZone: 'west',
    totalWeightGrams: 800,
    courierName: 'J&T Express',
    trackingNumber: 'MY6300192847',
    deliveryAddress: '28 Jalan SS2/66, 47300 Petaling Jaya, Selangor',
    deliveryNotes: 'Leave with guardhouse',
    deliveryLat: null,
    deliveryLng: null,
    deliveryFeeSen: 0,
    lalamoveOrderId: null,
    lalamoveStatus: null,
    lalamoveShareLink: null,
    voucherCode: 'GIFT15',
    subtotalSen: 16000,
    discountSen: 1500,
    totalSen: 14500,
    notes: 'Happy Birthday Sarah!',
    createdAt: nowIso(48),
    items: [
      {
        id: 'oi-103-1',
        menuItemId: 'signature-gift-hamper',
        titleSnapshot: 'Curated Self-Care Box',
        unitPriceSen: 16000,
        qty: 1,
        optionSummary: 'Ribbon Box',
        notes: null,
      },
    ],
  },
  {
    id: 'ord-demo-102',
    queueNumber: 'A102',
    orderDate: todayStr(),
    status: 'completed',
    paymentMethod: 'counter',
    paymentStatus: 'paid',
    paymentProofUrl: null,
    customerName: 'Walk-in Customer',
    customerPhone: null,
    tableOrPickup: 'POS Counter',
    fulfillmentType: 'pickup',
    channel: 'pos',
    postageZone: null,
    totalWeightGrams: 400,
    courierName: null,
    trackingNumber: null,
    deliveryAddress: null,
    deliveryNotes: null,
    deliveryLat: null,
    deliveryLng: null,
    deliveryFeeSen: 0,
    lalamoveOrderId: null,
    lalamoveStatus: null,
    lalamoveShareLink: null,
    voucherCode: null,
    subtotalSen: 15300,
    discountSen: 0,
    totalSen: 15300,
    notes: null,
    createdAt: nowIso(125),
    items: [
      {
        id: 'oi-102-1',
        menuItemId: 'everyday-canvas-tote',
        titleSnapshot: 'Heavyweight Canvas Tote',
        unitPriceSen: 6800,
        qty: 1,
        optionSummary: 'Natural Ecru',
        notes: null,
      },
      {
        id: 'oi-102-2',
        menuItemId: 'matte-insulated-tumbler',
        titleSnapshot: 'Matte Insulated Tumbler 500ml',
        unitPriceSen: 8500,
        qty: 1,
        optionSummary: 'Sage Matte',
        notes: null,
      },
    ],
  },
];

let staffState: StaffMember[] = [
  {
    membershipId: 'mem-1',
    userId: DEFAULT_USER.id,
    name: DEFAULT_USER.name,
    email: DEFAULT_USER.email,
    role: 'owner',
    isActive: true,
    createdAt: nowIso(14400),
  },
  {
    membershipId: 'mem-2',
    userId: 'usr-mgr-2',
    name: 'Farah Nadia',
    email: 'farah@blee.my',
    role: 'manager',
    isActive: true,
    createdAt: nowIso(7200),
  },
  {
    membershipId: 'mem-3',
    userId: 'usr-stf-3',
    name: 'Jason Lim',
    email: 'jason@blee.my',
    role: 'staff',
    isActive: true,
    createdAt: nowIso(2880),
  },
];

let queueCounter = 105;

function buildStorefrontPayload(): StorefrontPayload {
  const activeCategories: MenuCategory[] = categoriesState
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((cat) => {
      const catItems = itemsState
        .filter((it) => it.categoryId === cat.id && it.isAvailable)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((it) => ({
          id: it.id,
          tag: it.tag,
          title: it.title,
          price: it.priceSen / 100,
          priceSen: it.priceSen,
          displayPrice: `${settingsState.currency} ${(it.priceSen / 100).toFixed(2)}`,
          illustration: it.illustrationKey,
          imageUrl: it.imageUrl,
          images: it.images,
          description: it.description,
          longDescription: it.longDescription,
          itemType: it.itemType,
          stockQty: it.stockQty,
          weightGrams: it.weightGrams,
          modifierGroupIds: it.modifierGroupIds,
          variants: it.variants,
        }));
      return {
        id: cat.slug,
        dbId: cat.id,
        label: cat.label,
        railLabel: cat.railLabel,
        iconKey: cat.iconKey,
        bannerImageUrl: cat.bannerImageUrl,
        items: catItems,
      };
    })
    .filter((c) => c.items.length > 0);

  return {
    store: { ...settingsState },
    categories: activeCategories,
    modifiers: modifierGroupsState,
    promoSlides: [],
  };
}

function buildAnalytics(range: AnalyticsRange): AnalyticsResponse {
  const validOrders = ordersState.filter((o) => o.status !== 'cancelled');
  const cancelledOrders = ordersState.filter((o) => o.status === 'cancelled').length;

  let totalRevenueSen = 0;
  let totalProductRevenueSen = 0;
  let totalDiscountSen = 0;
  let totalCostSen = 0;
  let paidRevenueSen = 0;
  let unpaidRevenueSen = 0;
  let totalUnitsSold = 0;

  const paymentBreakdown = {
    counter: { orders: 0, revenueSen: 0 },
    duitnow_qr: { orders: 0, revenueSen: 0 },
  };
  const channelBreakdown = {
    online: { orders: 0, revenueSen: 0 },
    pos: { orders: 0, revenueSen: 0 },
  };
  const fulfillmentBreakdown = {
    postage: { orders: 0, revenueSen: 0 },
    delivery: { orders: 0, revenueSen: 0 },
    pickup: { orders: 0, revenueSen: 0 },
    pos: { orders: 0, revenueSen: 0 },
  };

  const productMap = new Map<
    string,
    {
      menuItemId: string;
      title: string;
      unitsSold: number;
      orderIds: Set<string>;
      revenueSen: number;
      totalCostSen: number;
      hasCost: boolean;
    }
  >();

  for (const ord of validOrders) {
    totalRevenueSen += ord.totalSen;
    totalProductRevenueSen += ord.subtotalSen;
    totalDiscountSen += ord.discountSen;
    if (ord.paymentStatus === 'paid') paidRevenueSen += ord.totalSen;
    else unpaidRevenueSen += ord.totalSen;

    const pm = paymentBreakdown[ord.paymentMethod];
    pm.orders += 1;
    pm.revenueSen += ord.totalSen;

    const ch = ord.channel === 'pos' ? channelBreakdown.pos : channelBreakdown.online;
    ch.orders += 1;
    ch.revenueSen += ord.totalSen;

    if (ord.channel === 'pos') {
      fulfillmentBreakdown.pos.orders += 1;
      fulfillmentBreakdown.pos.revenueSen += ord.totalSen;
    } else {
      fulfillmentBreakdown[ord.fulfillmentType].orders += 1;
      fulfillmentBreakdown[ord.fulfillmentType].revenueSen += ord.totalSen;
    }

    for (const item of ord.items) {
      totalUnitsSold += item.qty;
      const catalog = itemsState.find((i) => i.id === item.menuItemId);
      const unitCost = catalog?.costSen ?? Math.round(item.unitPriceSen * 0.42);
      const lineRev = item.unitPriceSen * item.qty;
      const lineCost = unitCost * item.qty;
      totalCostSen += lineCost;

      const existing = productMap.get(item.menuItemId) ?? {
        menuItemId: item.menuItemId,
        title: item.titleSnapshot,
        unitsSold: 0,
        orderIds: new Set<string>(),
        revenueSen: 0,
        totalCostSen: 0,
        hasCost: true,
      };
      existing.unitsSold += item.qty;
      existing.orderIds.add(ord.id);
      existing.revenueSen += lineRev;
      existing.totalCostSen += lineCost;
      productMap.set(item.menuItemId, existing);
    }
  }

  const estimatedProfitSen = totalRevenueSen - totalCostSen;
  const profitMarginPct =
    totalRevenueSen > 0 ? Math.round((estimatedProfitSen / totalRevenueSen) * 1000) / 10 : null;

  const byProduct = Array.from(productMap.values())
    .sort((a, b) => b.revenueSen - a.revenueSen)
    .map((p) => {
      const profitSen = p.revenueSen - p.totalCostSen;
      return {
        menuItemId: p.menuItemId,
        title: p.title,
        unitsSold: p.unitsSold,
        orderCount: p.orderIds.size,
        revenueSen: p.revenueSen,
        unitSharePct: totalUnitsSold > 0 ? Math.round((p.unitsSold / totalUnitsSold) * 100) : 0,
        hasCost: p.hasCost,
        totalCostSen: p.totalCostSen,
        profitSen,
        marginPct: p.revenueSen > 0 ? Math.round((profitSen / p.revenueSen) * 1000) / 10 : null,
        avgUnitProfitSen: p.unitsSold > 0 ? Math.round(profitSen / p.unitsSold) : null,
      };
    });

  const byHour = Array.from({ length: 12 }, (_, idx) => {
    const hour = 10 + idx;
    const sampleHit = validOrders.filter((o) => new Date(o.createdAt).getHours() === hour);
    const rev = sampleHit.reduce((s, o) => s + o.totalSen, 0);
    const units = sampleHit.reduce((s, o) => s + o.items.reduce((u, i) => u + i.qty, 0), 0);
    return {
      hour,
      label: `${hour > 12 ? hour - 12 : hour}${hour >= 12 ? 'pm' : 'am'}`,
      orders: sampleHit.length,
      units,
      revenueSen: rev,
      topProducts: [],
    };
  });

  const byDay = [
    {
      date: todayStr(),
      orders: validOrders.length,
      units: totalUnitsSold,
      revenueSen: totalRevenueSen,
    },
  ];

  return {
    range,
    summary: {
      totalRevenueSen,
      totalProductRevenueSen,
      totalDiscountSen,
      totalCostSen,
      estimatedProfitSen,
      profitMarginPct,
      costCoveragePct: 100,
      missingCostProductsCount: 0,
      paidRevenueSen,
      unpaidRevenueSen,
      totalOrders: validOrders.length,
      cancelledOrders,
      totalUnitsSold,
      avgOrderValueSen: validOrders.length > 0 ? Math.round(totalRevenueSen / validOrders.length) : 0,
      paymentBreakdown,
      channelBreakdown,
      fulfillmentBreakdown,
    },
    byProduct,
    byHour,
    byDay,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function parseJsonBody(init?: RequestInit): Promise<Record<string, unknown>> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function handleMockApi(urlStr: string, init?: RequestInit): Promise<Response> {
  const url = new URL(urlStr, window.location.origin);
  const path = url.pathname;
  const method = (init?.method ?? 'GET').toUpperCase();

  // Storefront
  if (path === '/api/storefront' && method === 'GET') {
    return jsonResponse(buildStorefrontPayload());
  }

  // Product detail
  const prodMatch = path.match(/^\/api\/products\/([^/]+)$/);
  if (prodMatch && method === 'GET') {
    const id = decodeURIComponent(prodMatch[1]);
    const item = itemsState.find((i) => i.id === id);
    if (!item) return jsonResponse({ error: 'Product not found' }, 404);
    return jsonResponse({
      id: item.id,
      description: item.description,
      longDescription: item.longDescription ?? null,
      imageUrl: item.imageUrl,
      images: item.images ?? [],
    });
  }

  // Voucher validation
  if (path === '/api/vouchers/validate' && method === 'POST') {
    const body = await parseJsonBody(init);
    const code = String(body.code ?? '').trim().toUpperCase();
    const subtotalSen = Number(body.subtotalSen ?? 0);
    const found = VOUCHERS.find((v) => v.code.toUpperCase() === code);
    if (!found) {
      return jsonResponse({ valid: false, error: 'Promo code not found' }, 400);
    }
    if (subtotalSen < found.minSpend * 100) {
      return jsonResponse(
        {
          valid: false,
          error: `Minimum spend of ${settingsState.currency} ${found.minSpend.toFixed(2)} required`,
        },
        400
      );
    }
    return jsonResponse({
      valid: true,
      voucher: {
        code: found.code,
        title: found.title,
        subtitle: found.subtitle,
        discountSen: Math.round(found.discount * 100),
        minSpendSen: Math.round(found.minSpend * 100),
      },
    });
  }

  // Storefront create order
  if (path === '/api/orders' && method === 'POST') {
    const body = await parseJsonBody(init);
    const reqItems = Array.isArray(body.items) ? (body.items as Array<Record<string, unknown>>) : [];
    const orderItems = reqItems.map((ri, idx) => {
      const menuItem = itemsState.find((m) => m.id === ri.menuItemId);
      const variant = menuItem?.variants.find((v) => v.id === ri.variantId);
      const unitPriceSen = variant ? variant.priceSen : (menuItem?.priceSen ?? 0);
      const qty = Math.max(1, Number(ri.qty ?? 1));
      return {
        id: `oi-${Date.now()}-${idx}`,
        menuItemId: String(ri.menuItemId ?? ''),
        titleSnapshot: menuItem?.title ?? 'Product',
        unitPriceSen,
        qty,
        optionSummary: typeof ri.optionSummary === 'string' ? ri.optionSummary : variant?.label ?? null,
        notes: typeof ri.notes === 'string' ? ri.notes : null,
      };
    });
    const subtotalSen = orderItems.reduce((s, it) => s + it.unitPriceSen * it.qty, 0);
    const voucherCode = typeof body.voucherCode === 'string' ? body.voucherCode.toUpperCase() : null;
    const voucher = voucherCode ? VOUCHERS.find((v) => v.code === voucherCode) : null;
    const discountSen =
      voucher && subtotalSen >= voucher.minSpend * 100 ? Math.round(voucher.discount * 100) : 0;
    const deliveryFeeSen = Number(body.deliveryFeeSen ?? 0);
    const totalSen = Math.max(0, subtotalSen - discountSen + deliveryFeeSen);
    const queueNumber = `A${queueCounter++}`;
    const orderId = `ord-${Date.now()}`;
    const paymentMethod = body.paymentMethod === 'duitnow_qr' ? 'duitnow_qr' : 'counter';
    const fulfillmentType =
      body.fulfillmentType === 'delivery' || body.fulfillmentType === 'postage'
        ? body.fulfillmentType
        : 'pickup';

    const newOrder: AdminOrder = {
      id: orderId,
      queueNumber,
      orderDate: todayStr(),
      status: 'pending',
      paymentMethod,
      paymentStatus: 'unpaid',
      paymentProofUrl: null,
      customerName: typeof body.customerName === 'string' ? body.customerName : null,
      customerPhone: typeof body.customerPhone === 'string' ? body.customerPhone : null,
      tableOrPickup: typeof body.tableOrPickup === 'string' ? body.tableOrPickup : null,
      fulfillmentType,
      channel: 'online',
      postageZone: body.postageZone === 'east' ? 'east' : body.postageZone === 'west' ? 'west' : null,
      totalWeightGrams: 500,
      courierName: null,
      trackingNumber: null,
      deliveryAddress: typeof body.deliveryAddress === 'string' ? body.deliveryAddress : null,
      deliveryNotes: typeof body.deliveryNotes === 'string' ? body.deliveryNotes : null,
      deliveryLat: null,
      deliveryLng: null,
      deliveryFeeSen,
      lalamoveOrderId: null,
      lalamoveStatus: null,
      lalamoveShareLink: null,
      voucherCode,
      subtotalSen,
      discountSen,
      totalSen,
      notes: null,
      createdAt: new Date().toISOString(),
      items: orderItems,
    };
    ordersState = [newOrder, ...ordersState];

    const placed: PlacedOrder = {
      id: newOrder.id,
      queueNumber: newOrder.queueNumber,
      status: newOrder.status,
      fulfillmentType: newOrder.fulfillmentType,
      postageZone: newOrder.postageZone,
      totalWeightGrams: newOrder.totalWeightGrams,
      paymentMethod: newOrder.paymentMethod,
      paymentStatus: newOrder.paymentStatus,
      subtotalSen: newOrder.subtotalSen,
      discountSen: newOrder.discountSen,
      deliveryFeeSen: newOrder.deliveryFeeSen,
      totalSen: newOrder.totalSen,
      currency: settingsState.currency,
      duitnowQrUrl: settingsState.duitnowQrUrl,
      duitnowLabel: settingsState.duitnowLabel,
      createdAt: newOrder.createdAt,
    };
    return jsonResponse({ order: placed }, 201);
  }

  // Public Order Status Tracker (lookup by order id or queue number)
  if (path === '/api/orders/track' && method === 'GET') {
    const rawRef = (url.searchParams.get('ref') ?? '').trim();
    const normalizedRef = rawRef.replace(/^#/, '').toUpperCase();
    const found = ordersState.find(
      (o) =>
        o.id === rawRef ||
        o.queueNumber.replace(/^#/, '').toUpperCase() === normalizedRef
    );
    if (!found) {
      return jsonResponse({ error: `No order found for “${rawRef}”.` }, 404);
    }
    return jsonResponse({
      order: {
        id: found.id,
        queueNumber: found.queueNumber,
        status: found.status,
        paymentMethod: found.paymentMethod,
        paymentStatus: found.paymentStatus,
        fulfillmentType: found.fulfillmentType ?? 'pickup',
        postageZone: found.postageZone ?? null,
        courierName: found.courierName ?? null,
        trackingNumber: found.trackingNumber ?? null,
        deliveryAddress: found.deliveryAddress ?? null,
        lalamoveStatus: found.lalamoveStatus ?? null,
        lalamoveShareLink: found.lalamoveShareLink ?? null,
        subtotalSen: found.subtotalSen,
        discountSen: found.discountSen,
        deliveryFeeSen: found.deliveryFeeSen ?? 0,
        totalSen: found.totalSen,
        currency: settingsState.currency,
        duitnowQrUrl: settingsState.duitnowQrUrl,
        duitnowLabel: settingsState.duitnowLabel,
        createdAt: found.createdAt,
        items: found.items.map((it) => ({
          id: it.id,
          titleSnapshot: it.titleSnapshot,
          optionSummary: it.optionSummary,
          qty: it.qty,
          lineTotalSen: it.unitPriceSen * it.qty,
        })),
      },
    });
  }

  // Payment proof upload
  const proofMatch = path.match(/^\/api\/orders\/([^/]+)\/payment-proof$/);
  if (proofMatch && method === 'POST') {
    const id = decodeURIComponent(proofMatch[1]);
    ordersState = ordersState.map((o) =>
      o.id === id ? { ...o, paymentStatus: 'pending_verification' } : o
    );
    return jsonResponse({
      paymentStatus: 'pending_verification',
      paymentProofUrl: '#preview-receipt-uploaded',
    });
  }

  // Auth
  if (path === '/api/auth/status' && method === 'GET') {
    return jsonResponse({ needsSetup: false, user: currentUser });
  }
  if (path === '/api/auth/login' && method === 'POST') {
    const body = await parseJsonBody(init);
    currentUser = {
      ...DEFAULT_USER,
      email: typeof body.email === 'string' && body.email ? body.email : DEFAULT_USER.email,
    };
    return jsonResponse({ user: currentUser });
  }
  if (path === '/api/auth/setup' && method === 'POST') {
    const body = await parseJsonBody(init);
    currentUser = {
      ...DEFAULT_USER,
      name: typeof body.name === 'string' && body.name ? body.name : DEFAULT_USER.name,
      email: typeof body.email === 'string' && body.email ? body.email : DEFAULT_USER.email,
    };
    return jsonResponse({ user: currentUser });
  }
  if (path === '/api/auth/logout' && method === 'POST') {
    currentUser = null;
    return jsonResponse({ ok: true });
  }

  // Admin Orders
  if (path === '/api/admin/orders' && method === 'GET') {
    const status = url.searchParams.get('status');
    const filtered = status ? ordersState.filter((o) => o.status === status) : ordersState;
    return jsonResponse({ orders: filtered });
  }

  if (path === '/api/admin/pos/orders' && method === 'POST') {
    const body = await parseJsonBody(init);
    const reqItems = Array.isArray(body.items) ? (body.items as Array<Record<string, unknown>>) : [];
    const orderItems = reqItems.map((ri, idx) => {
      const menuItem = itemsState.find((m) => m.id === ri.menuItemId);
      const variant = menuItem?.variants.find((v) => v.id === ri.variantId);
      const unitPriceSen =
        typeof ri.customPriceSen === 'number'
          ? ri.customPriceSen
          : variant
            ? variant.priceSen
            : (menuItem?.priceSen ?? 0);
      const qty = Math.max(1, Number(ri.qty ?? 1));
      return {
        id: `oi-pos-${Date.now()}-${idx}`,
        menuItemId: String(ri.menuItemId ?? 'custom'),
        titleSnapshot:
          typeof ri.customTitle === 'string' && ri.customTitle
            ? ri.customTitle
            : (menuItem?.title ?? 'Custom Item'),
        unitPriceSen,
        qty,
        optionSummary: typeof ri.optionSummary === 'string' ? ri.optionSummary : variant?.label ?? null,
        notes: typeof ri.notes === 'string' ? ri.notes : null,
      };
    });
    const subtotalSen = orderItems.reduce((s, it) => s + it.unitPriceSen * it.qty, 0);
    const discountSen = Number(body.discountSen ?? 0);
    const deliveryFeeSen = Number(body.deliveryFeeSen ?? 0);
    const totalSen = Math.max(0, subtotalSen - discountSen + deliveryFeeSen);
    const queueNumber = `P${queueCounter++}`;
    const paymentStatus: PaymentStatus =
      body.paymentStatus === 'unpaid' ||
      body.paymentStatus === 'partial' ||
      body.paymentStatus === 'pending_verification'
        ? body.paymentStatus
        : 'paid';
    const paidSen =
      typeof body.paidSen === 'number'
        ? body.paidSen
        : paymentStatus === 'paid'
          ? totalSen
          : 0;
    const newOrder: AdminOrder = {
      id: `ord-pos-${Date.now()}`,
      queueNumber,
      orderDate: todayStr(),
      status: (body.status as OrderStatus) ?? 'completed',
      paymentMethod: body.paymentMethod === 'duitnow_qr' ? 'duitnow_qr' : 'counter',
      paymentStatus,
      paidSen,
      paymentProofUrl: null,
      customerName: typeof body.customerName === 'string' ? body.customerName : 'Walk-in Customer',
      customerPhone: typeof body.customerPhone === 'string' ? body.customerPhone : null,
      tableOrPickup: typeof body.tableOrPickup === 'string' ? body.tableOrPickup : 'POS Counter',
      fulfillmentType:
        body.fulfillmentType === 'delivery' || body.fulfillmentType === 'postage'
          ? body.fulfillmentType
          : 'pickup',
      channel: body.channel === 'online' ? 'online' : 'pos',
      postageZone: body.postageZone === 'east' ? 'east' : body.postageZone === 'west' ? 'west' : null,
      totalWeightGrams: 0,
      courierName: null,
      trackingNumber: null,
      deliveryAddress: typeof body.deliveryAddress === 'string' ? body.deliveryAddress : null,
      deliveryNotes: typeof body.deliveryNotes === 'string' ? body.deliveryNotes : null,
      deliveryLat: null,
      deliveryLng: null,
      deliveryFeeSen,
      lalamoveOrderId: null,
      lalamoveStatus: null,
      lalamoveShareLink: null,
      voucherCode: null,
      subtotalSen,
      discountSen,
      totalSen,
      notes: typeof body.notes === 'string' ? body.notes : null,
      createdAt: new Date().toISOString(),
      items: orderItems,
    };
    ordersState = [newOrder, ...ordersState];
    return jsonResponse({ order: newOrder }, 201);
  }

  const orderStatusMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/status$/);
  if (orderStatusMatch && method === 'PATCH') {
    const id = decodeURIComponent(orderStatusMatch[1]);
    const body = await parseJsonBody(init);
    ordersState = ordersState.map((o) =>
      o.id === id ? { ...o, status: body.status as OrderStatus } : o
    );
    return jsonResponse({ ok: true });
  }

  const orderPaymentMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/payment$/);
  if (orderPaymentMatch && method === 'PATCH') {
    const id = decodeURIComponent(orderPaymentMatch[1]);
    const body = await parseJsonBody(init);
    const nextStatus = body.paymentStatus as PaymentStatus;
    const paidSen = typeof body.paidSen === 'number' ? body.paidSen : undefined;
    ordersState = ordersState.map((o) =>
      o.id === id
        ? {
            ...o,
            paymentStatus: nextStatus,
            paidSen: paidSen !== undefined ? paidSen : nextStatus === 'paid' ? o.totalSen : o.paidSen,
          }
        : o
    );
    return jsonResponse({ ok: true, paymentStatus: nextStatus, paidSen });
  }

  const orderShipMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/shipping$/);
  if (orderShipMatch && method === 'PATCH') {
    const id = decodeURIComponent(orderShipMatch[1]);
    const body = await parseJsonBody(init);
    ordersState = ordersState.map((o) =>
      o.id === id
        ? {
            ...o,
            courierName: (body.courierName as string | null) ?? o.courierName,
            trackingNumber: (body.trackingNumber as string | null) ?? o.trackingNumber,
          }
        : o
    );
    return jsonResponse({ ok: true });
  }

  // Analytics
  if (path === '/api/admin/analytics' && method === 'GET') {
    const range = (url.searchParams.get('range') as AnalyticsRange) || '7d';
    return jsonResponse(buildAnalytics(range));
  }

  // Admin Menu & Categories
  if (path === '/api/admin/menu' && method === 'GET') {
    return jsonResponse({
      categories: categoriesState,
      items: itemsState,
      modifierGroups: modifierGroupsState,
    });
  }

  if (path === '/api/admin/categories' && method === 'POST') {
    const body = await parseJsonBody(init);
    const label = String(body.label ?? 'New Category');
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `cat-${Date.now()}`;
    const id = `${slug}-${Date.now().toString(36)}`;
    categoriesState.push({
      id,
      slug,
      label,
      railLabel: String(body.railLabel ?? label),
      iconKey: String(body.iconKey ?? 'sparkles'),
      bannerImageUrl: null,
      sortOrder: Number(body.sortOrder ?? categoriesState.length),
      isActive: true,
    });
    return jsonResponse({ id, slug }, 201);
  }

  const catMatch = path.match(/^\/api\/admin\/categories\/([^/]+)$/);
  if (catMatch && method === 'PATCH') {
    const id = decodeURIComponent(catMatch[1]);
    const body = await parseJsonBody(init);
    categoriesState = categoriesState.map((c) => (c.id === id ? { ...c, ...body } : c));
    return jsonResponse({ ok: true });
  }
  if (catMatch && method === 'DELETE') {
    const id = decodeURIComponent(catMatch[1]);
    categoriesState = categoriesState.filter((c) => c.id !== id);
    return jsonResponse({ ok: true });
  }

  if (path === '/api/admin/menu/items' && method === 'POST') {
    const body = await parseJsonBody(init);
    const id = `item-${Date.now().toString(36)}`;
    itemsState.push({
      id,
      categoryId: String(body.categoryId ?? categoriesState[0]?.id ?? 'new-arrivals'),
      title: String(body.title ?? 'Untitled Product'),
      tag: String(body.tag ?? 'New'),
      description: String(body.description ?? ''),
      longDescription: null,
      priceSen: Number(body.priceSen ?? 0),
      costSen: typeof body.costSen === 'number' ? body.costSen : null,
      itemType: String(body.itemType ?? 'Retail'),
      illustrationKey: 'default-product',
      imageUrl: null,
      images: [],
      isAvailable: true,
      stockQty: null,
      weightGrams: 300,
      sortOrder: itemsState.length,
      modifierGroupIds: Array.isArray(body.modifierGroupIds) ? (body.modifierGroupIds as string[]) : [],
      variants: [],
    });
    return jsonResponse({ id }, 201);
  }

  const itemMatch = path.match(/^\/api\/admin\/menu\/items\/([^/]+)$/);
  if (itemMatch && method === 'PATCH') {
    const id = decodeURIComponent(itemMatch[1]);
    const body = await parseJsonBody(init);
    itemsState = itemsState.map((it) => (it.id === id ? { ...it, ...body } : it));
    return jsonResponse({ ok: true });
  }
  if (itemMatch && method === 'DELETE') {
    const id = decodeURIComponent(itemMatch[1]);
    itemsState = itemsState.filter((it) => it.id !== id);
    return jsonResponse({ ok: true });
  }

  const itemModMatch = path.match(/^\/api\/admin\/menu\/items\/([^/]+)\/modifiers$/);
  if (itemModMatch && method === 'PUT') {
    const id = decodeURIComponent(itemModMatch[1]);
    const body = await parseJsonBody(init);
    const groupIds = Array.isArray(body.groupIds) ? (body.groupIds as string[]) : [];
    itemsState = itemsState.map((it) => (it.id === id ? { ...it, modifierGroupIds: groupIds } : it));
    return jsonResponse({ ok: true });
  }

  const itemVarMatch = path.match(/^\/api\/admin\/menu\/items\/([^/]+)\/variants$/);
  if (itemVarMatch && method === 'PUT') {
    const id = decodeURIComponent(itemVarMatch[1]);
    const body = await parseJsonBody(init);
    const rawVars = Array.isArray(body.variants) ? (body.variants as ProductVariant[]) : [];
    const variants: ProductVariant[] = rawVars.map((v, idx) => ({
      ...v,
      id: v.id || `v-${Date.now()}-${idx}`,
      sortOrder: idx,
    }));
    itemsState = itemsState.map((it) => (it.id === id ? { ...it, variants } : it));
    return jsonResponse({ ok: true, variants });
  }

  // Modifiers
  if (path === '/api/admin/modifiers' && method === 'GET') {
    return jsonResponse({ groups: modifierGroupsState });
  }
  if (path === '/api/admin/modifiers/groups' && method === 'POST') {
    const body = await parseJsonBody(init);
    const name = String(body.name ?? 'Options');
    const code = name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const id = `mg-${Date.now().toString(36)}`;
    modifierGroupsState.push({
      id,
      code,
      name,
      selectionType: body.selectionType === 'multiple' ? 'multiple' : 'single',
      minSelect: Number(body.minSelect ?? 0),
      maxSelect: Number(body.maxSelect ?? 1),
      options: [],
    });
    return jsonResponse({ id, code }, 201);
  }

  const modGroupAssignMatch = path.match(/^\/api\/admin\/modifiers\/groups\/([^/]+)\/assign-category$/);
  if (modGroupAssignMatch && method === 'POST') {
    const groupId = decodeURIComponent(modGroupAssignMatch[1]);
    const body = await parseJsonBody(init);
    const categoryId = String(body.categoryId ?? '');
    let assignedCount = 0;
    itemsState = itemsState.map((it) => {
      if (it.categoryId !== categoryId) return it;
      assignedCount += 1;
      if (it.modifierGroupIds.includes(groupId)) return it;
      return { ...it, modifierGroupIds: [...it.modifierGroupIds, groupId] };
    });
    return jsonResponse({ ok: true, assignedCount });
  }

  const modGroupOptionsMatch = path.match(/^\/api\/admin\/modifiers\/groups\/([^/]+)\/options$/);
  if (modGroupOptionsMatch && method === 'POST') {
    const groupId = decodeURIComponent(modGroupOptionsMatch[1]);
    const body = await parseJsonBody(init);
    const optId = `mo-${Date.now().toString(36)}`;
    modifierGroupsState = modifierGroupsState.map((g) =>
      g.id === groupId
        ? {
            ...g,
            options: [
              ...g.options,
              {
                id: optId,
                label: String(body.label ?? 'Option'),
                shortLabel: String(body.shortLabel ?? body.label ?? 'Option'),
                priceDeltaSen: Number(body.priceDeltaSen ?? 0),
                isDefault: Boolean(body.isDefault),
              },
            ],
          }
        : g
    );
    return jsonResponse({ id: optId }, 201);
  }

  const modGroupMatch = path.match(/^\/api\/admin\/modifiers\/groups\/([^/]+)$/);
  if (modGroupMatch && method === 'PATCH') {
    const id = decodeURIComponent(modGroupMatch[1]);
    const body = await parseJsonBody(init);
    modifierGroupsState = modifierGroupsState.map((g) => (g.id === id ? { ...g, ...body } : g));
    return jsonResponse({ ok: true });
  }
  if (modGroupMatch && method === 'DELETE') {
    const id = decodeURIComponent(modGroupMatch[1]);
    modifierGroupsState = modifierGroupsState.filter((g) => g.id !== id);
    return jsonResponse({ ok: true });
  }

  const modOptMatch = path.match(/^\/api\/admin\/modifiers\/options\/([^/]+)$/);
  if (modOptMatch && method === 'PATCH') {
    const optId = decodeURIComponent(modOptMatch[1]);
    const body = await parseJsonBody(init);
    modifierGroupsState = modifierGroupsState.map((g) => ({
      ...g,
      options: g.options.map((o) => (o.id === optId ? { ...o, ...body } : o)),
    }));
    return jsonResponse({ ok: true });
  }
  if (modOptMatch && method === 'DELETE') {
    const optId = decodeURIComponent(modOptMatch[1]);
    modifierGroupsState = modifierGroupsState.map((g) => ({
      ...g,
      options: g.options.filter((o) => o.id !== optId),
    }));
    return jsonResponse({ ok: true });
  }

  const itemGalDeleteMatch = path.match(/^\/api\/admin\/menu\/items\/([^/]+)\/images\/([^/]+)$/);
  if (itemGalDeleteMatch && method === 'DELETE') {
    const itemId = decodeURIComponent(itemGalDeleteMatch[1]);
    const imageId = decodeURIComponent(itemGalDeleteMatch[2]);
    itemsState = itemsState.map((it) =>
      it.id === itemId
        ? { ...it, images: (it.images ?? []).filter((img) => img.id !== imageId) }
        : it
    );
    return jsonResponse({ ok: true });
  }

  // Delivery geocode / quote fallback
  if (path === '/api/delivery/geocode' && method === 'GET') {
    const q = (url.searchParams.get('q') ?? '').trim();
    if (!q) return jsonResponse({ results: [] });
    return jsonResponse({
      results: [
        { address: `${q}, Kuala Lumpur, Malaysia`, lat: '3.1390', lng: '101.6869' },
      ],
    });
  }
  if (path === '/api/delivery/quote' && method === 'POST') {
    return jsonResponse({
      quote: {
        quotationId: `q-${Date.now()}`,
        pickupStopId: 'stop-pickup-1',
        dropoffStopId: 'stop-dropoff-1',
        deliveryFeeSen: settingsState.selfDeliveryFeeSen || 800,
        currency: settingsState.currency,
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      },
    });
  }

  // Platform endpoints
  if (path === '/api/platform/auth/status' && method === 'GET') {
    return jsonResponse({ needsSetup: false, admin: platformAdminState });
  }
  if (path === '/api/platform/auth/login' && method === 'POST') {
    const body = await parseJsonBody(init);
    platformAdminState = {
      id: 'plat-admin-1',
      email: typeof body.email === 'string' && body.email ? body.email : 'admin@blee.my',
      name: 'Platform Admin',
    };
    return jsonResponse({ admin: platformAdminState });
  }
  if (path === '/api/platform/auth/setup' && method === 'POST') {
    const body = await parseJsonBody(init);
    platformAdminState = {
      id: 'plat-admin-1',
      email: typeof body.email === 'string' && body.email ? body.email : 'admin@blee.my',
      name: typeof body.name === 'string' && body.name ? body.name : 'Platform Admin',
    };
    return jsonResponse({ admin: platformAdminState });
  }
  if (path === '/api/platform/auth/logout' && method === 'POST') {
    platformAdminState = null;
    return jsonResponse({ ok: true });
  }
  if (path === '/api/platform/stores' && method === 'GET') {
    return jsonResponse({ stores: platformStoresState });
  }
  if (path === '/api/platform/stores' && method === 'POST') {
    const body = await parseJsonBody(init);
    const created: PlatformStoreMock = {
      id: `store-${Date.now().toString(36)}`,
      slug: String(body.slug ?? `store-${Date.now().toString(36)}`),
      name: String(body.name ?? 'New Store'),
      themeId: String(body.themeId ?? 'obsidian'),
      currency: String(body.currency ?? 'RM'),
      isOpen: true,
      productCount: 0,
      orderCount: 0,
      hasOwner: false,
      createdAt: new Date().toISOString(),
    };
    platformStoresState = [created, ...platformStoresState];
    return jsonResponse({ store: created }, 201);
  }
  const platformStoreMatch = path.match(/^\/api\/platform\/stores\/([^/]+)$/);
  if (platformStoreMatch && method === 'PATCH') {
    const id = decodeURIComponent(platformStoreMatch[1]);
    const body = await parseJsonBody(init);
    platformStoresState = platformStoresState.map((s) => (s.id === id ? { ...s, ...body } : s));
    return jsonResponse({ ok: true });
  }
  if (platformStoreMatch && method === 'DELETE') {
    const id = decodeURIComponent(platformStoreMatch[1]);
    platformStoresState = platformStoresState.filter((s) => s.id !== id);
    return jsonResponse({ ok: true });
  }

  // Settings
  if (path === '/api/admin/settings' && method === 'GET') {
    return jsonResponse({ settings: settingsState });
  }
  if (path === '/api/admin/settings' && method === 'PATCH') {
    const body = (await parseJsonBody(init)) as Partial<AdminSettings>;
    if (body.storefrontConfig) {
      const merged = mergeStorefrontConfig(body.storefrontConfig);
      body.storefrontConfig = merged;
      savePersistedStorefrontConfig(merged);
    }
    settingsState = { ...settingsState, ...body };
    return jsonResponse({ ok: true });
  }

  // Staff
  if (path === '/api/admin/staff' && method === 'GET') {
    return jsonResponse({ staff: staffState });
  }
  if (path === '/api/admin/staff' && method === 'POST') {
    const body = await parseJsonBody(init);
    const id = `mem-${Date.now().toString(36)}`;
    const userId = `usr-${Date.now().toString(36)}`;
    staffState.push({
      membershipId: id,
      userId,
      name: String(body.name ?? 'Staff'),
      email: String(body.email ?? 'staff@blee.my'),
      role: body.role === 'manager' ? 'manager' : 'staff',
      isActive: true,
      createdAt: new Date().toISOString(),
    });
    return jsonResponse({ id, userId }, 201);
  }
  const staffMatch = path.match(/^\/api\/admin\/staff\/([^/]+)$/);
  if (staffMatch && method === 'PATCH') {
    const id = decodeURIComponent(staffMatch[1]);
    const body = await parseJsonBody(init);
    staffState = staffState.map((s) => (s.membershipId === id ? { ...s, ...body } : s));
    return jsonResponse({ ok: true });
  }

  // Demo helpers
  if (path === '/api/admin/demo/status' && method === 'GET') {
    return jsonResponse({ demoOrders: ordersState.length, demoProducts: itemsState.length });
  }
  if (path === '/api/admin/demo/seed' && method === 'POST') {
    return jsonResponse({ ok: true, seededOrders: ordersState.length, seededProducts: itemsState.length });
  }
  if (path === '/api/admin/demo' && method === 'DELETE') {
    return jsonResponse({ ok: true, clearedOrders: 0, clearedProducts: 0 });
  }

  // File upload endpoints (generate local blob URL for live preview)
  if (method === 'POST' && init?.body instanceof FormData) {
    const file = init.body.get('file');
    const objectUrl = file instanceof Blob ? URL.createObjectURL(file) : '';
    const catBannerMatch = path.match(/^\/api\/admin\/categories\/([^/]+)\/banner$/);
    if (catBannerMatch) {
      const id = decodeURIComponent(catBannerMatch[1]);
      categoriesState = categoriesState.map((c) =>
        c.id === id ? { ...c, bannerImageUrl: objectUrl } : c
      );
      return jsonResponse({ ok: true, bannerImageUrl: objectUrl });
    }
    const itemImgMatch = path.match(/^\/api\/admin\/menu\/items\/([^/]+)\/image$/);
    if (itemImgMatch) {
      const id = decodeURIComponent(itemImgMatch[1]);
      itemsState = itemsState.map((it) => (it.id === id ? { ...it, imageUrl: objectUrl } : it));
      return jsonResponse({ ok: true, imageUrl: objectUrl });
    }
    const itemGalMatch = path.match(/^\/api\/admin\/menu\/items\/([^/]+)\/images$/);
    if (itemGalMatch) {
      const id = decodeURIComponent(itemGalMatch[1]);
      const imgEntry = { id: `img-${Date.now()}`, imageUrl: objectUrl, sortOrder: 0 };
      itemsState = itemsState.map((it) =>
        it.id === id
          ? {
              ...it,
              images: [...(it.images ?? []), { ...imgEntry, sortOrder: (it.images ?? []).length }],
            }
          : it
      );
      return jsonResponse(imgEntry);
    }
    if (path === '/api/admin/settings/duitnow-qr') {
      settingsState = { ...settingsState, duitnowQrUrl: objectUrl };
      return jsonResponse({ ok: true, duitnowQrUrl: objectUrl });
    }
    if (path === '/api/admin/settings/hero-image') {
      settingsState = { ...settingsState, heroImageUrl: objectUrl };
      return jsonResponse({ ok: true, heroImageUrl: objectUrl });
    }
  }

  return jsonResponse({ ok: true });
}

let useMockFallback: boolean | null = null;

function isPreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host.endsWith('.run.app') && (host.startsWith('ais-dev-') || host.startsWith('ais-pre-'));
}

export async function previewFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;

  const isLocalApi =
    rawUrl.startsWith('/api/') ||
    (typeof window !== 'undefined' && rawUrl.startsWith(`${window.location.origin}/api/`));

  if (!isLocalApi) {
    return globalThis.fetch(input, init);
  }

  if (useMockFallback === true || isPreviewHost()) {
    useMockFallback = true;
    return handleMockApi(rawUrl, init);
  }

  try {
    const res = await globalThis.fetch(input, init);
    const contentType = res.headers.get('content-type') || '';
    const isBackendMissing =
      res.status === 502 ||
      res.status === 503 ||
      res.status === 504 ||
      (res.ok && contentType.includes('text/html'));

    if (isBackendMissing) {
      useMockFallback = true;
      return handleMockApi(rawUrl, init);
    }
    return res;
  } catch {
    useMockFallback = true;
    return handleMockApi(rawUrl, init);
  }
}
