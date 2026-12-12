import { and, eq, gt } from 'drizzle-orm';
import type { Context, Next } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { sessions, storeMemberships, users } from '../db/schema';
import type { AppContextEnv, AuthUser, StaffRole } from '../types';
import { newId, nowIso } from './utils';

const SESSION_COOKIE = 'bleemy_session';
const SESSION_TTL_DAYS = 14;
const PBKDF2_ITERATIONS = 100_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(new Uint8Array(derived))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10_000) return false;

  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    key,
    expected.length * 8
  );
  return constantTimeEqual(new Uint8Array(derived), expected);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return toHex(new Uint8Array(digest));
}

export async function createSession(
  c: Context<AppContextEnv>,
  userId: string,
  storeId: string
): Promise<void> {
  const db = c.get('db');
  const rawToken = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(rawToken);
  const now = nowIso();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000).toISOString();

  await db.insert(sessions).values({
    id: newId('ses'),
    tokenHash,
    userId,
    storeId,
    expiresAt,
    createdAt: now,
  });

  const isHttps = new URL(c.req.url).protocol === 'https:';
  setCookie(c, SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_TTL_DAYS * 86_400,
  });
}

export async function destroySession(c: Context<AppContextEnv>): Promise<void> {
  const rawToken = getCookie(c, SESSION_COOKIE);
  if (rawToken) {
    const db = c.get('db');
    const tokenHash = await sha256Hex(rawToken);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

export async function resolveAuthUser(c: Context<AppContextEnv>): Promise<AuthUser | null> {
  const rawToken = getCookie(c, SESSION_COOKIE);
  if (!rawToken) return null;

  const db = c.get('db');
  const store = c.get('store');
  const tokenHash = await sha256Hex(rawToken);
  const now = nowIso();

  const [row] = await db
    .select({
      userId: users.id,
      email: users.email,
      name: users.name,
      role: storeMemberships.role,
      storeId: storeMemberships.storeId,
      isActive: storeMemberships.isActive,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(
      storeMemberships,
      and(
        eq(storeMemberships.userId, users.id),
        eq(storeMemberships.storeId, store.id)
      )
    )
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        eq(sessions.storeId, store.id),
        gt(sessions.expiresAt, now)
      )
    )
    .limit(1);

  if (!row || !row.isActive) return null;

  return {
    id: row.userId,
    email: row.email,
    name: row.name,
    role: row.role as StaffRole,
    storeId: row.storeId,
  };
}

export function requireAdmin(allowedRoles?: StaffRole[]) {
  return async (c: Context<AppContextEnv>, next: Next) => {
    const user = await resolveAuthUser(c);
    if (!user) {
      return c.json({ error: 'Authentication required' }, 401);
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return c.json({ error: 'Insufficient permissions' }, 403);
    }
    c.set('user', user);
    await next();
  };
}
