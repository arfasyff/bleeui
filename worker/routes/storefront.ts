import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  categories,
  menuItemModifiers,
  menuItems,
  modifierGroups,
  modifierOptions,
  orderItems,
  orders,
  productImages,
  productVariants,
  promoSlides,
  vouchers,
} from '../db/schema';
import { getLalamoveQuote } from '../lib/lalamove';
import { uploadMediaFile } from '../lib/media';
import { serializePublicStore } from '../lib/tenant';
import {
  calculatePostageSen,
  getStoreLocalDate,
  getTimezoneOffsetMinutes,
  newId,
  nowIso,
} from '../lib/utils';
import type { AppContextEnv } from '../types';

const validateVoucherSchema = z.object({
  code: z.string().trim().min(1),
  subtotalSen: z.number().int().min(0),
});

const deliveryQuoteSchema = z.object({
  address: z.string().trim().min(3),
  lat: z.string().trim().min(1),
  lng: z.string().trim().min(1),
});

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        variantId: z.string().optional(),
        qty: z.number().int().min(1).max(99),
        modifierOptionIds: z.array(z.string()).optional(),
        optionSummary: z.string().max(500).optional(),
        notes: z.string().max(500).optional(),
      })
    )
    .min(1, 'Order must contain at least one item'),
  paymentMethod: z.enum(['counter', 'duitnow_qr']).default('counter'),
  fulfillmentType: z.enum(['pickup', 'delivery', 'postage']).default('pickup'),
  postageZone: z.enum(['west', 'east']).optional(),
  deliveryAddress: z.string().max(500).optional(),
  deliveryNotes: z.string().max(500).optional(),
  deliveryLat: z.string().max(40).optional(),
  deliveryLng: z.string().max(40).optional(),
  deliveryFeeSen: z.number().int().min(0).optional(),
  lalamoveQuotationId: z.string().max(120).optional(),
  lalamovePickupStopId: z.string().max(120).optional(),
  lalamoveDropoffStopId: z.string().max(120).optional(),
  voucherCode: z.string().max(64).nullable().optional(),
  customerName: z.string().max(120).optional(),
  customerPhone: z.string().max(40).optional(),
  tableOrPickup: z.string().max(120).optional(),
});

export const storefrontRoutes = new Hono<AppContextEnv>();

