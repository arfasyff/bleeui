import { eq } from 'drizzle-orm';
import type { Context, Next } from 'hono';
import { stores, vouchers } from '../db/schema';
import type { StoreRow } from '../db/schema';
import type { AppContextEnv } from '../types';
import { seedDemoDataForStore } from './demoSeed';
import { getTimezoneOffsetMinutes, newId, nowIso, slugify } from './utils';

function extractSubdomainSlug(host: string, baseDomain?: string): string | null {
  const hostname = host.split(':')[0].toLowerCase();
  if (!hostname || hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return null;
  }
  if (baseDomain) {
    const suffix = `.${baseDomain.toLowerCase()}`;
    if (hostname.endsWith(suffix)) {
      const sub = hostname.slice(0, -suffix.length);
      if (sub && sub !== 'www' && sub !== 'api' && !sub.includes('.')) {
        return sub;
      }
    }
  }
  return null;
}

export async function resolveTenantMiddleware(c: Context<AppContextEnv>, next: Next) {
  const db = c.get('db');
  const headerSlug = c.req.header('X-Store-Slug')?.trim().toLowerCase();
  const querySlug = c.req.query('store')?.trim().toLowerCase();
  const hostSlug = extractSubdomainSlug(c.req.header('Host') ?? '', c.env.BASE_DOMAIN);
  const defaultSlug = (c.env.DEFAULT_STORE_SLUG || 'atelier-kl').trim().toLowerCase();
  const multiTenant = c.env.MULTI_TENANT !== 'false';

  const requestedSlug = multiTenant ? headerSlug || querySlug || hostSlug : null;
  const targetSlug = requestedSlug || defaultSlug;

  let [store] = await db.select().from(stores).where(eq(stores.slug, targetSlug)).limit(1);

  if (!store && requestedSlug) {
    return c.json({ error: `Store "${requestedSlug}" not found` }, 404);
  }

  if (!store) {
    // Fallback: use first existing store if any, otherwise bootstrap the default store
    const [firstStore] = await db.select().from(stores).limit(1);
    if (firstStore) {
      store = firstStore;
    } else {
      const now = nowIso();
      const newStore: typeof stores.$inferInsert = {
        id: newId('str'),
        slug: slugify(defaultSlug, 'default-store'),
        name: 'Atelier KL',
        themeId: 'obsidian',
        bgTheme: 'cream',
        heroStyle: 'classic',
        heroSubtitle: 'Thoughtful essentials for everyday living — crafted in Kuala Lumpur.',
        liveNotice: 'Same-day dispatch before 3pm · Fresh restock live today',
        currency: 'RM',
        isOpen: true,
        showBestSelling: true,
        pickupEnabled: true,
        pickupInstructions: 'Show your order number at the counter.',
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
        lalamoveEnabled: false,
        lalamoveEnv: 'sandbox',
        lalamoveMarket: 'MY',
        lalamoveServiceType: 'MOTORCYCLE',
        createdAt: now,
        updatedAt: now,
      };
      await db.insert(stores).values(newStore);
      await db.insert(vouchers).values([
        {
          id: newId('vch'),
          storeId: newStore.id,
          code: 'WELCOME10',
          title: 'RM 10 Off First Order',
          subtitle: 'Min. spend RM 80',
          discountSen: 1000,
          minSpendSen: 8000,
          isActive: true,
          createdAt: now,
        },
        {
          id: newId('vch'),
          storeId: newStore.id,
          code: 'GIFT15',
          title: 'RM 15 Off Gift Sets',
          subtitle: 'Min. spend RM 150',
          discountSen: 1500,
          minSpendSen: 15000,
          isActive: true,
          createdAt: now,
        },
      ]);
      await seedDemoDataForStore(
        db,
        newStore.id,
        getTimezoneOffsetMinutes(c.env.TIMEZONE_OFFSET_MINUTES)
      );
      const [created] = await db.select().from(stores).where(eq(stores.id, newStore.id)).limit(1);
      store = created;
    }
  }

  c.set('store', store);
  await next();
}

export function serializePublicStore(store: StoreRow) {
  return {
    id: store.id,
    slug: store.slug,
    name: store.name,
    themeId: store.themeId,
    bgTheme: store.bgTheme,
    heroStyle: store.heroStyle,
    storefrontConfig: (() => {
      if (!store.storefrontConfig) return null;
      try {
        return JSON.parse(store.storefrontConfig);
      } catch {
        return null;
      }
    })(),
    heroImageUrl: store.heroImageUrl,
    heroSubtitle: store.heroSubtitle,
    liveNotice: store.liveNotice,
    instagramUrl: store.instagramUrl,
    threadsUrl: store.threadsUrl,
    tiktokUrl: store.tiktokUrl,
    customUrl: store.customUrl,
    currency: store.currency,
    isOpen: store.isOpen,
    showBestSelling: store.showBestSelling,
    defaultAdminTab: (store.defaultAdminTab === 'orders' ? 'orders' : 'pos') as 'pos' | 'orders',
    partialPaymentEnabled: store.partialPaymentEnabled,
    duitnowQrUrl: store.duitnowQrUrl,
    duitnowLabel: store.duitnowLabel,
    pickupEnabled: store.pickupEnabled,
    pickupAddress: store.pickupAddress,
    pickupLat: store.pickupLat,
    pickupLng: store.pickupLng,
    pickupInstructions: store.pickupInstructions,
    pickupPhone: store.pickupPhone,
    deliveryEnabled: store.deliveryEnabled,
    deliveryMode: store.deliveryMode as 'self' | 'runner_manual' | 'lalamove',
    deliveryAreaNote: store.deliveryAreaNote,
    selfDeliveryFeeSen: store.selfDeliveryFeeSen,
    lalamoveEnabled: store.lalamoveEnabled,
    postageEnabled: store.postageEnabled,
    postageWestSen: store.postageWestSen,
    postageEastSen: store.postageEastSen,
    postageWestPerKgSen: store.postageWestPerKgSen,
    postageEastPerKgSen: store.postageEastPerKgSen,
    freePostageMinSen: store.freePostageMinSen,
  };
}

export function serializeAdminSettings(store: StoreRow) {
  return {
    ...serializePublicStore(store),
    lalamoveEnv: store.lalamoveEnv as 'sandbox' | 'production',
    lalamoveMarket: store.lalamoveMarket,
    lalamoveServiceType: store.lalamoveServiceType,
    lalamoveApiKey: store.lalamoveApiKey,
    hasLalamoveSecret: Boolean(store.lalamoveApiSecret && store.lalamoveApiSecret.length > 0),
  };
}
