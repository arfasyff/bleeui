import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
  index,
  primaryKey,
} from 'drizzle-orm/sqlite-core';

export const stores = sqliteTable('stores', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  themeId: text('theme_id').notNull().default('obsidian'),
  bgTheme: text('bg_theme').notNull().default('cream'),
  heroStyle: text('hero_style').notNull().default('classic'),
  storefrontConfig: text('storefront_config'),
  heroImageUrl: text('hero_image_url'),
  heroSubtitle: text('hero_subtitle'),
  liveNotice: text('live_notice'),
  instagramUrl: text('instagram_url'),
  threadsUrl: text('threads_url'),
  tiktokUrl: text('tiktok_url'),
  customUrl: text('custom_url'),
  currency: text('currency').notNull().default('RM'),
  isOpen: integer('is_open', { mode: 'boolean' }).notNull().default(true),
  showBestSelling: integer('show_best_selling', { mode: 'boolean' }).notNull().default(true),
  defaultAdminTab: text('default_admin_tab').notNull().default('pos'),
  partialPaymentEnabled: integer('partial_payment_enabled', { mode: 'boolean' }).notNull().default(false),
  duitnowQrUrl: text('duitnow_qr_url'),
  duitnowLabel: text('duitnow_label'),
  pickupEnabled: integer('pickup_enabled', { mode: 'boolean' }).notNull().default(true),
  pickupInstructions: text('pickup_instructions'),
  pickupAddress: text('pickup_address'),
  pickupLat: text('pickup_lat'),
  pickupLng: text('pickup_lng'),
  pickupPhone: text('pickup_phone'),
  deliveryEnabled: integer('delivery_enabled', { mode: 'boolean' }).notNull().default(false),
  deliveryMode: text('delivery_mode').notNull().default('self'),
  deliveryAreaNote: text('delivery_area_note'),
  selfDeliveryFeeSen: integer('self_delivery_fee_sen').notNull().default(800),
  postageEnabled: integer('postage_enabled', { mode: 'boolean' }).notNull().default(true),
  postageWestSen: integer('postage_west_sen').notNull().default(800),
  postageEastSen: integer('postage_east_sen').notNull().default(1500),
  postageWestPerKgSen: integer('postage_west_per_kg_sen').notNull().default(300),
  postageEastPerKgSen: integer('postage_east_per_kg_sen').notNull().default(500),
  freePostageMinSen: integer('free_postage_min_sen'),
  lalamoveEnabled: integer('lalamove_enabled', { mode: 'boolean' }).notNull().default(false),
  lalamoveEnv: text('lalamove_env').notNull().default('sandbox'),
  lalamoveMarket: text('lalamove_market').notNull().default('MY'),
  lalamoveServiceType: text('lalamove_service_type').notNull().default('MOTORCYCLE'),
  lalamoveApiKey: text('lalamove_api_key'),
  lalamoveApiSecret: text('lalamove_api_secret'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull(),
});

export const storeMemberships = sqliteTable(
  'store_memberships',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').notNull().default('staff'), // owner | manager | staff
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('store_memberships_store_user_idx').on(t.storeId, t.userId),
    index('store_memberships_store_idx').on(t.storeId),
  ]
);

export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)]
);

export const categories = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    label: text('label').notNull(),
    railLabel: text('rail_label').notNull(),
    iconKey: text('icon_key').notNull().default('sparkles'),
    bannerImageUrl: text('banner_image_url'),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('categories_store_slug_idx').on(t.storeId, t.slug),
    index('categories_store_idx').on(t.storeId),
  ]
);

export const menuItems = sqliteTable(
  'menu_items',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    tag: text('tag').notNull().default(''),
    description: text('description').notNull().default(''),
    longDescription: text('long_description'),
    priceSen: integer('price_sen').notNull().default(0),
    costSen: integer('cost_sen'),
    itemType: text('item_type').notNull().default('Retail'),
    illustrationKey: text('illustration_key').notNull().default('default-product'),
    imageUrl: text('image_url'),
    isAvailable: integer('is_available', { mode: 'boolean' }).notNull().default(true),
    stockQty: integer('stock_qty'),
    weightGrams: integer('weight_grams').notNull().default(300),
    sortOrder: integer('sort_order').notNull().default(0),
    isDemo: integer('is_demo', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('menu_items_store_idx').on(t.storeId),
    index('menu_items_category_idx').on(t.categoryId),
  ]
);

export const productImages = sqliteTable(
  'product_images',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    menuItemId: text('menu_item_id')
      .notNull()
      .references(() => menuItems.id, { onDelete: 'cascade' }),
    imageUrl: text('image_url').notNull(),
    r2Key: text('r2_key'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('product_images_item_idx').on(t.menuItemId)]
);

export const productVariants = sqliteTable(
  'product_variants',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    menuItemId: text('menu_item_id')
      .notNull()
      .references(() => menuItems.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    sku: text('sku'),
    priceSen: integer('price_sen').notNull().default(0),
    isAvailable: integer('is_available', { mode: 'boolean' }).notNull().default(true),
    stockQty: integer('stock_qty'),
    weightGrams: integer('weight_grams'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('product_variants_item_idx').on(t.menuItemId)]
);

export const modifierGroups = sqliteTable(
  'modifier_groups',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    name: text('name').notNull(),
    selectionType: text('selection_type').notNull().default('single'), // single | multiple
    minSelect: integer('min_select').notNull().default(0),
    maxSelect: integer('max_select').notNull().default(1),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('modifier_groups_store_idx').on(t.storeId)]
);

