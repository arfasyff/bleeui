import { and, asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  categories,
  menuItemModifiers,
  menuItems,
  modifierGroups,
  modifierOptions,
  productImages,
  productVariants,
} from '../db/schema';
import { requireAdmin } from '../lib/auth';
import { deleteMediaByUrl, uploadMediaFile } from '../lib/media';
import { codeify, newId, nowIso, slugify } from '../lib/utils';
import type { AppContextEnv } from '../types';

export const adminCatalogRoutes = new Hono<AppContextEnv>();

adminCatalogRoutes.use('*', requireAdmin());

// GET /api/admin/menu
adminCatalogRoutes.get('/menu', async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const [catRows, itemRows, imgRows, varRows, modGroupRows, modOptRows, itemModRows] =
    await Promise.all([
      db
        .select()
        .from(categories)
        .where(eq(categories.storeId, store.id))
        .orderBy(asc(categories.sortOrder), asc(categories.createdAt)),
      db
        .select()
        .from(menuItems)
        .where(eq(menuItems.storeId, store.id))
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

  return c.json({
    categories: catRows.map((cat) => ({
      id: cat.id,
      slug: cat.slug,
      label: cat.label,
      railLabel: cat.railLabel,
      iconKey: cat.iconKey,
      bannerImageUrl: cat.bannerImageUrl,
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
    })),
    items: itemRows.map((it) => ({
      id: it.id,
      categoryId: it.categoryId,
      title: it.title,
      tag: it.tag,
      description: it.description,
      longDescription: it.longDescription,
      priceSen: it.priceSen,
      costSen: it.costSen,
      itemType: it.itemType,
      illustrationKey: it.illustrationKey,
      imageUrl: it.imageUrl,
      images: imagesByItem.get(it.id) ?? [],
      isAvailable: it.isAvailable,
      stockQty: it.stockQty,
      weightGrams: it.weightGrams,
      sortOrder: it.sortOrder,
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
    })),
    modifierGroups: modGroupRows.map((g) => ({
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
    })),
  });
});

// ---- Categories ----

const createCategorySchema = z.object({
  label: z.string().trim().min(1).max(80),
  railLabel: z.string().trim().max(40).optional(),
  iconKey: z.string().trim().max(40).optional(),
  sortOrder: z.number().int().optional(),
});

adminCatalogRoutes.post('/categories', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const parsed = createCategorySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Valid category label is required' }, 400);
  }

  const baseSlug = slugify(parsed.data.label, 'category');
  const existing = await db
    .select({ slug: categories.slug })
    .from(categories)
    .where(eq(categories.storeId, store.id));

  const existingSlugs = new Set(existing.map((r) => r.slug));
  let slug = baseSlug;
  let suffix = 2;
  while (existingSlugs.has(slug)) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const id = newId('cat');
  await db.insert(categories).values({
    id,
    storeId: store.id,
    slug,
    label: parsed.data.label,
    railLabel: parsed.data.railLabel?.trim() || parsed.data.label,
    iconKey: parsed.data.iconKey || 'sparkles',
    sortOrder: parsed.data.sortOrder ?? existing.length,
    isActive: true,
    createdAt: nowIso(),
  });

  return c.json({ id, slug }, 201);
});

const updateCategorySchema = z.object({
  label: z.string().trim().min(1).max(80).optional(),
  railLabel: z.string().trim().min(1).max(40).optional(),
  iconKey: z.string().trim().max(40).optional(),
  bannerImageUrl: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

adminCatalogRoutes.patch('/categories/:id', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const parsed = updateCategorySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid category update payload' }, 400);
  }

  await db
    .update(categories)
    .set(parsed.data)
    .where(and(eq(categories.id, id), eq(categories.storeId, store.id)));

  return c.json({ ok: true });
});

adminCatalogRoutes.post('/categories/:id/banner', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  const [cat] = await db
    .select({ id: categories.id, bannerImageUrl: categories.bannerImageUrl })
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.storeId, store.id)))
    .limit(1);

  if (!cat) return c.json({ error: 'Category not found' }, 404);

  const uploaded = await uploadMediaFile(c, 'category-banners');
  if ('error' in uploaded) {
    return c.json({ error: uploaded.error }, uploaded.status);
  }

  await db
    .update(categories)
    .set({ bannerImageUrl: uploaded.url })
    .where(eq(categories.id, cat.id));

  await deleteMediaByUrl(c.env, cat.bannerImageUrl);
  return c.json({ ok: true, bannerImageUrl: uploaded.url });
});

