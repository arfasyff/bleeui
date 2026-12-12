import { and, eq, inArray } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '../db/schema';
import {
  categories,
  menuItemModifiers,
  menuItems,
  modifierGroups,
  modifierOptions,
  orderItems,
  orders,
  productVariants,
} from '../db/schema';
import { getStoreLocalDate, newId, nowIso } from './utils';

const DEMO_CATEGORY_SLUGS = ['new-arrivals', 'apparel', 'beauty', 'gifts', 'featured'];

export async function seedDemoDataForStore(
  db: DrizzleD1Database<typeof schema>,
  storeId: string,
  tzOffsetMinutes = 480
): Promise<{ seededOrders: number; seededProducts: number }> {
  const now = nowIso();
  const today = getStoreLocalDate(tzOffsetMinutes);

  const demoCategoriesSpec = [
    { slug: 'new-arrivals', label: 'New Arrivals', railLabel: 'New', iconKey: 'sparkles', sortOrder: 0 },
    { slug: 'apparel', label: 'Apparel & Carry', railLabel: 'Apparel', iconKey: 'shirt', sortOrder: 1 },
    { slug: 'beauty', label: 'Beauty & Care', railLabel: 'Beauty', iconKey: 'droplets', sortOrder: 2 },
    { slug: 'gifts', label: 'Curated Gifts', railLabel: 'Gifts', iconKey: 'gift', sortOrder: 3 },
  ];

  const existingCats = await db
    .select()
    .from(categories)
    .where(eq(categories.storeId, storeId));
  const catBySlug = new Map(existingCats.map((c) => [c.slug, c.id]));

  for (const spec of demoCategoriesSpec) {
    if (!catBySlug.has(spec.slug)) {
      const id = newId('cat');
      await db.insert(categories).values({
        id,
        storeId,
        slug: spec.slug,
        label: spec.label,
        railLabel: spec.railLabel,
        iconKey: spec.iconKey,
        sortOrder: spec.sortOrder,
        isActive: true,
        createdAt: now,
      });
      catBySlug.set(spec.slug, id);
    }
  }

  // Ensure a gift-wrap modifier group exists
  let [giftGroup] = await db
    .select()
    .from(modifierGroups)
    .where(and(eq(modifierGroups.storeId, storeId), eq(modifierGroups.code, 'gift_wrap')))
    .limit(1);

  if (!giftGroup) {
    const groupId = newId('mg');
    await db.insert(modifierGroups).values({
      id: groupId,
      storeId,
      code: 'gift_wrap',
      name: 'Gift Wrapping',
      selectionType: 'single',
      minSelect: 0,
      maxSelect: 1,
      sortOrder: 0,
    });
    await db.insert(modifierOptions).values([
      {
        id: newId('mo'),
        storeId,
        groupId,
        label: 'Standard Packaging',
        shortLabel: 'Standard',
        priceDeltaSen: 0,
        isDefault: true,
        sortOrder: 0,
      },
      {
        id: newId('mo'),
        storeId,
        groupId,
        label: 'Signature Ribbon Box',
        shortLabel: 'Ribbon Box',
        priceDeltaSen: 1200,
        isDefault: false,
        sortOrder: 1,
      },
    ]);
    [giftGroup] = await db.select().from(modifierGroups).where(eq(modifierGroups.id, groupId)).limit(1);
  }

  const demoProductsSpec = [
    {
      id: newId('itm'),
      categorySlug: 'new-arrivals',
      title: 'Relaxed Linen Overshirt',
      tag: 'Best Seller',
      description: 'Breathable 100% European flax linen tailored for tropical weather.',
      priceSen: 12900,
      costSen: 5200,
      illustrationKey: 'linen-shirt',
      weightGrams: 320,
      variants: [
        { label: 'Oat · M', sku: 'LN-OAT-M', priceSen: 12900, stockQty: 12, weightGrams: 320 },
        { label: 'Charcoal · L', sku: 'LN-CHR-L', priceSen: 12900, stockQty: 8, weightGrams: 340 },
      ],
    },
    {
      id: newId('itm'),
      categorySlug: 'apparel',
      title: 'Heavyweight Canvas Tote',
      tag: 'Popular',
      description: '16oz unbleached cotton canvas with reinforced interior laptop pocket.',
      priceSen: 6800,
      costSen: 2600,
      illustrationKey: 'canvas-tote',
      weightGrams: 400,
      variants: [
        { label: 'Natural Ecru', sku: 'CT-ECR-01', priceSen: 6800, stockQty: 20, weightGrams: 400 },
        { label: 'Washed Black', sku: 'CT-BLK-01', priceSen: 7200, stockQty: 15, weightGrams: 400 },
      ],
    },
    {
      id: newId('itm'),
      categorySlug: 'beauty',
      title: 'Botanical Barrier Serum',
      tag: 'New',
      description: 'Lightweight centella & niacinamide serum for calm daily hydration.',
      priceSen: 8900,
      costSen: 3400,
      illustrationKey: 'skincare-serum',
      weightGrams: 180,
      variants: [
        { label: '30ml Standard', sku: 'BS-30ML', priceSen: 8900, stockQty: 24, weightGrams: 180 },
        { label: '50ml Value', sku: 'BS-50ML', priceSen: 12800, stockQty: 10, weightGrams: 240 },
      ],
    },
    {
      id: newId('itm'),
      categorySlug: 'gifts',
      title: 'Curated Self-Care Box',
      tag: 'Gift Set',
      description: 'Hand-poured soy candle, botanical hand cream, and handwritten note card.',
      priceSen: 16000,
      costSen: 6800,
      illustrationKey: 'gift-hamper',
      weightGrams: 800,
      attachGiftWrap: true,
      variants: [],
    },
    {
      id: newId('itm'),
      categorySlug: 'new-arrivals',
      title: 'Matte Insulated Tumbler 500ml',
      tag: 'Daily Pick',
      description: 'Double-wall stainless steel keeps drinks cold for 18 hours.',
      priceSen: 8500,
      costSen: 3200,
      illustrationKey: 'insulated-tumbler',
      weightGrams: 350,
      variants: [
        { label: 'Sage Matte', sku: 'TB-SGE-500', priceSen: 8500, stockQty: 18, weightGrams: 350 },
        { label: 'Sandstone', sku: 'TB-SND-500', priceSen: 8500, stockQty: 14, weightGrams: 350 },
      ],
    },
  ];

  for (let i = 0; i < demoProductsSpec.length; i++) {
    const p = demoProductsSpec[i];
    const categoryId = catBySlug.get(p.categorySlug) ?? Array.from(catBySlug.values())[0];

    await db.insert(menuItems).values({
      id: p.id,
      storeId,
      categoryId,
      title: p.title,
      tag: p.tag,
      description: p.description,
      priceSen: p.priceSen,
      costSen: p.costSen,
      itemType: 'Retail',
      illustrationKey: p.illustrationKey,
      isAvailable: true,
      stockQty: 25,
      weightGrams: p.weightGrams,
      sortOrder: i,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    });

    if (p.variants.length > 0) {
      await db.insert(productVariants).values(
        p.variants.map((v, vIdx) => ({
          id: newId('var'),
          storeId,
          menuItemId: p.id,
          label: v.label,
          sku: v.sku,
          priceSen: v.priceSen,
          isAvailable: true,
          stockQty: v.stockQty,
          weightGrams: v.weightGrams,
          sortOrder: vIdx,
        }))
      );
    }

    if (p.attachGiftWrap && giftGroup) {
      await db
        .insert(menuItemModifiers)
        .values({ storeId, menuItemId: p.id, groupId: giftGroup.id })
        .onConflictDoNothing();
    }
  }

  const demoOrderId1 = newId('ord');
  const demoOrderId2 = newId('ord');

  await db.insert(orders).values([
    {
      id: demoOrderId1,
      storeId,
      queueNumber: 'D101',
      orderDate: today,
      status: 'pending',
      paymentMethod: 'duitnow_qr',
      paymentStatus: 'pending_verification',
      customerName: 'Nurul Izzah',
      customerPhone: '012-889 4412',
      tableOrPickup: 'Self Pickup',
      fulfillmentType: 'pickup',
      channel: 'online',
      totalWeightGrams: 500,
      deliveryFeeSen: 0,
      subtotalSen: 21800,
      discountSen: 1000,
      totalSen: 20800,
      voucherCode: 'WELCOME10',
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: demoOrderId2,
      storeId,
      queueNumber: 'D102',
      orderDate: today,
      status: 'completed',
      paymentMethod: 'counter',
      paymentStatus: 'paid',
      customerName: 'Walk-in Customer',
      tableOrPickup: 'POS Counter',
      fulfillmentType: 'pickup',
      channel: 'pos',
      totalWeightGrams: 400,
      deliveryFeeSen: 0,
      subtotalSen: 6800,
      discountSen: 0,
      totalSen: 6800,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    },
  ]);

  await db.insert(orderItems).values([
    {
      id: newId('oi'),
      storeId,
      orderId: demoOrderId1,
      menuItemId: demoProductsSpec[0].id,
      titleSnapshot: demoProductsSpec[0].title,
      unitPriceSen: 12900,
      unitCostSen: 5200,
      qty: 1,
      optionSummary: 'Oat · M',
    },
    {
      id: newId('oi'),
      storeId,
      orderId: demoOrderId1,
      menuItemId: demoProductsSpec[2].id,
      titleSnapshot: demoProductsSpec[2].title,
      unitPriceSen: 8900,
      unitCostSen: 3400,
      qty: 1,
      optionSummary: '30ml Standard',
    },
    {
      id: newId('oi'),
      storeId,
      orderId: demoOrderId2,
      menuItemId: demoProductsSpec[1].id,
      titleSnapshot: demoProductsSpec[1].title,
      unitPriceSen: 6800,
      unitCostSen: 2600,
      qty: 1,
      optionSummary: 'Natural Ecru',
    },
  ]);

  return { seededOrders: 2, seededProducts: demoProductsSpec.length };
}