// GET /api/storefront
storefrontRoutes.get('/storefront', async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const [catRows, itemRows, imgRows, varRows, modGroupRows, modOptRows, itemModRows, slideRows] =
    await Promise.all([
      db
        .select()
        .from(categories)
        .where(and(eq(categories.storeId, store.id), eq(categories.isActive, true)))
        .orderBy(asc(categories.sortOrder), asc(categories.createdAt)),
      db
        .select()
        .from(menuItems)
        .where(and(eq(menuItems.storeId, store.id), eq(menuItems.isAvailable, true)))
        .orderBy(asc(menuItems.sortOrder), asc(menuItems.createdAt)),
      db
        .select()
        .from(productImages)
        .where(eq(productImages.storeId, store.id))
        .orderBy(asc(productImages.sortOrder)),
      db
        .select()
        .from(productVariants)
        .where(eq(productVariants.storeId, store.id))
        .orderBy(asc(productVariants.sortOrder)),
      db
        .select()
        .from(modifierGroups)
        .where(eq(modifierGroups.storeId, store.id))
        .orderBy(asc(modifierGroups.sortOrder)),
      db
        .select()
        .from(modifierOptions)
        .where(eq(modifierOptions.storeId, store.id))
        .orderBy(asc(modifierOptions.sortOrder)),
      db
        .select()
        .from(menuItemModifiers)
        .where(eq(menuItemModifiers.storeId, store.id)),
      db
        .select()
        .from(promoSlides)
        .where(and(eq(promoSlides.storeId, store.id), eq(promoSlides.isActive, true)))
        .orderBy(asc(promoSlides.sortOrder)),
    ]);

  const imagesByItem = new Map<string, Array<{ id: string; imageUrl: string; sortOrder: number }>>();
  for (const img of imgRows) {
    const arr = imagesByItem.get(img.menuItemId) ?? [];
    arr.push({ id: img.id, imageUrl: img.imageUrl, sortOrder: img.sortOrder });
    imagesByItem.set(img.menuItemId, arr);
  }

  const variantsByItem = new Map<string, typeof varRows>();
  for (const v of varRows) {
    const arr = variantsByItem.get(v.menuItemId) ?? [];
    arr.push(v);
    variantsByItem.set(v.menuItemId, arr);
  }

  const modIdsByItem = new Map<string, string[]>();
  for (const link of itemModRows) {
    const arr = modIdsByItem.get(link.menuItemId) ?? [];
    arr.push(link.groupId);
    modIdsByItem.set(link.menuItemId, arr);
  }

  const optsByGroup = new Map<string, typeof modOptRows>();
  for (const opt of modOptRows) {
    const arr = optsByGroup.get(opt.groupId) ?? [];
    arr.push(opt);
    optsByGroup.set(opt.groupId, arr);
  }

  const modifiers = modGroupRows.map((g) => ({
    id: g.id,
    code: g.code,
    name: g.name,
    selectionType: g.selectionType as 'single' | 'multiple',
    minSelect: g.minSelect,
    maxSelect: g.maxSelect,
    options: (optsByGroup.get(g.id) ?? []).map((o) => ({
      id: o.id,
      label: o.label,
      shortLabel: o.shortLabel,
      priceDeltaSen: o.priceDeltaSen,
      isDefault: o.isDefault,
    })),
  }));

  const itemsByCategory = new Map<string, typeof itemRows>();
  for (const it of itemRows) {
    const arr = itemsByCategory.get(it.categoryId) ?? [];
    arr.push(it);
    itemsByCategory.set(it.categoryId, arr);
  }

  const formattedCategories = catRows
    .map((cat) => {
      const catItems = (itemsByCategory.get(cat.id) ?? []).map((it) => ({
        id: it.id,
        tag: it.tag,
        title: it.title,
        price: it.priceSen / 100,
        priceSen: it.priceSen,
        displayPrice: `${store.currency} ${(it.priceSen / 100).toFixed(2)}`,
        illustration: it.illustrationKey,
        imageUrl: it.imageUrl,
        images: imagesByItem.get(it.id) ?? [],
        description: it.description,
        longDescription: it.longDescription,
        itemType: it.itemType,
        stockQty: it.stockQty,
        weightGrams: it.weightGrams,
        modifierGroupIds: modIdsByItem.get(it.id) ?? [],
        variants: (variantsByItem.get(it.id) ?? []).map((v) => ({
          id: v.id,
          label: v.label,
          sku: v.sku,
          priceSen: v.priceSen,
          isAvailable: v.isAvailable,
          stockQty: v.stockQty,
          weightGrams: v.weightGrams,
          sortOrder: v.sortOrder,
        })),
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
    .filter((cat) => cat.items.length > 0);

  return c.json({
    store: serializePublicStore(store),
    categories: formattedCategories,
    modifiers,
    promoSlides: slideRows.map((s) => ({
      id: s.id,
      categoryId: s.categoryId,
      kicker: s.kicker,
      title: s.title,
      subtitle: s.subtitle,
      imageUrl: s.imageUrl,
      imageKey: s.imageKey,
    })),
  });
});

// GET /api/products/:id
storefrontRoutes.get('/products/:id', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  const [item] = await db
    .select()
    .from(menuItems)
    .where(and(eq(menuItems.id, id), eq(menuItems.storeId, store.id)))
    .limit(1);

  if (!item) {
    return c.json({ error: 'Product not found' }, 404);
  }

  const images = await db
    .select({
      id: productImages.id,
      imageUrl: productImages.imageUrl,
      sortOrder: productImages.sortOrder,
    })
    .from(productImages)
    .where(and(eq(productImages.menuItemId, item.id), eq(productImages.storeId, store.id)))
    .orderBy(asc(productImages.sortOrder));

  return c.json({
    id: item.id,
    description: item.description,
    longDescription: item.longDescription,
    imageUrl: item.imageUrl,
    images,
  });
});

// POST /api/vouchers/validate
storefrontRoutes.post('/vouchers/validate', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const body = await c.req.json().catch(() => null);
  const parsed = validateVoucherSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ valid: false, error: 'Invalid promo code request' }, 400);
  }

  const code = parsed.data.code.toUpperCase();
  const [voucher] = await db
    .select()
    .from(vouchers)
    .where(
      and(
        eq(vouchers.storeId, store.id),
        eq(vouchers.code, code),
        eq(vouchers.isActive, true)
      )
    )
    .limit(1);

  if (!voucher) {
    return c.json({ valid: false, error: 'Promo code not found' }, 400);
  }

  if (voucher.expiresAt && voucher.expiresAt < nowIso()) {
    return c.json({ valid: false, error: 'Promo code has expired' }, 400);
  }

  if (parsed.data.subtotalSen < voucher.minSpendSen) {
    return c.json(
      {
        valid: false,
        error: `Minimum spend of ${store.currency} ${(voucher.minSpendSen / 100).toFixed(2)} required`,
      },
      400
    );
  }

  return c.json({
    valid: true,
    voucher: {
      code: voucher.code,
      title: voucher.title,
      subtitle: voucher.subtitle,
      discountSen: voucher.discountSen,
      minSpendSen: voucher.minSpendSen,
    },
  });
});

