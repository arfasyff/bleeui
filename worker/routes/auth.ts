import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { storeMemberships, users } from '../db/schema';
import {
  createSession,
  destroySession,
  hashPassword,
  resolveAuthUser,
  verifyPassword,
} from '../lib/auth';
import { newId, nowIso } from '../lib/utils';
import type { AppContextEnv, StaffRole } from '../types';

const setupSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(200),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const authRoutes = new Hono<AppContextEnv>();

authRoutes.get('/status', async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const owners = await db
    .select({ id: storeMemberships.id })
    .from(storeMemberships)
    .where(
      and(
        eq(storeMemberships.storeId, store.id),
        eq(storeMemberships.role, 'owner'),
        eq(storeMemberships.isActive, true)
      )
    )
    .limit(1);

  const needsSetup = owners.length === 0;
  const user = needsSetup ? null : await resolveAuthUser(c);

  return c.json({ needsSetup, user });
});

authRoutes.post('/setup', async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const existingOwners = await db
    .select({ id: storeMemberships.id })
    .from(storeMemberships)
    .where(and(eq(storeMemberships.storeId, store.id), eq(storeMemberships.role, 'owner')))
    .limit(1);

  if (existingOwners.length > 0) {
    return c.json({ error: 'Store owner has already been configured' }, 409);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid setup payload' }, 400);
  }

  const email = parsed.data.email.toLowerCase();
  const now = nowIso();
  const [existingUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  let userId: string;
  let userName = parsed.data.name;

  if (existingUser) {
    const valid = await verifyPassword(parsed.data.password, existingUser.passwordHash);
    if (!valid) {
      return c.json({ error: 'An account with this email already exists with a different password' }, 409);
    }
    userId = existingUser.id;
    userName = existingUser.name;
  } else {
    userId = newId('usr');
    const passwordHash = await hashPassword(parsed.data.password);
    await db.insert(users).values({
      id: userId,
      email,
      name: userName,
      passwordHash,
      createdAt: now,
    });
  }

  await db.insert(storeMemberships).values({
    id: newId('mem'),
    storeId: store.id,
    userId,
    role: 'owner',
    isActive: true,
    createdAt: now,
  });

  await createSession(c, userId, store.id);

  return c.json(
    {
      user: {
        id: userId,
        email,
        name: userName,
        role: 'owner' as StaffRole,
        storeId: store.id,
      },
    },
    201
  );
});

authRoutes.post('/login', async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' }, 400);
  }

  const email = parsed.data.email.toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  const [membership] = await db
    .select()
    .from(storeMemberships)
    .where(and(eq(storeMemberships.storeId, store.id), eq(storeMemberships.userId, user.id)))
    .limit(1);

  if (!membership || !membership.isActive) {
    return c.json({ error: 'You do not have active access to this store' }, 403);
  }

  await createSession(c, user.id, store.id);

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: membership.role as StaffRole,
      storeId: store.id,
    },
  });
});

authRoutes.post('/logout', async (c) => {
  await destroySession(c);
  return c.json({ ok: true });
});
