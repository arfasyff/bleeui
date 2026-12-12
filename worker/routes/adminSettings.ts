import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  menuItems,
  orderItems,
  orders,
  storeMemberships,
  stores,
  users,
} from '../db/schema';
import { hashPassword, requireAdmin } from '../lib/auth';
import { clearDemoDataForStore, seedDemoDataForStore } from '../lib/demoSeed';
import { deleteMediaByUrl, uploadMediaFile } from '../lib/media';
import { serializeAdminSettings } from '../lib/tenant';
import {
  getStoreLocalDate,
  getStoreLocalHour,
  getTimezoneOffsetMinutes,
  newId,
  nowIso,
} from '../lib/utils';
import type { AppContextEnv, StaffRole } from '../types';

export const adminSettingsRoutes = new Hono<AppContextEnv>();

adminSettingsRoutes.use('*', requireAdmin());

// ---- Store Settings ----

adminSettingsRoutes.get('/settings', async (c) => {
  const store = c.get('store');
  return c.json({ settings: serializeAdminSettings(store) });
});

const updateSettingsSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  themeId: z.string().max(40).optional(),
  bgTheme: z.enum(['white', 'cream', 'stone', 'sage', 'blush']).optional(),
  heroStyle: z.enum(['classic', 'centered', 'card', 'compact']).optional(),
  storefrontConfig: z.record(z.string(), z.unknown()).nullable().optional(),
  heroImageUrl: z.string().nullable().optional(),
  heroSubtitle: z.string().max(300).nullable().optional(),
  liveNotice: z.string().max(300).nullable().optional(),
  instagramUrl: z.string().max(300).nullable().optional(),
  threadsUrl: z.string().max(300).nullable().optional(),
  tiktokUrl: z.string().max(300).nullable().optional(),
  customUrl: z.string().max(300).nullable().optional(),
  isOpen: z.boolean().optional(),
  showBestSelling: z.boolean().optional(),
  defaultAdminTab: z.enum(['pos', 'orders']).optional(),
  partialPaymentEnabled: z.boolean().optional(),
  duitnowLabel: z.string().max(160).nullable().optional(),
  pickupEnabled: z.boolean().optional(),
  pickupInstructions: z.string().max(500).nullable().optional(),
  deliveryEnabled: z.boolean().optional(),
  deliveryMode: z.enum(['self', 'runner_manual', 'lalamove']).optional(),
  deliveryAreaNote: z.string().max(300).nullable().optional(),
  selfDeliveryFeeSen: z.number().int().min(0).optional(),
  postageEnabled: z.boolean().optional(),
  postageWestSen: z.number().int().min(0).optional(),
  postageEastSen: z.number().int().min(0).optional(),
  postageWestPerKgSen: z.number().int().min(0).optional(),
  postageEastPerKgSen: z.number().int().min(0).optional(),
  freePostageMinSen: z.number().int().min(0).nullable().optional(),
  pickupAddress: z.string().max(400).nullable().optional(),
  pickupLat: z.string().max(40).nullable().optional(),
  pickupLng: z.string().max(40).nullable().optional(),
  pickupPhone: z.string().max(40).nullable().optional(),
  lalamoveEnabled: z.boolean().optional(),
  lalamoveEnv: z.enum(['sandbox', 'production']).optional(),
  lalamoveMarket: z.string().max(10).optional(),
  lalamoveServiceType: z.string().max(40).optional(),
  lalamoveApiKey: z.string().max(200).nullable().optional(),
  lalamoveApiSecret: z.string().max(200).optional(),
});

adminSettingsRoutes.patch('/settings', requireAdmin(['owner', 'manager']), async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const parsed = updateSettingsSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid settings payload' }, 400);
  }

  const { storefrontConfig, ...rest } = parsed.data;
  const updateData: Partial<typeof stores.$inferInsert> = {
    ...rest,
    ...(storefrontConfig !== undefined
      ? { storefrontConfig: storefrontConfig ? JSON.stringify(storefrontConfig) : null }
      : {}),
    updatedAt: nowIso(),
  };

  // Only overwrite secret if a non-empty string is explicitly provided
  if (parsed.data.lalamoveApiSecret === undefined || parsed.data.lalamoveApiSecret === '') {
    delete updateData.lalamoveApiSecret;
  }

  await db.update(stores).set(updateData).where(eq(stores.id, store.id));
  return c.json({ ok: true });
});