export const modifierOptions = sqliteTable(
  'modifier_options',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    groupId: text('group_id')
      .notNull()
      .references(() => modifierGroups.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    shortLabel: text('short_label').notNull(),
    priceDeltaSen: integer('price_delta_sen').notNull().default(0),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('modifier_options_group_idx').on(t.groupId)]
);

export const menuItemModifiers = sqliteTable(
  'menu_item_modifiers',
  {
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    menuItemId: text('menu_item_id')
      .notNull()
      .references(() => menuItems.id, { onDelete: 'cascade' }),
    groupId: text('group_id')
      .notNull()
      .references(() => modifierGroups.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.menuItemId, t.groupId] })]
);

export const vouchers = sqliteTable(
  'vouchers',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle').notNull().default(''),
    discountSen: integer('discount_sen').notNull().default(0),
    minSpendSen: integer('min_spend_sen').notNull().default(0),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    expiresAt: text('expires_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('vouchers_store_code_idx').on(t.storeId, t.code)]
);

export const orders = sqliteTable(
  'orders',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    queueNumber: text('queue_number').notNull(),
    orderDate: text('order_date').notNull(), // YYYY-MM-DD in store timezone
    status: text('status').notNull().default('pending'), // pending | preparing | ready | completed | cancelled
    paymentMethod: text('payment_method').notNull().default('counter'), // counter | duitnow_qr
    paymentStatus: text('payment_status').notNull().default('unpaid'), // unpaid | pending_verification | paid
    paymentProofUrl: text('payment_proof_url'),
    customerName: text('customer_name'),
    customerPhone: text('customer_phone'),
    tableOrPickup: text('table_or_pickup'),
    fulfillmentType: text('fulfillment_type').notNull().default('pickup'), // pickup | delivery | postage
    channel: text('channel').notNull().default('online'), // online | pos
    postageZone: text('postage_zone'), // west | east | null
    totalWeightGrams: integer('total_weight_grams').notNull().default(0),
    courierName: text('courier_name'),
    trackingNumber: text('tracking_number'),
    deliveryAddress: text('delivery_address'),
    deliveryNotes: text('delivery_notes'),
    deliveryLat: text('delivery_lat'),
    deliveryLng: text('delivery_lng'),
    deliveryFeeSen: integer('delivery_fee_sen').notNull().default(0),
    lalamoveQuotationId: text('lalamove_quotation_id'),
    lalamovePickupStopId: text('lalamove_pickup_stop_id'),
    lalamoveDropoffStopId: text('lalamove_dropoff_stop_id'),
    lalamoveOrderId: text('lalamove_order_id'),
    lalamoveStatus: text('lalamove_status'),
    lalamoveShareLink: text('lalamove_share_link'),
    voucherCode: text('voucher_code'),
    subtotalSen: integer('subtotal_sen').notNull().default(0),
    discountSen: integer('discount_sen').notNull().default(0),
    totalSen: integer('total_sen').notNull().default(0),
    paidSen: integer('paid_sen').notNull().default(0),
    notes: text('notes'),
    isDemo: integer('is_demo', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('orders_store_created_idx').on(t.storeId, t.createdAt),
    index('orders_store_queue_idx').on(t.storeId, t.queueNumber),
    index('orders_store_date_idx').on(t.storeId, t.orderDate),
  ]
);

export const orderItems = sqliteTable(
  'order_items',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    menuItemId: text('menu_item_id').notNull(),
    variantId: text('variant_id'),
    titleSnapshot: text('title_snapshot').notNull(),
    unitPriceSen: integer('unit_price_sen').notNull().default(0),
    unitCostSen: integer('unit_cost_sen'),
    qty: integer('qty').notNull().default(1),
    optionSummary: text('option_summary'),
    notes: text('notes'),
  },
  (t) => [index('order_items_order_idx').on(t.orderId)]
);

export const promoSlides = sqliteTable(
  'promo_slides',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    categoryId: text('category_id').notNull(),
    kicker: text('kicker').notNull().default(''),
    title: text('title').notNull(),
    subtitle: text('subtitle').notNull().default(''),
    imageUrl: text('image_url'),
    imageKey: text('image_key'),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  },
  (t) => [index('promo_slides_store_idx').on(t.storeId)]
);

export const platformAdmins = sqliteTable('platform_admins', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull(),
});

export const platformSessions = sqliteTable(
  'platform_sessions',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    adminId: text('admin_id')
      .notNull()
      .references(() => platformAdmins.id, { onDelete: 'cascade' }),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('platform_sessions_admin_idx').on(t.adminId)]
);

export type StoreRow = typeof stores.$inferSelect;
export type UserRow = typeof users.$inferSelect;
export type MembershipRow = typeof storeMemberships.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type MenuItemRow = typeof menuItems.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
