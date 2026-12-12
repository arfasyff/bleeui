import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import type { Context, Next } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import {
  menuItems,
  orders,
  platformAdmins,
  platformSessions,
  storeMemberships,
  stores,
  vouchers,
} from '../db/schema';
import { hashPassword, sha256Hex, verifyPassword } from '../lib/auth';
import { seedDemoDataForStore } from '../lib/demoSeed';
import { getTimezoneOffsetMinutes, newId, nowIso, slugify } from '../lib/utils';
import type { AppContextEnv } from '../types';

const PLATFORM_COOKIE = 'bleemy_platform_session';
const SESSION_TTL_DAYS = 14;

const setupSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(200),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const createStoreSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2, 'Slug must be at least 2 characters')
    .max(48)
    .regex(/^[a-z0-9-]+$/i, 'Slug can only contain letters, numbers, and hyphens'),
  name: z.string().trim().min(1, 'Store name is required').max(100),
  currency: z.string().trim().min(1).max(8).optional(),
  themeId: z.string().trim().max(32).optional(),
});

const updateStoreSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  themeId: z.string().trim().max(32).optional(),
  isOpen: z.boolean().optional(),
});

function randomHex(bytesLen: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(bytesLen));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function createPlatformSession(c: Context<AppContextEnv>, adminId: string): Promise<void> {
  const db = c.get('db');
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const now = nowIso();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000).toISOString();

  await db.insert(platformSessions).values({
    id: newId('pses'),
    tokenHash,
    adminId,
    expiresAt,
    createdAt: now,
  });

  const isHttps = new URL(c.req.url).protocol === 'https:';
  setCookie(c, PLATFORM_COOKIE, rawToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_TTL_DAYS * 86_400,
  });
}

async function resolvePlatformAdmin(
  c: Context<AppContextEnv>
): Promise<{ id: string; email: string; name: string } | null> {
  const rawToken = getCookie(c, PLATFORM_COOKIE);
  if (!rawToken) return null;

  const db = c.get('db');
  const tokenHash = await sha256Hex(rawToken);
  const now = nowIso();

  const [row] = await db
    .select({
      id: platformAdmins.id,
      email: platformAdmins.email,
      name: platformAdmins.name,
    })
    .from(platformSessions)
    .innerJoin(platformAdmins, eq(platformSessions.adminId, platformAdmins.id))
    .where(and(eq(platformSessions.tokenHash, tokenHash), gt(platformSessions.expiresAt, now)))
    .limit(1);

  return row ?? null;
}

async function requirePlatformAuth(c: Context<AppContextEnv>, next: Next) {
  // 1. Check session cookie
  const admin = await resolvePlatformAdmin(c);
  if (admin) {
    await next();
    return;
  }

  // 2. Fallback: optional PLATFORM_ADMIN_KEY header for CLI / automation
  const configuredKey = c.env.PLATFORM_ADMIN_KEY;
  if (configuredKey) {
    const provided =
      c.req.header('X-Platform-Key') ||
      c.req.header('Authorization')?.replace(/^Bearer\s+/i, '');
    if (provided && provided === configuredKey) {
      await next();
      return;
    }
  }

  return c.json({ error: 'Platform authentication required' }, 401);
}

export const platformRoutes = new Hono<AppContextEnv>();

// ---- Platform Auth ----

platformRoutes.get('/auth/status', async (c) => {
  const db = c.get('db');
  const existing = await db.select({ id: platformAdmins.id }).from(platformAdmins).limit(1);
  const needsSetup = existing.length === 0;
  const admin = needsSetup ? null : await resolvePlatformAdmin(c);
  return c.json({ needsSetup, admin });
});

platformRoutes.post('/auth/setup', async (c) => {
  const db = c.get('db');
  const existing = await db.select({ id: platformAdmins.id }).from(platformAdmins).limit(1);
  if (existing.length > 0) {
    return c.json({ error: 'Platform admin has already been configured' }, 409);
  }

  const parsed = setupSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid setup payload' }, 400);
  }

  const id = newId('padm');
  const email = parsed.data.email.toLowerCase();
  const passwordHash = await hashPassword(parsed.data.password);

  await db.insert(platformAdmins).values({
    id,
    email,
    name: parsed.data.name,
    passwordHash,
    createdAt: nowIso(),
  });

  await createPlatformSession(c, id);
  return c.json({ admin: { id, email, name: parsed.data.name } }, 201);
});