export async function clearDemoDataForStore(
  db: DrizzleD1Database<typeof schema>,
  storeId: string
): Promise<{ clearedOrders: number; clearedProducts: number }> {
  const [demoOrdersList, demoProductsList] = await Promise.all([
    db
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.storeId, storeId), eq(orders.isDemo, true))),
    db
      .select({ id: menuItems.id })
      .from(menuItems)
      .where(and(eq(menuItems.storeId, storeId), eq(menuItems.isDemo, true))),
  ]);

  if (demoOrdersList.length > 0) {
    await db.delete(orders).where(and(eq(orders.storeId, storeId), eq(orders.isDemo, true)));
  }
  if (demoProductsList.length > 0) {
    await db.delete(menuItems).where(and(eq(menuItems.storeId, storeId), eq(menuItems.isDemo, true)));
  }

  // Clean up any demo categories that now have zero products
  const demoCats = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.storeId, storeId), inArray(categories.slug, DEMO_CATEGORY_SLUGS)));

  if (demoCats.length > 0) {
    const remainingItems = await db
      .select({ categoryId: menuItems.categoryId })
      .from(menuItems)
      .where(eq(menuItems.storeId, storeId));
    const usedCatIds = new Set(remainingItems.map((i) => i.categoryId));
    const emptyDemoCatIds = demoCats.map((c) => c.id).filter((id) => !usedCatIds.has(id));
    if (emptyDemoCatIds.length > 0) {
      await db.delete(categories).where(inArray(categories.id, emptyDemoCatIds));
    }
  }

  return {
    clearedOrders: demoOrdersList.length,
    clearedProducts: demoProductsList.length,
  };
}