// GET /api/delivery/geocode
storefrontRoutes.get('/delivery/geocode', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  if (q.length < 3) {
    return c.json({ results: [] });
  }

  const store = c.get('store');
  const country = (store.lalamoveMarket || 'MY').toLowerCase();
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=${encodeURIComponent(country)}&q=${encodeURIComponent(q)}`;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'BleemyStorefront/1.0 (+https://blee.my)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      return c.json({ results: [] });
    }
    const raw = (await res.json()) as Array<{ display_name: string; lat: string; lon: string }>;
    return c.json({
      results: raw.map((r) => ({
        address: r.display_name,
        lat: r.lat,
        lng: r.lon,
      })),
    });
  } catch {
    return c.json({ results: [] });
  }
});

// POST /api/delivery/quote
storefrontRoutes.post('/delivery/quote', async (c) => {
  const store = c.get('store');
  const body = await c.req.json().catch(() => null);
  const parsed = deliveryQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Valid delivery address and coordinates are required' }, 400);
  }

  if (!store.deliveryEnabled || store.deliveryMode !== 'lalamove' || !store.lalamoveEnabled) {
    return c.json({ error: 'Lalamove delivery quoting is not enabled for this store' }, 400);
  }

  try {
    const quote = await getLalamoveQuote(store, parsed.data);
    return c.json({ quote });
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to get delivery quote' },
      400
    );
  }
});

// POST /api/orders
storefrontRoutes.post('/orders', async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  if (!store.isOpen) {
    return c.json({ error: 'This store is currently closed for new orders' }, 400);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid order payload' }, 400);
  }

  const payload = parsed.data;
  const itemIds = [...new Set(payload.items.map((i) => i.menuItemId))];
  const variantIds = [...new Set(payload.items.map((i) => i.variantId).filter((v): v is string => Boolean(v)))];
  const modOptionIds = [
    ...new Set(payload.items.flatMap((i) => i.modifierOptionIds ?? [])),
  ];

  const [dbItems, dbVariants, dbModOptions] = await Promise.all([
    db
      .select()
      .from(menuItems)
      .where(and(eq(menuItems.storeId, store.id), inArray(menuItems.id, itemIds))),
    variantIds.length > 0
      ? db
          .select()
          .from(productVariants)
          .where(and(eq(productVariants.storeId, store.id), inArray(productVariants.id, variantIds)))
      : Promise.resolve([]),
    modOptionIds.length > 0
      ? db
          .select()
          .from(modifierOptions)
          .where(and(eq(modifierOptions.storeId, store.id), inArray(modifierOptions.id, modOptionIds)))
      : Promise.resolve([]),
  ]);

  const itemMap = new Map(dbItems.map((i) => [i.id, i]));
  const variantMap = new Map(dbVariants.map((v) => [v.id, v]));
  const modOptMap = new Map(dbModOptions.map((o) => [o.id, o]));

  let subtotalSen = 0;
  let totalWeightGrams = 0;
  const resolvedItems: Array<{
    id: string;
    menuItemId: string;
    variantId: string | null;
    titleSnapshot: string;
    unitPriceSen: number;
    unitCostSen: number | null;
    qty: number;
    optionSummary: string | null;
    notes: string | null;
  }> = [];

  for (const reqItem of payload.items) {
    const item = itemMap.get(reqItem.menuItemId);
    if (!item || !item.isAvailable) {
      return c.json({ error: 'One or more items in your cart are no longer available' }, 400);
    }

    let basePriceSen = item.priceSen;
    let unitWeightGrams = item.weightGrams;
    let variantLabel: string | null = null;
    let variantId: string | null = null;

    if (reqItem.variantId) {
      const variant = variantMap.get(reqItem.variantId);
      if (!variant || variant.menuItemId !== item.id || !variant.isAvailable) {
        return c.json({ error: `Selected option for "${item.title}" is no longer available` }, 400);
      }
      basePriceSen = variant.priceSen;
      unitWeightGrams = variant.weightGrams ?? item.weightGrams;
      variantLabel = variant.label;
      variantId = variant.id;
    }

    let modDeltaSen = 0;
    const modLabels: string[] = [];
    for (const optId of reqItem.modifierOptionIds ?? []) {
      const opt = modOptMap.get(optId);
      if (opt) {
        modDeltaSen += opt.priceDeltaSen;
        modLabels.push(opt.shortLabel || opt.label);
      }
    }

    const unitPriceSen = Math.max(0, basePriceSen + modDeltaSen);
    subtotalSen += unitPriceSen * reqItem.qty;
    totalWeightGrams += unitWeightGrams * reqItem.qty;

    const computedSummary =
      reqItem.optionSummary?.trim() ||
      [variantLabel, ...modLabels].filter(Boolean).join(' · ') ||
      null;

    resolvedItems.push({
      id: newId('oi'),
      menuItemId: item.id,
      variantId,
      titleSnapshot: item.title,
      unitPriceSen,
      unitCostSen: item.costSen,
      qty: reqItem.qty,
      optionSummary: computedSummary,
      notes: reqItem.notes?.trim() || null,
    });
  }

  // Validate voucher server-side
  let discountSen = 0;
  let appliedVoucherCode: string | null = null;
  if (payload.voucherCode) {
    const code = payload.voucherCode.trim().toUpperCase();
    const [voucher] = await db
      .select()
      .from(vouchers)
      .where(
        and(
          eq(vouchers.storeId, store.id),
          eq(vouchers.code, code),
          eq(vouchers.isActive, true)
        )
      )
      .limit(1);

    if (voucher && (!voucher.expiresAt || voucher.expiresAt >= nowIso()) && subtotalSen >= voucher.minSpendSen) {
      discountSen = Math.min(subtotalSen, voucher.discountSen);
      appliedVoucherCode = voucher.code;
    }
  }

  // Authoritative delivery / postage fee calculation
  let deliveryFeeSen = 0;
  const fulfillmentType = payload.fulfillmentType;
  let postageZone: 'west' | 'east' | null = null;

  if (fulfillmentType === 'postage') {
    postageZone = payload.postageZone === 'east' ? 'east' : 'west';
    const baseSen = postageZone === 'east' ? store.postageEastSen : store.postageWestSen;
    const perKgSen = postageZone === 'east' ? store.postageEastPerKgSen : store.postageWestPerKgSen;
    const calc = calculatePostageSen({
      totalWeightGrams,
      subtotalSen,
      baseSen,
      perKgSen,
      freePostageMinSen: store.freePostageMinSen,
    });
    deliveryFeeSen = calc.totalFeeSen;
  } else if (fulfillmentType === 'delivery') {
    if (store.deliveryMode === 'self') {
      deliveryFeeSen = store.selfDeliveryFeeSen;
    } else if (store.deliveryMode === 'lalamove') {
      deliveryFeeSen = payload.deliveryFeeSen ?? 0;
    } else {
      deliveryFeeSen = 0;
    }
  }

  const totalSen = Math.max(0, subtotalSen - discountSen + deliveryFeeSen);
  const tzOffset = getTimezoneOffsetMinutes(c.env.TIMEZONE_OFFSET_MINUTES);
  const orderDate = getStoreLocalDate(tzOffset);
  const now = nowIso();

  // Generate sequential daily queue number for this store
  const [countRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(orders)
    .where(and(eq(orders.storeId, store.id), eq(orders.orderDate, orderDate)));

  const nextSeq = Number(countRow?.count ?? 0) + 101;
  const queueNumber = `A${nextSeq}`;
  const orderId = newId('ord');

  await db.insert(orders).values({
    id: orderId,
    storeId: store.id,
    queueNumber,
    orderDate,
    status: 'pending',
    paymentMethod: payload.paymentMethod,
    paymentStatus: 'unpaid',
    paymentProofUrl: null,
    customerName: payload.customerName?.trim() || null,
    customerPhone: payload.customerPhone?.trim() || null,
    tableOrPickup: payload.tableOrPickup?.trim() || null,
    fulfillmentType,
    channel: 'online',
    postageZone,
    totalWeightGrams,
    courierName: null,
    trackingNumber: null,
    deliveryAddress: payload.deliveryAddress?.trim() || null,
    deliveryNotes: payload.deliveryNotes?.trim() || null,
    deliveryLat: payload.deliveryLat || null,
    deliveryLng: payload.deliveryLng || null,
    deliveryFeeSen,
    lalamoveQuotationId: payload.lalamoveQuotationId || null,
    lalamovePickupStopId: payload.lalamovePickupStopId || null,
    lalamoveDropoffStopId: payload.lalamoveDropoffStopId || null,
    lalamoveOrderId: null,
    lalamoveStatus: null,
    lalamoveShareLink: null,
    voucherCode: appliedVoucherCode,
    subtotalSen,
    discountSen,
    totalSen,
    notes: null,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(orderItems).values(
    resolvedItems.map((it) => ({
      ...it,
      storeId: store.id,
      orderId,
    }))
  );

  // Decrement stock if tracked
  for (const it of resolvedItems) {
    if (it.variantId) {
      const v = variantMap.get(it.variantId);
      if (v && v.stockQty !== null) {
        await db
          .update(productVariants)
          .set({ stockQty: Math.max(0, v.stockQty - it.qty) })
          .where(eq(productVariants.id, v.id));
      }
    } else {
      const m = itemMap.get(it.menuItemId);
      if (m && m.stockQty !== null) {
        await db
          .update(menuItems)
          .set({ stockQty: Math.max(0, m.stockQty - it.qty) })
          .where(eq(menuItems.id, m.id));
      }
    }
  }

  return c.json(
    {
      order: {
        id: orderId,
        queueNumber,
        status: 'pending',
        fulfillmentType,
        postageZone,
        totalWeightGrams,
        paymentMethod: payload.paymentMethod,
        paymentStatus: 'unpaid',
        subtotalSen,
        discountSen,
        deliveryFeeSen,
        totalSen,
        currency: store.currency,
        duitnowQrUrl: store.duitnowQrUrl,
        duitnowLabel: store.duitnowLabel,
        createdAt: now,
      },
    },
    201
  );
});

// GET /api/orders/track?ref=...
storefrontRoutes.get('/orders/track', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const rawRef = (c.req.query('ref') ?? '').trim();

  if (!rawRef) {
    return c.json({ error: 'Order reference is required' }, 400);
  }

  const normalizedQueue = rawRef.replace(/^#/, '').toUpperCase();

  let [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.storeId, store.id), eq(orders.id, rawRef)))
    .limit(1);

  if (!order) {
    [order] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.storeId, store.id), eq(orders.queueNumber, normalizedQueue)))
      .orderBy(desc(orders.createdAt))
      .limit(1);
  }

  if (!order) {
    return c.json({ error: `No order found for “${rawRef}”.` }, 404);
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return c.json({
    order: {
      id: order.id,
      queueNumber: order.queueNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      fulfillmentType: order.fulfillmentType,
      postageZone: order.postageZone,
      courierName: order.courierName,
      trackingNumber: order.trackingNumber,
      deliveryAddress: order.deliveryAddress,
      lalamoveStatus: order.lalamoveStatus,
      lalamoveShareLink: order.lalamoveShareLink,
      subtotalSen: order.subtotalSen,
      discountSen: order.discountSen,
      deliveryFeeSen: order.deliveryFeeSen,
      totalSen: order.totalSen,
      paidSen: order.paymentStatus === 'paid' ? order.totalSen : (order.paidSen ?? 0),
      currency: store.currency,
      duitnowQrUrl: store.duitnowQrUrl,
      duitnowLabel: store.duitnowLabel,
      createdAt: order.createdAt,
      items: items.map((it) => ({
        id: it.id,
        titleSnapshot: it.titleSnapshot,
        optionSummary: it.optionSummary,
        qty: it.qty,
        lineTotalSen: it.unitPriceSen * it.qty,
      })),
    },
  });
});

// POST /api/orders/:id/payment-proof
storefrontRoutes.post('/orders/:id/payment-proof', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const orderId = c.req.param('id');

  const [order] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.storeId, store.id)))
    .limit(1);

  if (!order) {
    return c.json({ error: 'Order not found' }, 404);
  }

  const uploaded = await uploadMediaFile(c, 'payment-proofs', { allowPdf: true });
  if ('error' in uploaded) {
    return c.json({ error: uploaded.error }, uploaded.status);
  }

  await db
    .update(orders)
    .set({
      paymentProofUrl: uploaded.url,
      paymentStatus: 'pending_verification',
      updatedAt: nowIso(),
    })
    .where(eq(orders.id, orderId));

  return c.json({
    paymentStatus: 'pending_verification',
    paymentProofUrl: uploaded.url,
  });
});