adminCatalogRoutes.delete('/categories/:id', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  await db
    .delete(categories)
    .where(and(eq(categories.id, id), eq(categories.storeId, store.id)));

  return c.json({ ok: true });
});

// ---- Menu Items ----

const createItemSchema = z.object({
  categoryId: z.string().min(1),
  title: z.string().trim().min(1).max(160),
  tag: z.string().max(40).default(''),
  description: z.string().max(1000).default(''),
  priceSen: z.number().int().min(0),
  costSen: z.number().int().min(0).nullable().optional(),
  itemType: z.string().max(40).optional(),
  modifierGroupIds: z.array(z.string()).optional(),
});

adminCatalogRoutes.post('/menu/items', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const parsed = createItemSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid product payload' }, 400);
  }

  const now = nowIso();
  const id = newId('itm');
  const existing = await db
    .select({ id: menuItems.id })
    .from(menuItems)
    .where(eq(menuItems.storeId, store.id));

  await db.insert(menuItems).values({
    id,
    storeId: store.id,
    categoryId: parsed.data.categoryId,
    title: parsed.data.title,
    tag: parsed.data.tag,
    description: parsed.data.description,
    priceSen: parsed.data.priceSen,
    costSen: parsed.data.costSen ?? null,
    itemType: parsed.data.itemType || 'Retail',
    illustrationKey: 'default-product',
    isAvailable: true,
    weightGrams: 300,
    sortOrder: existing.length,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  });

  if (parsed.data.modifierGroupIds && parsed.data.modifierGroupIds.length > 0) {
    await db.insert(menuItemModifiers).values(
      parsed.data.modifierGroupIds.map((groupId) => ({
        storeId: store.id,
        menuItemId: id,
        groupId,
      }))
    );
  }

  return c.json({ id }, 201);
});

const updateItemSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  tag: z.string().max(40).optional(),
  description: z.string().max(1000).optional(),
  longDescription: z.string().max(10000).nullable().optional(),
  priceSen: z.number().int().min(0).optional(),
  costSen: z.number().int().min(0).nullable().optional(),
  itemType: z.string().max(40).optional(),
  isAvailable: z.boolean().optional(),
  stockQty: z.number().int().min(0).nullable().optional(),
  weightGrams: z.number().int().min(0).optional(),
  categoryId: z.string().min(1).optional(),
  sortOrder: z.number().int().optional(),
  imageUrl: z.string().nullable().optional(),
});

adminCatalogRoutes.patch('/menu/items/:id', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const parsed = updateItemSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid product update' }, 400);
  }

  await db
    .update(menuItems)
    .set({ ...parsed.data, updatedAt: nowIso() })
    .where(and(eq(menuItems.id, id), eq(menuItems.storeId, store.id)));

  return c.json({ ok: true });
});

adminCatalogRoutes.delete('/menu/items/:id', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  const [item] = await db
    .select({ id: menuItems.id, imageUrl: menuItems.imageUrl })
    .from(menuItems)
    .where(and(eq(menuItems.id, id), eq(menuItems.storeId, store.id)))
    .limit(1);

  if (item) {
    const gallery = await db
      .select({ imageUrl: productImages.imageUrl })
      .from(productImages)
      .where(eq(productImages.menuItemId, item.id));

    await db.delete(menuItems).where(eq(menuItems.id, item.id));
    await deleteMediaByUrl(c.env, item.imageUrl);
    for (const g of gallery) {
      await deleteMediaByUrl(c.env, g.imageUrl);
    }
  }

  return c.json({ ok: true });
});

adminCatalogRoutes.put('/menu/items/:id/modifiers', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = z.object({ groupIds: z.array(z.string()) }).safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid modifier groups payload' }, 400);
  }

  await db
    .delete(menuItemModifiers)
    .where(and(eq(menuItemModifiers.menuItemId, id), eq(menuItemModifiers.storeId, store.id)));

  const uniqueGroupIds = [...new Set(parsed.data.groupIds)];
  if (uniqueGroupIds.length > 0) {
    await db.insert(menuItemModifiers).values(
      uniqueGroupIds.map((groupId) => ({
        storeId: store.id,
        menuItemId: id,
        groupId,
      }))
    );
  }

  return c.json({ ok: true });
});

const variantsSchema = z.object({
  variants: z.array(
    z.object({
      id: z.string().optional(),
      label: z.string().trim().min(1).max(120),
      sku: z.string().max(64).nullable().optional(),
      priceSen: z.number().int().min(0),
      isAvailable: z.boolean().default(true),
      stockQty: z.number().int().min(0).nullable().optional(),
      weightGrams: z.number().int().min(0).nullable().optional(),
    })
  ),
});