platformRoutes.post('/auth/login', async (c) => {
  const db = c.get('db');
  const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' }, 400);
  }

  const email = parsed.data.email.toLowerCase();
  const [admin] = await db
    .select()
    .from(platformAdmins)
    .where(eq(platformAdmins.email, email))
    .limit(1);

  if (!admin) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  const ok = await verifyPassword(parsed.data.password, admin.passwordHash);
  if (!ok) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  await createPlatformSession(c, admin.id);
  return c.json({ admin: { id: admin.id, email: admin.email, name: admin.name } });
});

platformRoutes.post('/auth/logout', async (c) => {
  const rawToken = getCookie(c, PLATFORM_COOKIE);
  if (rawToken) {
    const db = c.get('db');
    const tokenHash = await sha256Hex(rawToken);
    await db.delete(platformSessions).where(eq(platformSessions.tokenHash, tokenHash));
  }
  deleteCookie(c, PLATFORM_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

// ---- Protected Store Management ----

platformRoutes.get('/stores', requirePlatformAuth, async (c) => {
  const db = c.get('db');
  const [storeRows, productCounts, orderCounts, ownerCounts] = await Promise.all([
    db
      .select({
        id: stores.id,
        slug: stores.slug,
        name: stores.name,
        themeId: stores.themeId,
        currency: stores.currency,
        isOpen: stores.isOpen,
        createdAt: stores.createdAt,
      })
      .from(stores)
      .orderBy(desc(stores.createdAt)),
    db
      .select({ storeId: menuItems.storeId, count: sql<number>`count(*)` })
      .from(menuItems)
      .groupBy(menuItems.storeId),
    db
      .select({ storeId: orders.storeId, count: sql<number>`count(*)` })
      .from(orders)
      .groupBy(orders.storeId),
    db
      .select({ storeId: storeMemberships.storeId, count: sql<number>`count(*)` })
      .from(storeMemberships)
      .where(eq(storeMemberships.role, 'owner'))
      .groupBy(storeMemberships.storeId),
  ]);

  const prodMap = new Map(productCounts.map((r) => [r.storeId, Number(r.count)]));
  const ordMap = new Map(orderCounts.map((r) => [r.storeId, Number(r.count)]));
  const ownerMap = new Map(ownerCounts.map((r) => [r.storeId, Number(r.count) > 0]));

  return c.json({
    stores: storeRows.map((s) => ({
      ...s,
      productCount: prodMap.get(s.id) ?? 0,
      orderCount: ordMap.get(s.id) ?? 0,
      hasOwner: ownerMap.get(s.id) ?? false,
    })),
  });
});

platformRoutes.post('/stores', requirePlatformAuth, async (c) => {
  const db = c.get('db');
  const body = await c.req.json().catch(() => null);
  const parsed = createStoreSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid store payload' }, 400);
  }

  const slug = slugify(parsed.data.slug);
  const [existing] = await db
    .select({ id: stores.id })
    .from(stores)
    .where(eq(stores.slug, slug))
    .limit(1);
  if (existing) {
    return c.json({ error: `Store slug "${slug}" already exists` }, 409);
  }

  const now = nowIso();
  const id = newId('str');
  const currency = parsed.data.currency || 'RM';
  const themeId = parsed.data.themeId || 'obsidian';

  await db.insert(stores).values({
    id,
    slug,
    name: parsed.data.name,
    currency,
    themeId,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(vouchers).values({
    id: newId('vch'),
    storeId: id,
    code: 'WELCOME10',
    title: `${currency} 10 Off First Order`,
    subtitle: `Min. spend ${currency} 80`,
    discountSen: 1000,
    minSpendSen: 8000,
    isActive: true,
    createdAt: now,
  });

  const seeded = await seedDemoDataForStore(
    db,
    id,
    getTimezoneOffsetMinutes(c.env.TIMEZONE_OFFSET_MINUTES)
  );

  return c.json(
    {
      store: {
        id,
        slug,
        name: parsed.data.name,
        themeId,
        currency,
        isOpen: true,
        productCount: seeded.seededProducts,
        orderCount: seeded.seededOrders,
        hasOwner: false,
        createdAt: now,
      },
    },
    201
  );
});

platformRoutes.patch('/stores/:id', requirePlatformAuth, async (c) => {
  const db = c.get('db');
  const id = c.req.param('id');
  if (!id) return c.json({ error: 'Store ID is required' }, 400);
  const parsed = updateStoreSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid store update payload' }, 400);
  }

  await db
    .update(stores)
    .set({ ...parsed.data, updatedAt: nowIso() })
    .where(eq(stores.id, id));

  return c.json({ ok: true });
});

platformRoutes.delete('/stores/:id', requirePlatformAuth, async (c) => {
  const db = c.get('db');
  const id = c.req.param('id');
  if (!id) return c.json({ error: 'Store ID is required' }, 400);

  await db.delete(stores).where(eq(stores.id, id));
  return c.json({ ok: true });
});
