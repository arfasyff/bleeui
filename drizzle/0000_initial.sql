-- Initial D1 schema for Blee.my multi-tenant storefront & seller admin

CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  theme_id TEXT NOT NULL DEFAULT 'obsidian',
  bg_theme TEXT NOT NULL DEFAULT 'cream',
  hero_style TEXT NOT NULL DEFAULT 'classic',
  hero_image_url TEXT,
  hero_subtitle TEXT,
  live_notice TEXT,
  instagram_url TEXT,
  threads_url TEXT,
  tiktok_url TEXT,
  custom_url TEXT,
  currency TEXT NOT NULL DEFAULT 'RM',
  is_open INTEGER NOT NULL DEFAULT 1,
  show_best_selling INTEGER NOT NULL DEFAULT 1,
  duitnow_qr_url TEXT,
  duitnow_label TEXT,
  pickup_enabled INTEGER NOT NULL DEFAULT 1,
  pickup_instructions TEXT,
  pickup_address TEXT,
  pickup_lat TEXT,
  pickup_lng TEXT,
  pickup_phone TEXT,
  delivery_enabled INTEGER NOT NULL DEFAULT 0,
  delivery_mode TEXT NOT NULL DEFAULT 'self',
  delivery_area_note TEXT,
  self_delivery_fee_sen INTEGER NOT NULL DEFAULT 800,
  postage_enabled INTEGER NOT NULL DEFAULT 1,
  postage_west_sen INTEGER NOT NULL DEFAULT 800,
  postage_east_sen INTEGER NOT NULL DEFAULT 1500,
  postage_west_per_kg_sen INTEGER NOT NULL DEFAULT 300,
  postage_east_per_kg_sen INTEGER NOT NULL DEFAULT 500,
  free_postage_min_sen INTEGER,
  lalamove_enabled INTEGER NOT NULL DEFAULT 0,
  lalamove_env TEXT NOT NULL DEFAULT 'sandbox',
  lalamove_market TEXT NOT NULL DEFAULT 'MY',
  lalamove_service_type TEXT NOT NULL DEFAULT 'MOTORCYCLE',
  lalamove_api_key TEXT,
  lalamove_api_secret TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS store_memberships (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'staff',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS store_memberships_store_user_idx ON store_memberships(store_id, user_id);
CREATE INDEX IF NOT EXISTS store_memberships_store_idx ON store_memberships(store_id);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  label TEXT NOT NULL,
  rail_label TEXT NOT NULL,
  icon_key TEXT NOT NULL DEFAULT 'sparkles',
  banner_image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS categories_store_slug_idx ON categories(store_id, slug);
CREATE INDEX IF NOT EXISTS categories_store_idx ON categories(store_id);

CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  tag TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  long_description TEXT,
  price_sen INTEGER NOT NULL DEFAULT 0,
  cost_sen INTEGER,
  item_type TEXT NOT NULL DEFAULT 'Retail',
  illustration_key TEXT NOT NULL DEFAULT 'default-product',
  image_url TEXT,
  is_available INTEGER NOT NULL DEFAULT 1,
  stock_qty INTEGER,
  weight_grams INTEGER NOT NULL DEFAULT 300,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS menu_items_store_idx ON menu_items(store_id);
CREATE INDEX IF NOT EXISTS menu_items_category_idx ON menu_items(category_id);

CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  r2_key TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS product_images_item_idx ON product_images(menu_item_id);

CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  sku TEXT,
  price_sen INTEGER NOT NULL DEFAULT 0,
  is_available INTEGER NOT NULL DEFAULT 1,
  stock_qty INTEGER,
  weight_grams INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS product_variants_item_idx ON product_variants(menu_item_id);

CREATE TABLE IF NOT EXISTS modifier_groups (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  selection_type TEXT NOT NULL DEFAULT 'single',
  min_select INTEGER NOT NULL DEFAULT 0,
  max_select INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS modifier_groups_store_idx ON modifier_groups(store_id);

CREATE TABLE IF NOT EXISTS modifier_options (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  group_id TEXT NOT NULL REFERENCES modifier_groups(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  short_label TEXT NOT NULL,
  price_delta_sen INTEGER NOT NULL DEFAULT 0,
  is_default INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS modifier_options_group_idx ON modifier_options(group_id);

CREATE TABLE IF NOT EXISTS menu_item_modifiers (
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  group_id TEXT NOT NULL REFERENCES modifier_groups(id) ON DELETE CASCADE,
  PRIMARY KEY (menu_item_id, group_id)
);

CREATE TABLE IF NOT EXISTS vouchers (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  discount_sen INTEGER NOT NULL DEFAULT 0,
  min_spend_sen INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  expires_at TEXT,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS vouchers_store_code_idx ON vouchers(store_id, code);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  queue_number TEXT NOT NULL,
  order_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  payment_method TEXT NOT NULL DEFAULT 'counter',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  payment_proof_url TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  table_or_pickup TEXT,
  fulfillment_type TEXT NOT NULL DEFAULT 'pickup',
  channel TEXT NOT NULL DEFAULT 'online',
  postage_zone TEXT,
  total_weight_grams INTEGER NOT NULL DEFAULT 0,
  courier_name TEXT,
  tracking_number TEXT,
  delivery_address TEXT,
  delivery_notes TEXT,
  delivery_lat TEXT,
  delivery_lng TEXT,
  delivery_fee_sen INTEGER NOT NULL DEFAULT 0,
  lalamove_quotation_id TEXT,
  lalamove_pickup_stop_id TEXT,
  lalamove_dropoff_stop_id TEXT,
  lalamove_order_id TEXT,
  lalamove_status TEXT,
  lalamove_share_link TEXT,
  voucher_code TEXT,
  subtotal_sen INTEGER NOT NULL DEFAULT 0,
  discount_sen INTEGER NOT NULL DEFAULT 0,
  total_sen INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_store_created_idx ON orders(store_id, created_at);
CREATE INDEX IF NOT EXISTS orders_store_queue_idx ON orders(store_id, queue_number);
CREATE INDEX IF NOT EXISTS orders_store_date_idx ON orders(store_id, order_date);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL,
  variant_id TEXT,
  title_snapshot TEXT NOT NULL,
  unit_price_sen INTEGER NOT NULL DEFAULT 0,
  unit_cost_sen INTEGER,
  qty INTEGER NOT NULL DEFAULT 1,
  option_summary TEXT,
  notes TEXT
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

CREATE TABLE IF NOT EXISTS promo_slides (
  id TEXT PRIMARY KEY NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL,
  kicker TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  image_key TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS promo_slides_store_idx ON promo_slides(store_id);