adminCatalogRoutes.put('/menu/items/:id/variants', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const parsed = variantsSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid variants payload' }, 400);
  }

  await db
    .delete(productVariants)
    .where(and(eq(productVariants.menuItemId, id), eq(productVariants.storeId, store.id)));

  const nextVariants = parsed.data.variants.map((v, idx) => ({
    id: v.id && v.id.trim() ? v.id.trim() : newId('var'),
    storeId: store.id,
    menuItemId: id,
    label: v.label,
    sku: v.sku ?? null,
    priceSen: v.priceSen,
    isAvailable: v.isAvailable,
    stockQty: v.stockQty ?? null,
    weightGrams: v.weightGrams ?? null,
    sortOrder: idx,
  }));

  if (nextVariants.length > 0) {
    await db.insert(productVariants).values(nextVariants);
  }

  return c.json({
    ok: true,
    variants: nextVariants.map(({ storeId: _s, menuItemId: _m, ...rest }) => rest),
  });
});

adminCatalogRoutes.post('/menu/items/:id/image', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  const [item] = await db
    .select({ id: menuItems.id, imageUrl: menuItems.imageUrl })
    .from(menuItems)
    .where(and(eq(menuItems.id, id), eq(menuItems.storeId, store.id)))
    .limit(1);

  if (!item) return c.json({ error: 'Product not found' }, 404);

  const uploaded = await uploadMediaFile(c, 'products');
  if ('error' in uploaded) {
    return c.json({ error: uploaded.error }, uploaded.status);
  }

  await db
    .update(menuItems)
    .set({ imageUrl: uploaded.url, updatedAt: nowIso() })
    .where(eq(menuItems.id, item.id));

  await deleteMediaByUrl(c.env, item.imageUrl);
  return c.json({ ok: true, imageUrl: uploaded.url });
});

adminCatalogRoutes.post('/menu/items/:id/images', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  const [item] = await db
    .select({ id: menuItems.id })
    .from(menuItems)
    .where(and(eq(menuItems.id, id), eq(menuItems.storeId, store.id)))
    .limit(1);

  if (!item) return c.json({ error: 'Product not found' }, 404);

  const uploaded = await uploadMediaFile(c, 'products/gallery');
  if ('error' in uploaded) {
    return c.json({ error: uploaded.error }, uploaded.status);
  }

  const existing = await db
    .select({ id: productImages.id })
    .from(productImages)
    .where(eq(productImages.menuItemId, item.id));

  const imgId = newId('pimg');
  const sortOrder = existing.length;
  await db.insert(productImages).values({
    id: imgId,
    storeId: store.id,
    menuItemId: item.id,
    imageUrl: uploaded.url,
    r2Key: uploaded.key,
    sortOrder,
    createdAt: nowIso(),
  });

  return c.json({ id: imgId, imageUrl: uploaded.url, sortOrder }, 201);
});

adminCatalogRoutes.delete('/menu/items/:id/images/:imageId', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const imageId = c.req.param('imageId');

  const [img] = await db
    .select()
    .from(productImages)
    .where(
      and(
        eq(productImages.id, imageId),
        eq(productImages.menuItemId, id),
        eq(productImages.storeId, store.id)
      )
    )
    .limit(1);

  if (img) {
    await db.delete(productImages).where(eq(productImages.id, img.id));
    await deleteMediaByUrl(c.env, img.imageUrl);
  }

  return c.json({ ok: true });
});

// ---- Modifiers ----

adminCatalogRoutes.get('/modifiers', async (c) => {
  const db = c.get('db');
  const store = c.get('store');

  const [groups, options] = await Promise.all([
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
  ]);

  const optsByGroup = new Map<string, typeof options>();
  for (const o of options) {
    const arr = optsByGroup.get(o.groupId) ?? [];
    arr.push(o);
    optsByGroup.set(o.groupId, arr);
  }

  return c.json({
    groups: groups.map((g) => ({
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
    })),
  });
});