adminSettingsRoutes.post('/settings/duitnow-qr', requireAdmin(['owner', 'manager']), async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const uploaded = await uploadMediaFile(c, 'duitnow');
  if ('error' in uploaded) {
    return c.json({ error: uploaded.error }, uploaded.status);
  }

  await db
    .update(stores)
    .set({ duitnowQrUrl: uploaded.url, updatedAt: nowIso() })
    .where(eq(stores.id, store.id));

  await deleteMediaByUrl(c.env, store.duitnowQrUrl);
  return c.json({ ok: true, duitnowQrUrl: uploaded.url });
});

adminSettingsRoutes.post('/settings/hero-image', requireAdmin(['owner', 'manager']), async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const uploaded = await uploadMediaFile(c, 'hero');
  if ('error' in uploaded) {
    return c.json({ error: uploaded.error }, uploaded.status);
  }

  await db
    .update(stores)
    .set({ heroImageUrl: uploaded.url, updatedAt: nowIso() })
    .where(eq(stores.id, store.id));

  await deleteMediaByUrl(c.env, store.heroImageUrl);
  return c.json({ ok: true, heroImageUrl: uploaded.url });
});

// ---- Staff Management ----

adminSettingsRoutes.get('/staff', async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const rows = await db
    .select({
      membershipId: storeMemberships.id,
      userId: users.id,
      name: users.name,
      email: users.email,
      role: storeMemberships.role,
      isActive: storeMemberships.isActive,
      createdAt: storeMemberships.createdAt,
    })
    .from(storeMemberships)
    .innerJoin(users, eq(storeMemberships.userId, users.id))
    .where(eq(storeMemberships.storeId, store.id))
    .orderBy(desc(storeMemberships.createdAt));

  return c.json({
    staff: rows.map((r) => ({ ...r, role: r.role as StaffRole })),
  });
});

const createStaffSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(200),
  password: z.string().min(6).max(128),
  role: z.enum(['manager', 'staff']).default('staff'),
});

adminSettingsRoutes.post('/staff', requireAdmin(['owner']), async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const parsed = createStaffSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid staff payload' }, 400);
  }

  const email = parsed.data.email.toLowerCase();
  const now = nowIso();
  const [existingUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  let userId: string;
  if (existingUser) {
    const [existingMem] = await db
      .select({ id: storeMemberships.id })
      .from(storeMemberships)
      .where(and(eq(storeMemberships.storeId, store.id), eq(storeMemberships.userId, existingUser.id)))
      .limit(1);
    if (existingMem) {
      return c.json({ error: 'This email is already a member of this store' }, 409);
    }
    userId = existingUser.id;
  } else {
    userId = newId('usr');
    const passwordHash = await hashPassword(parsed.data.password);
    await db.insert(users).values({
      id: userId,
      email,
      name: parsed.data.name,
      passwordHash,
      createdAt: now,
    });
  }

  const membershipId = newId('mem');
  await db.insert(storeMemberships).values({
    id: membershipId,
    storeId: store.id,
    userId,
    role: parsed.data.role,
    isActive: true,
    createdAt: now,
  });

  return c.json({ id: membershipId, userId }, 201);
});

adminSettingsRoutes.patch('/staff/:membershipId', requireAdmin(['owner']), async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const membershipId = c.req.param('membershipId');
  if (!membershipId) {
    return c.json({ error: 'Staff membership ID is required' }, 400);
  }
  const parsed = z
    .object({
      isActive: z.boolean().optional(),
      role: z.enum(['manager', 'staff']).optional(),
    })
    .safeParse(await c.req.json().catch(() => null));

  if (!parsed.success) {
    return c.json({ error: 'Invalid staff update payload' }, 400);
  }

  const [target] = await db
    .select()
    .from(storeMemberships)
    .where(and(eq(storeMemberships.id, membershipId), eq(storeMemberships.storeId, store.id)))
    .limit(1);

  if (!target) {
    return c.json({ error: 'Staff member not found' }, 404);
  }
  if (target.role === 'owner') {
    return c.json({ error: 'Cannot modify the store owner role or status' }, 400);
  }

  await db
    .update(storeMemberships)
    .set(parsed.data)
    .where(eq(storeMemberships.id, target.id));

  return c.json({ ok: true });
});

// ---- Analytics ----

