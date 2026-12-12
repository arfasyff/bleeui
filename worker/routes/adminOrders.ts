import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  menuItems,
  modifierOptions,
  orderItems,
  orders,
  productVariants,
} from '../db/schema';
import { requireAdmin } from '../lib/auth';
import { bookLalamoveOrder, syncLalamoveOrder } from '../lib/lalamove';
import {
  getStoreLocalDate,
  getTimezoneOffsetMinutes,
  newId,
  nowIso,
} from '../lib/utils';
import type { AppContextEnv } from '../types';

const createPosOrderSchema = z.object({
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        variantId: z.string().optional(),
        customTitle: z.string().max(150).optional(),
        customPriceSen: z.number().int().min(0).optional(),
        qty: z.number().int().min(1).max(99),
        modifierOptionIds: z.array(z.string()).optional(),
        optionSummary: z.string().max(500).optional(),
        notes: z.string().max(500).optional(),
      })
    )
    .min(1, 'POS order requires at least one item'),
  paymentMethod: z.enum(['counter', 'duitnow_qr']).default('counter'),
  paymentStatus: z.enum(['paid', 'unpaid', 'partial']).default('paid'),
  paidSen: z.number().int().min(0).optional(),
  status: z.enum(['pending', 'preparing', 'ready', 'completed']).default('completed'),
  channel: z.enum(['pos', 'online']).default('pos'),
  fulfillmentType: z.enum(['pickup', 'delivery', 'postage']).default('pickup'),
  postageZone: z.enum(['west', 'east']).nullable().optional(),
  deliveryAddress: z.string().max(500).optional(),
  deliveryNotes: z.string().max(500).optional(),
  deliveryFeeSen: z.number().int().min(0).default(0),
  discountSen: z.number().int().min(0).default(0),
  customerName: z.string().max(120).optional(),
  customerPhone: z.string().max(40).optional(),
  tableOrPickup: z.string().max(120).optional(),
  notes: z.string().max(500).optional(),
});

const statusSchema = z.object({
  status: z.enum(['pending', 'preparing', 'ready', 'completed', 'cancelled']),
});

const paymentSchema = z.object({
  paymentStatus: z.enum(['unpaid', 'pending_verification', 'partial', 'paid']),
  paidSen: z.number().int().min(0).optional(),
});

const shippingSchema = z.object({
  courierName: z.string().max(100).nullable().optional(),
  trackingNumber: z.string().max(120).nullable().optional(),
});

export const adminOrderRoutes = new Hono<AppContextEnv>();

adminOrderRoutes.use('*', requireAdmin());

// GET /api/admin/orders
adminOrderRoutes.get('/orders', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const statusFilter = c.req.query('status');

  const conditions = [eq(orders.storeId, store.id)];
  if (
    statusFilter &&
    ['pending', 'preparing', 'ready', 'completed', 'cancelled'].includes(statusFilter)
  ) {
    conditions.push(eq(orders.status, statusFilter));
  }

  const orderRows = await db
    .select()
    .from(orders)
    .where(and(...conditions))
    .orderBy(desc(orders.createdAt))
    .limit(200);

  if (orderRows.length === 0) {
    return c.json({ orders: [] });
  }

  const orderIds = orderRows.map((o) => o.id);
  const itemRows = await db
    .select()
    .from(orderItems)
    .where(and(eq(orderItems.storeId, store.id), inArray(orderItems.orderId, orderIds)));

  const itemsByOrder = new Map<string, typeof itemRows>();
  for (const it of itemRows) {
    const arr = itemsByOrder.get(it.orderId) ?? [];
    arr.push(it);
    itemsByOrder.set(it.orderId, arr);
  }

  const formatted = orderRows.map((o) => ({
    id: o.id,
    queueNumber: o.queueNumber,
    orderDate: o.orderDate,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    paymentProofUrl: o.paymentProofUrl,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    tableOrPickup: o.tableOrPickup,
    fulfillmentType: o.fulfillmentType,
    channel: o.channel,
    postageZone: o.postageZone,
    totalWeightGrams: o.totalWeightGrams,
    courierName: o.courierName,
    trackingNumber: o.trackingNumber,
    deliveryAddress: o.deliveryAddress,
    deliveryNotes: o.deliveryNotes,
    deliveryLat: o.deliveryLat,
    deliveryLng: o.deliveryLng,
    deliveryFeeSen: o.deliveryFeeSen,
    lalamoveOrderId: o.lalamoveOrderId,
    lalamoveStatus: o.lalamoveStatus,
    lalamoveShareLink: o.lalamoveShareLink,
    voucherCode: o.voucherCode,
    subtotalSen: o.subtotalSen,
    discountSen: o.discountSen,
    totalSen: o.totalSen,
    paidSen: o.paymentStatus === 'paid' ? o.totalSen : (o.paidSen ?? 0),
    notes: o.notes,
    createdAt: o.createdAt,
    items: (itemsByOrder.get(o.id) ?? []).map((it) => ({
      id: it.id,
      menuItemId: it.menuItemId,
      titleSnapshot: it.titleSnapshot,
      unitPriceSen: it.unitPriceSen,
      qty: it.qty,
      optionSummary: it.optionSummary,
      notes: it.notes,
    })),
  }));

  return c.json({ orders: formatted });
});