adminCatalogRoutes.post('/modifiers/groups', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const parsed = z
    .object({
      name: z.string().trim().min(1).max(80),
      selectionType: z.enum(['single', 'multiple']).default('single'),
      minSelect: z.number().int().min(0).optional(),
      maxSelect: z.number().int().min(1).optional(),
      sortOrder: z.number().int().optional(),
    })
    .safeParse(await c.req.json().catch(() => null));

  if (!parsed.success) {
    return c.json({ error: 'Invalid modifier group payload' }, 400);
  }

  const id = newId('mg');
  const code = codeify(parsed.data.name, 'group');
  await db.insert(modifierGroups).values({
    id,
    storeId: store.id,
    code,
    name: parsed.data.name,
    selectionType: parsed.data.selectionType,
    minSelect: parsed.data.minSelect ?? 0,
    maxSelect: parsed.data.maxSelect ?? 1,
    sortOrder: parsed.data.sortOrder ?? 0,
  });

  return c.json({ id, code }, 201);
});

adminCatalogRoutes.patch('/modifiers/groups/:id', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const parsed = z
    .object({
      name: z.string().trim().min(1).max(80).optional(),
      selectionType: z.enum(['single', 'multiple']).optional(),
      minSelect: z.number().int().min(0).optional(),
      maxSelect: z.number().int().min(1).optional(),
      sortOrder: z.number().int().optional(),
    })
    .safeParse(await c.req.json().catch(() => null));

  if (!parsed.success) {
    return c.json({ error: 'Invalid modifier group update' }, 400);
  }

  await db
    .update(modifierGroups)
    .set(parsed.data)
    .where(and(eq(modifierGroups.id, id), eq(modifierGroups.storeId, store.id)));

  return c.json({ ok: true });
});

adminCatalogRoutes.post('/modifiers/groups/:id/assign-category', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const groupId = c.req.param('id');
  const parsed = z.object({ categoryId: z.string().min(1) }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'categoryId is required' }, 400);
  }

  const itemsInCat = await db
    .select({ id: menuItems.id })
    .from(menuItems)
    .where(and(eq(menuItems.storeId, store.id), eq(menuItems.categoryId, parsed.data.categoryId)));

  for (const it of itemsInCat) {
    await db
      .insert(menuItemModifiers)
      .values({ storeId: store.id, menuItemId: it.id, groupId })
      .onConflictDoNothing();
  }

  return c.json({ ok: true, assignedCount: itemsInCat.length });
});

adminCatalogRoutes.delete('/modifiers/groups/:id', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  await db
    .delete(modifierGroups)
    .where(and(eq(modifierGroups.id, id), eq(modifierGroups.storeId, store.id)));

  return c.json({ ok: true });
});

adminCatalogRoutes.post('/modifiers/groups/:groupId/options', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const groupId = c.req.param('groupId');
  const parsed = z
    .object({
      label: z.string().trim().min(1).max(80),
      shortLabel: z.string().trim().max(40).optional(),
      priceDeltaSen: z.number().int().default(0),
      isDefault: z.boolean().optional(),
    })
    .safeParse(await c.req.json().catch(() => null));

  if (!parsed.success) {
    return c.json({ error: 'Invalid modifier option payload' }, 400);
  }

  const existing = await db
    .select({ id: modifierOptions.id })
    .from(modifierOptions)
    .where(eq(modifierOptions.groupId, groupId));

  const id = newId('mo');
  await db.insert(modifierOptions).values({
    id,
    storeId: store.id,
    groupId,
    label: parsed.data.label,
    shortLabel: parsed.data.shortLabel?.trim() || parsed.data.label,
    priceDeltaSen: parsed.data.priceDeltaSen,
    isDefault: parsed.data.isDefault ?? false,
    sortOrder: existing.length,
  });

  return c.json({ id }, 201);
});

adminCatalogRoutes.patch('/modifiers/options/:id', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');
  const parsed = z
    .object({
      label: z.string().trim().min(1).max(80).optional(),
      shortLabel: z.string().trim().max(40).optional(),
      priceDeltaSen: z.number().int().optional(),
      isDefault: z.boolean().optional(),
    })
    .safeParse(await c.req.json().catch(() => null));

  if (!parsed.success) {
    return c.json({ error: 'Invalid modifier option update' }, 400);
  }

  await db
    .update(modifierOptions)
    .set(parsed.data)
    .where(and(eq(modifierOptions.id, id), eq(modifierOptions.storeId, store.id)));

  return c.json({ ok: true });
});

adminCatalogRoutes.delete('/modifiers/options/:id', async (c) => {
  const db = c.get('db');
  const store = c.get('store');
  const id = c.req.param('id');

  await db
    .delete(modifierOptions)
    .where(and(eq(modifierOptions.id, id), eq(modifierOptions.storeId, store.id)));

  return c.json({ ok: true });
});