adminSettingsRoutes.get('/analytics', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const rawRange = c.req.query('range') || '7d';
  const range: 'today' | '7d' | '30d' | 'all' =
    rawRange === 'today' || rawRange === '7d' || rawRange === '30d' || rawRange === 'all'
      ? rawRange
      : '7d';

  const tzOffset = getTimezoneOffsetMinutes(c.env.TIMEZONE_OFFSET_MINUTES);
  const now = new Date();
  let startDate: string | null = null;
  if (range === 'today') {
    startDate = getStoreLocalDate(tzOffset, now);
  } else if (range === '7d') {
    startDate = getStoreLocalDate(tzOffset, new Date(now.getTime() - 6 * 86_400_000));
  } else if (range === '30d') {
    startDate = getStoreLocalDate(tzOffset, new Date(now.getTime() - 29 * 86_400_000));
  }

  const orderConditions = [eq(orders.storeId, store.id)];
  if (startDate) {
    orderConditions.push(gte(orders.orderDate, startDate));
  }

  const [orderRows, catalogItems] = await Promise.all([
    db.select().from(orders).where(and(...orderConditions)),
    db
      .select({ id: menuItems.id, costSen: menuItems.costSen })
      .from(menuItems)
      .where(eq(menuItems.storeId, store.id)),
  ]);

  const validOrders = orderRows.filter((o) => o.status !== 'cancelled');
  const cancelledOrders = orderRows.length - validOrders.length;
  const validOrderIds = validOrders.map((o) => o.id);

  const itemRows =
    validOrderIds.length > 0
      ? await db
          .select()
          .from(orderItems)
          .where(and(eq(orderItems.storeId, store.id), inArray(orderItems.orderId, validOrderIds)))
      : [];

  const catalogCostMap = new Map(catalogItems.map((i) => [i.id, i.costSen]));
  const itemsByOrder = new Map<string, typeof itemRows>();
  for (const it of itemRows) {
    const arr = itemsByOrder.get(it.orderId) ?? [];
    arr.push(it);
    itemsByOrder.set(it.orderId, arr);
  }

  let totalRevenueSen = 0;
  let totalProductRevenueSen = 0;
  let totalDiscountSen = 0;
  let totalCostSen = 0;
  let paidRevenueSen = 0;
  let unpaidRevenueSen = 0;
  let totalUnitsSold = 0;
  let unitsWithCost = 0;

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

  const hourBuckets = new Map<
    number,
    {
      orders: number;
      units: number;
      revenueSen: number;
      products: Map<string, { title: string; units: number; revenueSen: number }>;
    }
  >();

  const dayMap = new Map<string, { date: string; orders: number; units: number; revenueSen: number }>();

  for (const ord of validOrders) {
    totalRevenueSen += ord.totalSen;
    totalProductRevenueSen += ord.subtotalSen;
    totalDiscountSen += ord.discountSen;
    const collectedSen =
      ord.paymentStatus === 'paid'
        ? ord.totalSen
        : Math.min(ord.totalSen, Math.max(0, ord.paidSen ?? 0));
    paidRevenueSen += collectedSen;
    unpaidRevenueSen += Math.max(0, ord.totalSen - collectedSen);

    const pm = ord.paymentMethod === 'duitnow_qr' ? paymentBreakdown.duitnow_qr : paymentBreakdown.counter;
    pm.orders += 1;
    pm.revenueSen += ord.totalSen;

    const isPos = ord.channel === 'pos';
    const ch = isPos ? channelBreakdown.pos : channelBreakdown.online;
    ch.orders += 1;
    ch.revenueSen += ord.totalSen;

    if (isPos) {
      fulfillmentBreakdown.pos.orders += 1;
      fulfillmentBreakdown.pos.revenueSen += ord.totalSen;
    } else if (ord.fulfillmentType === 'postage') {
      fulfillmentBreakdown.postage.orders += 1;
      fulfillmentBreakdown.postage.revenueSen += ord.totalSen;
    } else if (ord.fulfillmentType === 'delivery') {
      fulfillmentBreakdown.delivery.orders += 1;
      fulfillmentBreakdown.delivery.revenueSen += ord.totalSen;
    } else {
      fulfillmentBreakdown.pickup.orders += 1;
      fulfillmentBreakdown.pickup.revenueSen += ord.totalSen;
    }

    const hour = getStoreLocalHour(ord.createdAt, tzOffset);
    const hb = hourBuckets.get(hour) ?? {
      orders: 0,
      units: 0,
      revenueSen: 0,
      products: new Map(),
    };
    hb.orders += 1;
    hb.revenueSen += ord.totalSen;

    const dbDay = dayMap.get(ord.orderDate) ?? {
      date: ord.orderDate,
      orders: 0,
      units: 0,
      revenueSen: 0,
    };
    dbDay.orders += 1;
    dbDay.revenueSen += ord.totalSen;

    for (const item of itemsByOrder.get(ord.id) ?? []) {
      totalUnitsSold += item.qty;
      hb.units += item.qty;
      dbDay.units += item.qty;

      const lineRev = item.unitPriceSen * item.qty;
      const unitCost = item.unitCostSen ?? catalogCostMap.get(item.menuItemId) ?? null;
      const hasCost = unitCost !== null;
      const lineCost = hasCost ? unitCost * item.qty : 0;

      if (hasCost) {
        totalCostSen += lineCost;
        unitsWithCost += item.qty;
      }

      const existing = productMap.get(item.menuItemId) ?? {
        menuItemId: item.menuItemId,
        title: item.titleSnapshot,
        unitsSold: 0,
        orderIds: new Set<string>(),
        revenueSen: 0,
        totalCostSen: 0,
        hasCost,
      };
      existing.unitsSold += item.qty;
      existing.orderIds.add(ord.id);
      existing.revenueSen += lineRev;
      if (hasCost) {
        existing.totalCostSen += lineCost;
      } else {
        existing.hasCost = false;
      }
      productMap.set(item.menuItemId, existing);

      const hp = hb.products.get(item.titleSnapshot) ?? {
        title: item.titleSnapshot,
        units: 0,
        revenueSen: 0,
      };
      hp.units += item.qty;
      hp.revenueSen += lineRev;
      hb.products.set(item.titleSnapshot, hp);
    }

    hourBuckets.set(hour, hb);
    dayMap.set(ord.orderDate, dbDay);
  }

  const missingCostProductsCount = catalogItems.filter((i) => i.costSen === null).length;
  const costCoveragePct =
    totalUnitsSold > 0 ? Math.round((unitsWithCost / totalUnitsSold) * 100) : 100;
  const estimatedProfitSen = unitsWithCost > 0 ? totalProductRevenueSen - totalDiscountSen - totalCostSen : null;
  const profitMarginPct =
    estimatedProfitSen !== null && totalRevenueSen > 0
      ? Math.round((estimatedProfitSen / totalRevenueSen) * 1000) / 10
      : null;

  const byProduct = Array.from(productMap.values())
    .sort((a, b) => b.revenueSen - a.revenueSen)
    .map((p) => {
      const profitSen = p.hasCost ? p.revenueSen - p.totalCostSen : null;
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
        marginPct:
          profitSen !== null && p.revenueSen > 0
            ? Math.round((profitSen / p.revenueSen) * 1000) / 10
            : null,
        avgUnitProfitSen:
          profitSen !== null && p.unitsSold > 0 ? Math.round(profitSen / p.unitsSold) : null,
      };
    });

  const formatHourLabel = (h: number) => {
    if (h === 0) return '12am';
    if (h < 12) return `${h}am`;
    if (h === 12) return '12pm';
    return `${h - 12}pm`;
  };

  const byHour = Array.from({ length: 24 }, (_, hour) => {
    const hb = hourBuckets.get(hour);
    const topProducts = hb
      ? Array.from(hb.products.values())
          .sort((a, b) => b.units - a.units)
          .slice(0, 3)
      : [];
    return {
      hour,
      label: formatHourLabel(hour),
      orders: hb?.orders ?? 0,
      units: hb?.units ?? 0,
      revenueSen: hb?.revenueSen ?? 0,
      topProducts,
    };
  });

  const byDay = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return c.json({
    range,
    summary: {
      totalRevenueSen,
      totalProductRevenueSen,
      totalDiscountSen,
      totalCostSen,
      estimatedProfitSen,
      profitMarginPct,
      costCoveragePct,
      missingCostProductsCount,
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
  });
});

// ---- Demo Data Helpers ----

adminSettingsRoutes.get('/demo/status', async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const [[orderCount], [productCount]] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(orders)
      .where(and(eq(orders.storeId, store.id), eq(orders.isDemo, true))),
    db
      .select({ count: sql<number>`count(*)` })
      .from(menuItems)
      .where(and(eq(menuItems.storeId, store.id), eq(menuItems.isDemo, true))),
  ]);

  return c.json({
    demoOrders: Number(orderCount?.count ?? 0),
    demoProducts: Number(productCount?.count ?? 0),
  });
});

adminSettingsRoutes.post('/demo/seed', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const tzOffset = getTimezoneOffsetMinutes(c.env.TIMEZONE_OFFSET_MINUTES);
  const result = await seedDemoDataForStore(db, store.id, tzOffset);
  return c.json({ ok: true, ...result });
});

adminSettingsRoutes.delete('/demo', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const result = await clearDemoDataForStore(db, store.id);
  return c.json({ ok: true, ...result });
});