// POST /api/admin/pos/orders
adminOrderRoutes.post('/pos/orders', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const body = await c.req.json().catch(() => null);
  const parsed = createPosOrderSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid POS order payload' }, 400);
  }

  const payload = parsed.data;
  const itemIds = [...new Set(payload.items.map((i) => i.menuItemId))];
  const variantIds = [...new Set(payload.items.map((i) => i.variantId).filter((v): v is string => Boolean(v)))];
  const modOptionIds = [...new Set(payload.items.flatMap((i) => i.modifierOptionIds ?? []))];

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

  for (const ri of payload.items) {
    const dbItem = itemMap.get(ri.menuItemId);
    const dbVariant = ri.variantId ? variantMap.get(ri.variantId) : undefined;
    let modDeltaSen = 0;
    const modLabels: string[] = [];
    for (const optId of ri.modifierOptionIds ?? []) {
      const opt = modOptMap.get(optId);
      if (opt) {
        modDeltaSen += opt.priceDeltaSen;
        modLabels.push(opt.shortLabel || opt.label);
      }
    }

    const basePriceSen =
      typeof ri.customPriceSen === 'number'
        ? ri.customPriceSen
        : dbVariant
          ? dbVariant.priceSen
          : (dbItem?.priceSen ?? 0);

    const unitPriceSen = Math.max(0, basePriceSen + modDeltaSen);
    const titleSnapshot = ri.customTitle?.trim() || dbItem?.title || 'Custom Item';
    const unitWeight = dbVariant?.weightGrams ?? dbItem?.weightGrams ?? 0;

    subtotalSen += unitPriceSen * ri.qty;
    totalWeightGrams += unitWeight * ri.qty;

    resolvedItems.push({
      id: newId('oi'),
      menuItemId: ri.menuItemId,
      variantId: dbVariant?.id ?? null,
      titleSnapshot,
      unitPriceSen,
      unitCostSen: dbItem?.costSen ?? null,
      qty: ri.qty,
      optionSummary:
        ri.optionSummary?.trim() ||
        [dbVariant?.label, ...modLabels].filter(Boolean).join(' · ') ||
        null,
      notes: ri.notes?.trim() || null,
    });
  }

  const discountSen = Math.min(subtotalSen, payload.discountSen);
  const deliveryFeeSen =
    payload.fulfillmentType === 'pickup' ? 0 : Math.max(0, payload.deliveryFeeSen);
  const totalSen = Math.max(0, subtotalSen - discountSen + deliveryFeeSen);

  let resolvedPaymentStatus: 'paid' | 'unpaid' | 'partial' = payload.paymentStatus;
  let resolvedPaidSen = 0;
  if (resolvedPaymentStatus === 'paid') {
    resolvedPaidSen = totalSen;
  } else if (resolvedPaymentStatus === 'partial') {
    const rawPaid = Math.min(totalSen, Math.max(0, payload.paidSen ?? 0));
    resolvedPaidSen = rawPaid;
    if (rawPaid <= 0) resolvedPaymentStatus = 'unpaid';
    else if (rawPaid >= totalSen) resolvedPaymentStatus = 'paid';
  }

  const tzOffset = getTimezoneOffsetMinutes(c.env.TIMEZONE_OFFSET_MINUTES);
  const orderDate = getStoreLocalDate(tzOffset);
  const now = nowIso();

  const [countRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(orders)
    .where(and(eq(orders.storeId, store.id), eq(orders.orderDate, orderDate)));

  const queuePrefix = payload.channel === 'online' ? 'M' : 'P';
  const queueNumber = `${queuePrefix}${Number(countRow?.count ?? 0) + 101}`;
  const orderId = newId('ord');

  await db.insert(orders).values({
    id: orderId,
    storeId: store.id,
    queueNumber,
    orderDate,
    status: payload.status,
    paymentMethod: payload.paymentMethod,
    paymentStatus: resolvedPaymentStatus,
    customerName:
      payload.customerName?.trim() ||
      (payload.channel === 'pos' ? 'Walk-in Customer' : 'Customer'),
    customerPhone: payload.customerPhone?.trim() || null,
    tableOrPickup:
      payload.tableOrPickup?.trim() ||
      (payload.fulfillmentType === 'pickup' ? 'POS Counter' : null),
    fulfillmentType: payload.fulfillmentType,
    channel: payload.channel,
    postageZone: payload.fulfillmentType === 'postage' ? payload.postageZone ?? 'west' : null,
    totalWeightGrams,
    deliveryAddress: payload.deliveryAddress?.trim() || null,
    deliveryNotes: payload.deliveryNotes?.trim() || null,
    deliveryFeeSen,
    subtotalSen,
    discountSen,
    totalSen,
    paidSen: resolvedPaidSen,
    notes: payload.notes?.trim() || null,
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
        subtotalSen,
        discountSen,
        totalSen,
        paidSen: resolvedPaidSen,
        status: payload.status,
        paymentMethod: payload.paymentMethod,
        paymentStatus: resolvedPaymentStatus,
      },
    },
    201
  );
});

