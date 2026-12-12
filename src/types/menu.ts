import type { StorefrontConfig } from './storefrontConfig';

export type CategoryId =
  | 'best-selling'
  | 'new-arrivals'
  | 'apparel'
  | 'beauty'
  | 'gifts'
  | 'accessories'
  | 'home'
  | (string & {});

export type IllustrationType =
  | 'linen-shirt'
  | 'canvas-tote'
  | 'skincare-serum'
  | 'botanical-cream'
  | 'scented-candle'
  | 'gift-hamper'
  | 'insulated-tumbler'
  | 'leather-cardholder'
  | 'wireless-earbuds'
  | 'classic-watch'
  | 'ceramic-vase'
  | 'default-product'
  | (string & {});

export type MenuItemType = string;
export type PaymentMethod = 'counter' | 'duitnow_qr';

export type HeroStyle = 'classic' | 'centered' | 'card' | 'compact';
export type BackgroundThemeId = 'white' | 'cream' | 'stone' | 'sage' | 'blush';

export interface StoreInfo {
  id: string;
  slug: string;
  name: string;
  themeId: string;
  bgTheme?: BackgroundThemeId;
  heroStyle?: HeroStyle;
  storefrontConfig?: Partial<StorefrontConfig> | null;
  heroImageUrl?: string | null;
  heroSubtitle?: string | null;
  liveNotice?: string | null;
  instagramUrl?: string | null;
  threadsUrl?: string | null;
  tiktokUrl?: string | null;
  customUrl?: string | null;
  currency: string;
  isOpen: boolean;
  showBestSelling?: boolean;
  defaultAdminTab?: 'pos' | 'orders';
  partialPaymentEnabled?: boolean;
  duitnowQrUrl: string | null;
  duitnowLabel: string | null;
  pickupEnabled?: boolean;
  pickupAddress?: string | null;
  pickupLat?: string | null;
  pickupLng?: string | null;
  pickupInstructions?: string | null;
  deliveryEnabled?: boolean;
  deliveryMode?: 'self' | 'runner_manual' | 'lalamove';
  deliveryAreaNote?: string | null;
  selfDeliveryFeeSen?: number;
  lalamoveEnabled?: boolean;
  postageEnabled?: boolean;
  postageWestSen?: number;
  postageEastSen?: number;
  postageWestPerKgSen?: number;
  postageEastPerKgSen?: number;
  freePostageMinSen?: number | null;
  pickupPhone?: string | null;
}

export interface ModifierOption {
  id: string;
  label: string;
  shortLabel: string;
  priceDeltaSen: number;
  isDefault: boolean;
}

export interface ModifierGroup {
  id: string;
  code: string;
  name: string;
  selectionType: 'single' | 'multiple';
  minSelect: number;
  maxSelect: number;
  options: ModifierOption[];
}

export interface ProductVariant {
  id: string;
  label: string;
  sku?: string | null;
  priceSen: number;
  isAvailable: boolean;
  stockQty?: number | null;
  weightGrams?: number | null;
  sortOrder?: number;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  tag: string;
  title: string;
  price: number;
  priceSen?: number;
  displayPrice: string | null;
  illustration: IllustrationType;
  imageUrl?: string | null;
  images?: ProductImage[];
  description: string;
  longDescription?: string | null;
  itemType?: MenuItemType;
  stockQty?: number | null;
  weightGrams?: number;
  modifierGroupIds?: string[];
  variants?: ProductVariant[];
}

export interface MenuCategory {
  id: CategoryId;
  dbId?: string;
  label: string;
  railLabel: string;
  iconKey?: string;
  bannerImageUrl?: string | null;
  items: MenuItem[];
}

export interface CartItem {
  uid: string;
  id: string;
  variantId?: string;
  title: string;
  price: number;
  itemType?: MenuItemType;
  modifierOptionIds?: string[];
  optionSummary?: string;
  temp?: 'Iced' | 'Hot';
  size?: 'Regular' | 'Large';
  sweetness?: 'Less (50%)' | 'Normal (100%)' | 'Extra (120%)';
  milk?: 'Fresh Milk' | 'Oat Milk' | 'Soy Milk';
  notes?: string;
  qty: number;
  weightGrams?: number;
  illustration: IllustrationType;
  imageUrl?: string | null;
}

export interface Voucher {
  code: string;
  title: string;
  subtitle: string;
  discount: number;
  minSpend: number;
  expiry?: string;
}

export interface PlacedOrder {
  id: string;
  queueNumber: string;
  status: string;
  fulfillmentType?: 'pickup' | 'delivery' | 'postage';
  postageZone?: 'west' | 'east' | null;
  totalWeightGrams?: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'unpaid' | 'pending_verification' | 'partial' | 'paid';
  subtotalSen: number;
  discountSen: number;
  deliveryFeeSen?: number;
  totalSen: number;
  currency: string;
  duitnowQrUrl: string | null;
  duitnowLabel: string | null;
  createdAt: string;
}