// PATCH /api/admin/orders/:id/status
adminOrderRoutes.patch('/orders/:id/status', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const parsed = statusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid order status' }, 400);
  }

  await db
    .update(orders)
    .set({ status: parsed.data.status, updatedAt: nowIso() })
    .where(and(eq(orders.id, id), eq(orders.storeId, store.id)));

  return c.json({ ok: true });
});

// PATCH /api/admin/orders/:id/payment
adminOrderRoutes.patch('/orders/:id/payment', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const parsed = paymentSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid payment status' }, 400);
  }

  const [existing] = await db
    .select({ id: orders.id, totalSen: orders.totalSen, paidSen: orders.paidSen })
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.storeId, store.id)))
    .limit(1);

  if (!existing) {
    return c.json({ error: 'Order not found' }, 404);
  }

  let nextStatus = parsed.data.paymentStatus;
  let nextPaidSen = existing.paidSen ?? 0;

  if (nextStatus === 'paid') {
    nextPaidSen = existing.totalSen;
  } else if (nextStatus === 'unpaid') {
    nextPaidSen = 0;
  } else if (nextStatus === 'pending_verification') {
    nextPaidSen =
      parsed.data.paidSen !== undefined
        ? Math.min(existing.totalSen, Math.max(0, parsed.data.paidSen))
        : 0;
  } else if (nextStatus === 'partial') {
    const raw =
      parsed.data.paidSen !== undefined
        ? Math.min(existing.totalSen, Math.max(0, parsed.data.paidSen))
        : existing.paidSen ?? 0;
    nextPaidSen = raw;
    if (raw <= 0) nextStatus = 'unpaid';
    else if (raw >= existing.totalSen) nextStatus = 'paid';
  }

  await db
    .update(orders)
    .set({ paymentStatus: nextStatus, paidSen: nextPaidSen, updatedAt: nowIso() })
    .where(eq(orders.id, existing.id));

  return c.json({ ok: true, paymentStatus: nextStatus, paidSen: nextPaidSen });
});

// PATCH /api/admin/orders/:id/shipping
adminOrderRoutes.patch('/orders/:id/shipping', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const parsed = shippingSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid shipping payload' }, 400);
  }

  const updateFields: Partial<typeof orders.$inferInsert> = { updatedAt: nowIso() };
  if (parsed.data.courierName !== undefined) updateFields.courierName = parsed.data.courierName;
  if (parsed.data.trackingNumber !== undefined) updateFields.trackingNumber = parsed.data.trackingNumber;

  await db
    .update(orders)
    .set(updateFields)
    .where(and(eq(orders.id, id), eq(orders.storeId, store.id)));

  return c.json({ ok: true });
});

// POST /api/admin/orders/:id/lalamove/book
adminOrderRoutes.post('/orders/:id/lalamove/book', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.storeId, store.id)))
    .limit(1);

  if (!order) {
    return c.json({ error: 'Order not found' }, 404);
  }

  try {
    const result = await bookLalamoveOrder(store, order);
    await db
      .update(orders)
      .set({
        lalamoveOrderId: result.lalamoveOrderId,
        lalamoveStatus: result.lalamoveStatus,
        lalamoveShareLink: result.lalamoveShareLink,
        updatedAt: nowIso(),
      })
      .where(eq(orders.id, order.id));

    return c.json({ ok: true, ...result });
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to book Lalamove' },
      400
    );
  }
});

// POST /api/admin/orders/:id/lalamove/sync
adminOrderRoutes.post('/orders/:id/lalamove/sync', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.storeId, store.id)))
    .limit(1);

  if (!order || !order.lalamoveOrderId) {
    return c.json({ error: 'No Lalamove booking found for this order' }, 404);
  }

  try {
    const result = await syncLalamoveOrder(store, order.lalamoveOrderId);
    await db
      .update(orders)
      .set({
        lalamoveStatus: result.lalamoveStatus,
        lalamoveShareLink: result.lalamoveShareLink,
        updatedAt: nowIso(),
      })
      .where(eq(orders.id, order.id));

    return c.json({ ok: true, ...result });
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to sync Lalamove status' },
      400
    );
  }
});
