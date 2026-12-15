import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Link2,
  QrCode,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Truck,
  X,
} from 'lucide-react';
import { adminApi } from './admin/adminApi';
import {
  CategoryIcon,
  ProductIllustration,
} from './components/illustrations/MenuIllustrations';
import { CartDrawer } from './components/modals/CartDrawer';
import { OrderTrackerModal } from './components/modals/OrderTrackerModal';
import { ProductSheet } from './components/modals/ProductSheet';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StorefrontCustomizer } from './components/StorefrontCustomizer';
import { StorefrontHeader } from './components/StorefrontHeader';
import { StorefrontProductCard } from './components/StorefrontProductCard';
import { StoreHero } from './components/StoreHero';
import { fetchStorefront } from './lib/api';
import { getAdminHref, getPathStoreSlug } from './lib/tenantContext';
import { buildWhatsAppUrl } from './lib/whatsapp';
import type {
  CartItem,
  CategoryId,
  MenuCategory,
  MenuItem,
  ModifierGroup,
  PlacedOrder,
  StoreInfo,
} from './types/menu';
import {
  DEFAULT_STOREFRONT_CONFIG,
  getContrastInk,
  getEffectivePrimaryHex,
  mergeStorefrontConfig,
  resolveStorefrontCssVars,
  type StorefrontConfig,
} from './types/storefrontConfig';

function normalizeSocialUrl(
  raw: string | null | undefined,
  kind: 'instagram' | 'threads' | 'tiktok' | 'custom'
): string | null {
  const val = raw?.trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val)) return val;
  const cleanHandle = val.replace(/^@+/, '').replace(/^\/+/, '');
  if (!cleanHandle) return null;
  if (kind === 'instagram') return `https://instagram.com/${cleanHandle}`;
  if (kind === 'threads') return `https://www.threads.net/@${cleanHandle}`;
  if (kind === 'tiktok') return `https://www.tiktok.com/@${cleanHandle}`;
  return `https://${val}`;
}

function getCustomLinkLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, '');
    return host.length > 18 ? 'Website' : host;
  } catch {
    return 'Website';
  }
}

const InstagramIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const ThreadsIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M19 12a7 7 0 1 0-3.2 5.9" />
    <path d="M15.2 12a3.2 3.2 0 1 1-3.2-3.2c1.8 0 3.2 1.2 3.2 3.2v1.2a2.1 2.1 0 0 0 4.2 0V12" />
  </svg>
);

const TikTokIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
);

const TENANT_STORAGE_SCOPE = getPathStoreSlug() || window.location.host;
const CART_STORAGE_KEY = `order_pwa_cart_v1_${TENANT_STORAGE_SCOPE}`;
const STOREFRONT_CACHE_KEY = `order_pwa_storefront_v1_${TENANT_STORAGE_SCOPE}`;
const RECENT_ORDER_KEY = `bleemy_recent_order_v1_${TENANT_STORAGE_SCOPE}`;
const CUSTOM_CONFIG_CACHE_KEY = `bleemy_storefront_config_v1_${TENANT_STORAGE_SCOPE}`;

function loadRecentOrderRef(): string | null {
  try {
    const raw = localStorage.getItem(RECENT_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { queueNumber?: string; savedAt?: number };
    if (parsed.queueNumber && (!parsed.savedAt || Date.now() - parsed.savedAt < 7 * 86400 * 1000)) {
      return parsed.queueNumber;
    }
    return null;
  } catch {
    return null;
  }
}

function loadInitialStoreInfo(): StoreInfo | null {
  try {
    const cached = localStorage.getItem(STOREFRONT_CACHE_KEY);
    if (!cached) return null;
    const parsed = JSON.parse(cached) as { store?: StoreInfo };
    return parsed.store ?? null;
  } catch {
    return null;
  }
}

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialConfig(): StorefrontConfig {
  try {
    const cached = localStorage.getItem(CUSTOM_CONFIG_CACHE_KEY);
    if (cached) {
      return mergeStorefrontConfig(JSON.parse(cached) as Partial<StorefrontConfig>);
    }
  } catch {
    // Ignore storage errors
  }
  const initialStore = loadInitialStoreInfo();
  return mergeStorefrontConfig(initialStore?.storefrontConfig, {
    themeId: initialStore?.themeId,
    bgTheme: initialStore?.bgTheme,
  });
}

export default function App() {
  // Storefront data (live from Worker API / preview mock with offline cache)
  const [categories, setCategories] = useState<MenuCategory[]>(() => {
    try {
      const cached = localStorage.getItem(STOREFRONT_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { categories?: MenuCategory[] };
        if (Array.isArray(parsed.categories)) {
          return parsed.categories;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [storefrontLoaded, setStorefrontLoaded] = useState(false);
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(loadInitialStoreInfo);
  const [modifiers, setModifiers] = useState<ModifierGroup[]>([]);

  // Customizable Storefront Configuration & Visual Studio State (Admin-only)
  const [config, setConfig] = useState<StorefrontConfig>(loadInitialConfig);
  const [savedConfigSnapshot, setSavedConfigSnapshot] = useState<string>(() =>
    JSON.stringify(loadInitialConfig())
  );
  const [canCustomize, setCanCustomize] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [savingConfig, setSavingConfig] = useState(false);
  const [savedConfigToast, setSavedConfigToast] = useState(false);

  // Only allow logged-in store owners/managers to access the live customizer
  useEffect(() => {
    let cancelled = false;
    adminApi
      .getAuthStatus()
      .then((res) => {
        if (cancelled) return;
        const allowed =
          Boolean(res.user) && (res.user?.role === 'owner' || res.user?.role === 'manager');
        setCanCustomize(allowed);
        if (allowed) {
          try {
            if (new URLSearchParams(window.location.search).get('customize') === '1') {
              setIsCustomizerOpen(true);
            }
          } catch {
            // Ignore URL errors
          }
        }
      })
      .catch(() => {
        if (!cancelled) setCanCustomize(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Navigation State
  const [activeCategoryId, setActiveCategoryId] = useState<CategoryId>(
    () => categories[0]?.id ?? 'new-arrivals'
  );

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Buyer Live Order Tracker
  const [recentOrderRef, setRecentOrderRef] = useState<string | null>(loadRecentOrderRef);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);

  // Product Popup State
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null);
  const deepLinkHandled = useRef(false);

  // Cart / On-Demand Order Drawer State (Hidden by default)
  const [cartItems, setCartItems] = useState<CartItem[]>(loadInitialCart);
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showFirstAddInfo, setShowFirstAddInfo] = useState(false);
  const hasShownFirstAddRef = useRef(cartItems.length > 0);
  const [showOrderInfoBubble, setShowOrderInfoBubble] = useState<boolean>(() => {
    try {
      return (
        sessionStorage.getItem(`bleemy_order_info_closed_${TENANT_STORAGE_SCOPE}`) !== '1'
      );
    } catch {
      return true;
    }
  });

  const handleDismissOrderInfoBubble = () => {
    setShowOrderInfoBubble(false);
    try {
      sessionStorage.setItem(`bleemy_order_info_closed_${TENANT_STORAGE_SCOPE}`, '1');
    } catch {
      // Ignore storage errors
    }
  };

  // Scroll & Category Sync Refs
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const railSentinelRef = useRef<HTMLDivElement | null>(null);
  const catalogStartRef = useRef<HTMLDivElement | null>(null);
  const categoryBtnRefs = useRef<Partial<Record<CategoryId, HTMLButtonElement | null>>>({});
  const sectionRefs = useRef<Partial<Record<CategoryId, HTMLElement | null>>>({});
  const isProgrammaticScroll = useRef(false);
  const scrollTimerRef = useRef<number | null>(null);
  const [isRailDocked, setIsRailDocked] = useState(false);

  const [copiedUrl, setCopiedUrl] = useState(false);

  // Fetch Storefront Data
  useEffect(() => {
    let cancelled = false;
    fetchStorefront()
      .then((data) => {
        if (cancelled) return;
        setStoreInfo(data.store);
        setCategories(data.categories);
        setStorefrontLoaded(true);
        if (data.categories.length > 0) {
          setActiveCategoryId((prev) =>
            data.categories.some((c) => c.id === prev) ? prev : data.categories[0].id
          );
        }
        setModifiers(data.modifiers);

        const resolvedConfig = mergeStorefrontConfig(data.store.storefrontConfig, {
          themeId: data.store.themeId,
          bgTheme: data.store.bgTheme,
        });
        setConfig(resolvedConfig);
        setSavedConfigSnapshot(JSON.stringify(resolvedConfig));

        try {
          localStorage.setItem(STOREFRONT_CACHE_KEY, JSON.stringify(data));
          localStorage.setItem(CUSTOM_CONFIG_CACHE_KEY, JSON.stringify(resolvedConfig));
        } catch {
          // Ignore quota errors
        }
      })
      .catch(() => {
        // Offline fallback: keep cached data
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Compute CSS variables from StorefrontConfig
  const themeStyle = useMemo(() => resolveStorefrontCssVars(config), [config]);

  // Light-surface override specifically for CartDrawer & OrderTrackerModal so forms always stay crisp white
  const lightModalStyle = useMemo<React.CSSProperties>(() => {
    const primary = getEffectivePrimaryHex(config);
    const safePrimary = getContrastInk(primary) === '#111111' ? '#18181B' : primary;
    return {
      '--theme-page': '#FFFFFF',
      '--theme-rail': '#F7F7F8',
      '--theme-rail-hover': '#EFEFF1',
      '--theme-card': '#FFFFFF',
      '--theme-card-hover': '#FAFAFA',
      '--theme-tint': '#F4F4F5',
      '--theme-tint-hover': '#E4E4E7',
      '--theme-border': '#E4E4E7',
      '--theme-border-strong': '#D4D4D8',
      '--theme-divider': '#E4E4E7',
      '--theme-primary': safePrimary,
      '--theme-primary-hover': safePrimary,
      '--theme-primary-ink': '#FFFFFF',
      '--theme-ink': '#18181B',
      '--theme-muted': '#52525B',
      '--theme-subtle': '#71717A',
    } as React.CSSProperties;
  }, [config]);

  // Sync meta theme-color & document title
  useEffect(() => {
    const primaryHex = getEffectivePrimaryHex(config);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', primaryHex);
    }
  }, [config]);

  useEffect(() => {
    if (storeInfo?.name) {
      document.title = storeInfo.name;
    }
  }, [storeInfo?.name]);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [searchOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
    if (cartItems.length === 0) {
      setShowFirstAddInfo(false);
    }
  }, [cartItems]);

  // Deep-link ?product=<id>
  useEffect(() => {
    if (deepLinkHandled.current || categories.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const productId = params.get('product');
    if (!productId) {
      deepLinkHandled.current = true;
      return;
    }
    for (const cat of categories) {
      const found = cat.items.find((it) => it.id === productId);
      if (found) {
        setSelectedProduct(found);
        deepLinkHandled.current = true;
        return;
      }
    }
  }, [categories]);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      if (!params.get('product')) {
        setSelectedProduct(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeProductModal();
        setIsCartOpen(false);
        setIsTrackerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const activeBtn = categoryBtnRefs.current[activeCategoryId];
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeCategoryId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const saveRecentOrderRef = (queueNumber: string) => {
    setRecentOrderRef(queueNumber);
    try {
      localStorage.setItem(
        RECENT_ORDER_KEY,
        JSON.stringify({ queueNumber, savedAt: Date.now() })
      );
    } catch {
      // Ignore quota errors
    }
  };

  const handleOrderPlaced = (order: PlacedOrder) => {
    saveRecentOrderRef(order.queueNumber);
  };

  const openProductModal = (item: MenuItem) => {
    setSelectedProduct(item);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('product') !== item.id) {
        url.searchParams.set('product', item.id);
        window.history.pushState({ productId: item.id }, '', url.toString());
      }
    } catch {
      // Ignore history API errors
    }
  };

  const closeProductModal = () => {
    setSelectedProduct(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('product')) {
        url.searchParams.delete('product');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // Ignore history API errors
    }
  };

  const handleSaveConfig = async () => {
    if (!canCustomize) return;
    setSavingConfig(true);
    try {
      await adminApi.updateSettings({
        storefrontConfig: config,
        ...(config.theme.paletteId !== 'custom' ? { themeId: config.theme.paletteId } : {}),
        ...(config.theme.surfaceMode !== 'charcoal' ? { bgTheme: config.theme.surfaceMode } : {}),
      });
      try {
        localStorage.setItem(CUSTOM_CONFIG_CACHE_KEY, JSON.stringify(config));
      } catch {
        // Ignore storage errors
      }
      setSavedConfigSnapshot(JSON.stringify(config));
      setSavedConfigToast(true);
      showToast('Storefront customization saved');
      window.setTimeout(() => setSavedConfigToast(false), 2000);
    } catch {
      showToast('Failed to save customization. Please sign in to admin.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetConfig = () => {
    setConfig(DEFAULT_STOREFRONT_CONFIG);
    try {
      localStorage.setItem(CUSTOM_CONFIG_CACHE_KEY, JSON.stringify(DEFAULT_STOREFRONT_CONFIG));
    } catch {
      // Ignore storage errors
    }
    showToast('Reset to default storefront style');
  };

  const handlePreviewProductPopup = () => {
    const firstItem = categories.flatMap((c) => c.items)[0];
    if (firstItem) {
      openProductModal(firstItem);
    } else {
      showToast('Add a product to preview the popup');
    }
  };

  const storeDisplayUrl = useMemo(() => {
    const host = typeof window !== 'undefined' ? window.location.host : '';
    const isRealDomain =
      Boolean(host) &&
      !host.includes('localhost') &&
      !host.includes('127.0.0.1') &&
      !host.endsWith('.run.app') &&
      host !== 'blee.my' &&
      host !== 'www.blee.my';
    return isRealDomain ? host : `${storeInfo?.slug?.trim() || 'atelier-kl'}.blee.my`;
  }, [storeInfo?.slug]);

  const handleCopyStoreUrl = async () => {
    const fullUrl = `https://${storeDisplayUrl}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
      }
      setCopiedUrl(true);
      showToast(`${storeDisplayUrl} copied`);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      showToast(storeDisplayUrl);
    }
  };

  const handleShareStore = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    const title = storeInfo?.name || 'Store';
    try {
      if (navigator.share) {
        await navigator.share({ title, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      showToast('Store link copied');
    } catch {
      // User cancelled share
    }
  };

  const scrollToElement = (el: HTMLElement | null) => {
    const container = scrollContainerRef.current;
    if (!container || !el) return;
    isProgrammaticScroll.current = true;
    const containerRect = container.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const topOffset = Math.max(0, container.scrollTop + (elRect.top - containerRect.top) - 68);
    container.scrollTo({ top: topOffset, behavior: 'smooth' });
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      isProgrammaticScroll.current = false;
    }, 450);
  };

  const handleCategoryClick = (categoryId: CategoryId) => {
    setActiveCategoryId(categoryId);
    scrollToElement(sectionRefs.current[categoryId] ?? null);
  };

  const handleExploreCatalog = () => {
    scrollToElement(catalogStartRef.current);
  };

  const syncRailDockedState = () => {
    const container = scrollContainerRef.current;
    const sentinel = railSentinelRef.current;
    if (!container || !sentinel) {
      setIsRailDocked(false);
      return;
    }
    const docked = sentinel.getBoundingClientRect().top <= container.getBoundingClientRect().top + 1;
    setIsRailDocked((prev) => (prev === docked ? prev : docked));
  };

  useEffect(() => {
    const frame = window.requestAnimationFrame(syncRailDockedState);
    window.addEventListener('resize', syncRailDockedState);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', syncRailDockedState);
    };
  }, [
    config.header.style,
    config.hero.layout,
    config.hero.height,
    config.hero.showCover,
    searchQuery,
    isCustomizerOpen,
    previewViewport,
  ]);

  const handleFeedScroll = () => {
    syncRailDockedState();
    const container = scrollContainerRef.current;
    if (!container || isProgrammaticScroll.current) return;
    const containerTop = container.getBoundingClientRect().top + 110;
    for (let i = categories.length - 1; i >= 0; i--) {
      const cat = categories[i];
      const el = sectionRefs.current[cat.id];
      if (el && el.getBoundingClientRect().top <= containerTop) {
        if (activeCategoryId !== cat.id) {
          setActiveCategoryId(cat.id);
        }
        break;
      }
    }
  };

  const itemsById = useMemo(() => {
    const map: Record<string, MenuItem> = {};
    for (const cat of categories) {
      for (const it of cat.items) {
        map[it.id] = it;
      }
    }
    return map;
  }, [categories]);

  const itemCountsById = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of cartItems) {
      counts[item.id] = (counts[item.id] ?? 0) + item.qty;
    }
    return counts;
  }, [cartItems]);

  const handleAddToBag = (newItem: Omit<CartItem, 'uid'>) => {
    if (!hasShownFirstAddRef.current && cartItems.length === 0) {
      hasShownFirstAddRef.current = true;
      setShowFirstAddInfo(true);
    }
    setCartItems((prev) => [
      ...prev,
      {
        ...newItem,
        uid: `${newItem.id}-${Date.now()}`,
      },
    ]);
    closeProductModal();
    showToast(`Added ${newItem.title} to bag`);
  };

  const updateCartItemQty = (uid: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.uid !== uid) return item;
          let nextQty = item.qty + delta;
          if (delta > 0) {
            const catalogItem = itemsById[item.id];
            const variant = item.variantId
              ? catalogItem?.variants?.find((v) => v.id === item.variantId)
              : null;
            const maxStock = variant ? variant.stockQty : catalogItem?.stockQty;
            if (maxStock !== null && maxStock !== undefined && nextQty > maxStock) {
              showToast(`Only ${maxStock} left in stock`);
              nextQty = maxStock;
            }
          }
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const handleQuickAdd = (item: MenuItem) => {
    if (storeInfo?.isOpen === false) {
      showToast('Store is currently closed');
      return;
    }
    const currentInBag = itemCountsById[item.id] ?? 0;
    if (
      item.stockQty !== null &&
      item.stockQty !== undefined &&
      currentInBag + 1 > item.stockQty
    ) {
      showToast(`Only ${item.stockQty} left in stock`);
      return;
    }
    if (!hasShownFirstAddRef.current && cartItems.length === 0) {
      hasShownFirstAddRef.current = true;
      setShowFirstAddInfo(true);
    }
    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (c) =>
          c.id === item.id &&
          !c.variantId &&
          (!c.modifierOptionIds || c.modifierOptionIds.length === 0) &&
          !c.notes
      );
      if (existingIdx >= 0) {
        return prev.map((c, idx) =>
          idx === existingIdx ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [
        ...prev,
        {
          uid: `${item.id}-${Date.now()}`,
          id: item.id,
          title: item.title,
          price: item.price,
          itemType: item.itemType,
          qty: 1,
          weightGrams: item.weightGrams ?? 0,
          illustration: item.illustration,
          imageUrl: item.imageUrl ?? null,
        },
      ];
    });
    showToast(`Added ${item.title} to bag`);
  };

  const handleQuickDecrement = (item: MenuItem) => {
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (c) =>
          c.id === item.id &&
          !c.variantId &&
          (!c.modifierOptionIds || c.modifierOptionIds.length === 0) &&
          !c.notes
      );
      if (idx < 0) return prev;
      return prev
        .map((c, i) => (i === idx ? { ...c, qty: c.qty - 1 } : c))
        .filter((c) => c.qty > 0);
    });
  };

  const totalBagCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems]
  );

  const bagSubtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cartItems]
  );

  const currency = storeInfo?.currency || 'RM';
  const freePostageMin =
    storeInfo?.postageEnabled && storeInfo.freePostageMinSen && storeInfo.freePostageMinSen > 0
      ? storeInfo.freePostageMinSen / 100
      : null;
  const remainingForFreePostage =
    freePostageMin !== null ? Math.max(0, freePostageMin - bagSubtotal) : null;

  const fulfillmentSummary = useMemo(() => {
    const methods: string[] = [];
    if (storeInfo?.pickupEnabled ?? true) methods.push('Pickup');
    if (storeInfo?.deliveryEnabled) methods.push('Delivery');
    if (storeInfo?.postageEnabled) methods.push('Postage');
    return methods.length > 0 ? methods.join(' · ') : 'Pickup & Delivery';
  }, [storeInfo?.pickupEnabled, storeInfo?.deliveryEnabled, storeInfo?.postageEnabled]);

  const paymentExplainer = useMemo(() => {
    const parts = ['DuitNow QR & bank transfer'];
    if (storeInfo?.pickupEnabled ?? true) parts.push('pay on pickup');
    if (storeInfo?.partialPaymentEnabled) parts.push('deposit option');
    return parts.join(' · ');
  }, [storeInfo?.pickupEnabled, storeInfo?.partialPaymentEnabled]);

  const fulfillmentExplainer = useMemo(() => {
    const parts: string[] = [];
    if (storeInfo?.pickupEnabled ?? true) parts.push('Self-pickup');
    if (storeInfo?.deliveryEnabled) parts.push('local delivery');
    if (storeInfo?.postageEnabled) parts.push('nationwide postage');
    const base = parts.length > 0 ? parts.join(', ') : 'Self-pickup & delivery';
    return freePostageMin !== null
      ? `${base} · Free postage ${currency} ${freePostageMin.toFixed(0)}+`
      : base;
  }, [
    storeInfo?.pickupEnabled,
    storeInfo?.deliveryEnabled,
    storeInfo?.postageEnabled,
    freePostageMin,
    currency,
  ]);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleCategories = useMemo(() => {
    if (!normalizedSearch) return categories;
    return categories
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          const inTitle = item.title.toLowerCase().includes(normalizedSearch);
          const inTag = item.tag?.toLowerCase().includes(normalizedSearch);
          const inDesc = item.description?.toLowerCase().includes(normalizedSearch);
          const inVariants = (item.variants ?? []).some((v) =>
            v.label.toLowerCase().includes(normalizedSearch)
          );
          return inTitle || inTag || inDesc || inVariants;
        }),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [categories, normalizedSearch]);

  const searchResultCount = useMemo(
    () => visibleCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [visibleCategories]
  );

  const bagThumbnails = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      id: string;
      title: string;
      imageUrl?: string | null;
      illustration: MenuItem['illustration'];
    }> = [];
    for (const ci of cartItems) {
      if (seen.has(ci.id)) continue;
      seen.add(ci.id);
      const catalogItem = itemsById[ci.id];
      list.push({
        id: ci.id,
        title: ci.title,
        imageUrl: catalogItem?.imageUrl ?? null,
        illustration: catalogItem?.illustration ?? ci.illustration,
      });
    }
    return list;
  }, [cartItems, itemsById]);

  const socialLinks = useMemo(() => {
    const links: Array<{ id: string; href: string; label: string; icon: React.ReactNode }> = [];
    const igHref = normalizeSocialUrl(storeInfo?.instagramUrl, 'instagram');
    if (igHref) {
      links.push({
        id: 'instagram',
        href: igHref,
        label: 'Instagram',
        icon: <InstagramIcon className="w-3.5 h-3.5 shrink-0" />,
      });
    }
    const threadsHref = normalizeSocialUrl(storeInfo?.threadsUrl, 'threads');
    if (threadsHref) {
      links.push({
        id: 'threads',
        href: threadsHref,
        label: 'Threads',
        icon: <ThreadsIcon className="w-3.5 h-3.5 shrink-0" />,
      });
    }
    const tiktokHref = normalizeSocialUrl(storeInfo?.tiktokUrl, 'tiktok');
    if (tiktokHref) {
      links.push({
        id: 'tiktok',
        href: tiktokHref,
        label: 'TikTok',
        icon: <TikTokIcon className="w-3.5 h-3.5 shrink-0" />,
      });
    }
    const customHref = normalizeSocialUrl(storeInfo?.customUrl, 'custom');
    if (customHref) {
      links.push({
        id: 'custom',
        href: customHref,
        label: getCustomLinkLabel(customHref),
        icon: <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }
    return links;
  }, [storeInfo?.instagramUrl, storeInfo?.threadsUrl, storeInfo?.tiktokUrl, storeInfo?.customUrl]);

  const whatsappHref = useMemo(() => {
    const storeName = storeInfo?.name?.trim() || 'there';
    return buildWhatsAppUrl(
      `Hi ${storeName}, I'd like to ask about your products.`,
      storeInfo?.pickupPhone
    );
  }, [storeInfo?.name, storeInfo?.pickupPhone]);

  const isMobileFrame = isCustomizerOpen && previewViewport === 'mobile';
  const hasUnsavedChanges = JSON.stringify(config) !== savedConfigSnapshot;

  // Dynamic Grid Classes based on Product Card Config & Preview Frame
  const productGridClass = useMemo(() => {
    if (config.productCard.layout === 'list') {
      return isMobileFrame
        ? 'grid grid-cols-1 gap-3'
        : 'grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5';
    }
    if (config.productCard.layout === 'compact') {
      return isMobileFrame
        ? 'grid grid-cols-1 gap-2.5'
        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3';
    }
    const mobileCols = config.productCard.columnsMobile === 1 ? 'grid-cols-1' : 'grid-cols-2';
    if (isMobileFrame) {
      return config.productCard.columnsMobile === 1
        ? 'grid grid-cols-1 gap-y-6'
        : 'grid grid-cols-2 gap-x-3.5 gap-y-5';
    }
    if (config.productCard.layout === 'lookbook') {
      return config.productCard.columnsDesktop === 4
        ? `grid ${mobileCols} sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-7 sm:gap-y-9`
        : `grid ${mobileCols} sm:grid-cols-2 lg:grid-cols-3 gap-x-4 sm:gap-x-7 gap-y-7 sm:gap-y-10`;
    }
    return config.productCard.columnsDesktop === 4
      ? `grid ${mobileCols} sm:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-7 sm:gap-y-9`
      : `grid ${mobileCols} sm:grid-cols-2 lg:grid-cols-3 gap-x-4 sm:gap-x-7 gap-y-7 sm:gap-y-10`;
  }, [
    config.productCard.layout,
    config.productCard.columnsDesktop,
    config.productCard.columnsMobile,
    isMobileFrame,
  ]);

  return (
    <div className="w-full h-dvh flex overflow-hidden bg-[#ECEEF1] font-sans antialiased">
      {/* Live Visual Customizer Studio Drawer (Admin-only) */}
      {canCustomize && isCustomizerOpen && (
        <StorefrontCustomizer
          config={config}
          previewViewport={previewViewport}
          saving={savingConfig}
          saved={savedConfigToast}
          hasUnsavedChanges={hasUnsavedChanges}
          onChange={setConfig}
          onPreviewViewportChange={setPreviewViewport}
          onPreviewProductPopup={handlePreviewProductPopup}
          onSave={handleSaveConfig}
          onReset={handleResetConfig}
          onClose={() => {
            setIsCustomizerOpen(false);
            setPreviewViewport('desktop');
          }}
        />
      )}

      {/* Main Storefront Viewport (Full width normally, or framed 390px when testing mobile in studio) */}
      <div
        className={`flex-1 min-w-0 h-dvh flex flex-col overflow-hidden ${
          isMobileFrame ? 'items-center justify-center py-5 px-4' : ''
        }`}
      >
        <div
          style={themeStyle}
          className={`font-store-body bg-[var(--theme-page)] text-[var(--theme-ink)] flex flex-col overflow-hidden relative selection:bg-[var(--theme-primary)] selection:text-[var(--theme-primary-ink)] transition-colors duration-200 ${
            isMobileFrame
              ? 'w-[390px] max-w-full h-full rounded-[28px] border border-[#D4D4D8] shadow-[0_24px_60px_rgba(0,0,0,0.16)]'
              : 'w-full h-full pt-[env(safe-area-inset-top)]'
          }`}
        >
          {/* Offline Banner */}
          <OfflineIndicator />

          {/* Subtle Toast Notification */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[var(--theme-ink)] text-[var(--theme-page)] text-xs font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-fade-in whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* ============================================================
              CUSTOMIZABLE TOP HEADER (5 Designs)
             ============================================================ */}
          <StorefrontHeader
            headerConfig={config.header}
            storeInfo={storeInfo}
            categories={categories}
            activeCategoryId={activeCategoryId}
            isRailDocked={isRailDocked}
            isSearching={Boolean(normalizedSearch)}
            isMobileFrame={isMobileFrame}
            whatsappHref={whatsappHref}
            recentOrderRef={recentOrderRef}
            fulfillmentSummary={fulfillmentSummary}
            freePostageMin={freePostageMin}
            currency={currency}
            onBrandClick={() => {
              if (normalizedSearch) setSearchQuery('');
              setSearchOpen(false);
              scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectCategory={(catId) => {
              if (normalizedSearch) setSearchQuery('');
              handleCategoryClick(catId);
            }}
            onOpenTracker={() => setIsTrackerOpen(true)}
          />

          {/* ============================================================
              SCROLLABLE STOREFRONT CANVAS (Order Form Hidden by Default)
             ============================================================ */}
          <div
            ref={scrollContainerRef}
            onScroll={handleFeedScroll}
            className="flex-1 min-h-0 overflow-y-auto scroll-smooth"
          >
            {/* Customizable Hero Section (8 Designs) */}
            {!normalizedSearch && (
              <div className="max-w-[1240px] mx-auto w-full px-4 sm:px-6 lg:px-8">
                <StoreHero
                  storeInfo={storeInfo}
                  categories={categories}
                  heroConfig={config.hero}
                  onSelectCategory={handleCategoryClick}
                  onSelectProduct={openProductModal}
                  onExploreCatalog={handleExploreCatalog}
                  socialLinks={socialLinks}
                  recentOrderRef={recentOrderRef}
                  onShareStore={handleShareStore}
                  onInstalled={() => showToast(`${storeInfo?.name || 'Store'} app installed`)}
                />
              </div>
            )}

            {/* Scroll Sentinel: detects when sticky rail touches top bar */}
            <div ref={railSentinelRef} aria-hidden="true" className="h-px w-full" />

            {/* Sticky Catalog Utility Bar: Category Tabs + Search + Order Tracker + Customize */}
            <div
              ref={catalogStartRef}
              className={`sticky top-0 z-20 bg-[var(--theme-page)]/95 backdrop-blur-md transition-colors duration-200 ${
                isRailDocked || Boolean(normalizedSearch)
                  ? 'border-b border-[var(--theme-border)] shadow-[0_2px_10px_rgba(0,0,0,0.04)]'
                  : 'border-y border-[var(--theme-border)]'
              }`}
            >
              <div className="max-w-[1240px] mx-auto w-full h-13 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
                {/* Mobile Search Expanded Mode */}
                {searchOpen ? (
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="relative flex-1 min-w-0">
                      <Search className="w-4 h-4 text-[var(--theme-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setSearchQuery('');
                            setSearchOpen(false);
                          }
                        }}
                        placeholder="Search products, options, or tags..."
                        className="w-full h-9 pl-9 pr-8 bg-[var(--theme-rail)] border border-[var(--theme-border-strong)] text-[13px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)]"
                        style={{ borderRadius: 'var(--radius-btn)' }}
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          aria-label="Clear search"
                          onClick={() => {
                            setSearchQuery('');
                            searchInputRef.current?.focus();
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSearchOpen(false);
                      }}
                      className="h-9 px-3 text-[12.5px] font-semibold text-[var(--theme-muted)] hover:text-[var(--theme-ink)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Scrollable Category Filter Tabs */}
                    <nav
                      aria-label="Store categories"
                      className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1 py-1"
                    >
                      {categories.map((category) => {
                        const isActive = !normalizedSearch && activeCategoryId === category.id;
                        return (
                          <button
                            key={category.id}
                            ref={(el) => {
                              categoryBtnRefs.current[category.id] = el;
                            }}
                            type="button"
                            onClick={() => {
                              if (normalizedSearch) setSearchQuery('');
                              handleCategoryClick(category.id);
                            }}
                            className={`h-8.5 shrink-0 px-3 inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[var(--theme-rail)] text-[var(--theme-ink)] font-semibold border border-[var(--theme-border-strong)]'
                                : 'text-[var(--theme-muted)] hover:text-[var(--theme-ink)] hover:bg-[var(--theme-rail)]/60 border border-transparent font-medium'
                            }`}
                            style={{ borderRadius: 'var(--radius-btn)' }}
                          >
                            <span className="inline-flex items-center justify-center w-3.5 h-3.5 [&>svg]:w-3.5 [&>svg]:h-3.5 shrink-0">
                              <CategoryIcon id={category.iconKey || category.id} active={isActive} />
                            </span>
                            <span>{category.railLabel}</span>
                          </button>
                        );
                      })}
                    </nav>

                    {/* Right Utility Controls: Search & Track Order */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Desktop Inline Search */}
                      {!isMobileFrame && (
                        <div className="relative hidden lg:block w-48">
                          <Search className="w-3.5 h-3.5 text-[var(--theme-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search catalog..."
                            className="w-full h-8.5 pl-8.5 pr-7 bg-[var(--theme-rail)] border border-[var(--theme-border)] text-[12.5px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)] transition-colors"
                            style={{ borderRadius: 'var(--radius-btn)' }}
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              aria-label="Clear search"
                              onClick={() => setSearchQuery('')}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}

                      {/* Compact Search Trigger (Mobile / Tablet / Mobile Frame) */}
                      <button
                        type="button"
                        aria-label="Search products"
                        onClick={() => setSearchOpen(true)}
                        className={`${
                          isMobileFrame ? 'flex' : 'flex lg:hidden'
                        } w-8.5 h-8.5 border border-[var(--theme-border)] bg-[var(--theme-card)] hover:bg-[var(--theme-rail)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)] items-center justify-center shrink-0 cursor-pointer`}
                        style={{ borderRadius: 'var(--radius-btn)' }}
                      >
                        <Search className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Product Catalog Sections */}
            <main className="max-w-[1240px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-8 pb-24">
              {normalizedSearch && (
                <div className="mb-6 flex items-center justify-between gap-2 pb-3 border-b border-[var(--theme-border)] text-[13px]">
                  <span className="text-[var(--theme-muted)] truncate">
                    {searchResultCount === 0 ? (
                      <>No items matched “{searchQuery.trim()}”</>
                    ) : (
                      <>
                        Showing{' '}
                        <strong className="text-[var(--theme-ink)] tabular-nums">
                          {searchResultCount}
                        </strong>{' '}
                        {searchResultCount === 1 ? 'result' : 'results'} for “{searchQuery.trim()}”
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    className="text-[12.5px] font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer shrink-0"
                  >
                    Clear search
                  </button>
                </div>
              )}

              {visibleCategories.length === 0 && !normalizedSearch && storefrontLoaded ? (
                <div className="py-20 text-center space-y-2">
                  <ShoppingBag className="w-7 h-7 text-[var(--theme-subtle)] mx-auto" />
                  <p className="font-store-display text-[18px] font-bold text-[var(--theme-ink)]">
                    No products available yet
                  </p>
                  <p className="text-[13px] text-[var(--theme-subtle)] max-w-xs mx-auto">
                    This storefront is getting ready. Check back soon.
                  </p>
                </div>
              ) : visibleCategories.length === 0 && normalizedSearch ? (
                <div className="py-16 text-center space-y-1.5">
                  <Search className="w-6 h-6 text-[var(--theme-subtle)] mx-auto" />
                  <p className="font-store-display text-[17px] font-bold text-[var(--theme-ink)]">
                    No matching products
                  </p>
                  <p className="text-[13px] text-[var(--theme-subtle)]">
                    Try another keyword or clear search to browse all items.
                  </p>
                </div>
              ) : null}

              <div className="space-y-12">
                {visibleCategories.map((category, categoryIndex) => (
                  <section
                    key={category.id}
                    ref={(el) => {
                      sectionRefs.current[category.id] = el;
                    }}
                    aria-labelledby={`cat-heading-${category.id}`}
                  >
                    {/* Optional Per-Section Banner */}
                    {category.bannerImageUrl && (
                      <div
                        className="mb-5 w-full aspect-[16/5] max-h-[240px] overflow-hidden bg-[var(--theme-rail)] border border-[var(--theme-border)]"
                        style={{ borderRadius: 'var(--radius-card)' }}
                      >
                        <img
                          src={category.bannerImageUrl}
                          alt={`${category.label} banner`}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    {/* Clean Editorial Section Header */}
                    <div className="flex items-baseline justify-between gap-4 mb-5 pb-3 border-b border-[var(--theme-border)]">
                      <h2
                        id={`cat-heading-${category.id}`}
                        className="font-store-display text-[20px] sm:text-[23px] font-bold text-[var(--theme-ink)] tracking-[-0.02em] leading-none"
                      >
                        {category.label}
                      </h2>
                      <span className="text-[12px] text-[var(--theme-subtle)] tabular-nums shrink-0">
                        {category.items.length} {category.items.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    {/* Customizable Product Grid / Lookbook / List / Specialty Cards */}
                    <div className={productGridClass}>
                      {category.items.map((item, itemIndex) => (
                        <StorefrontProductCard
                          key={item.id}
                          item={item}
                          cardConfig={config.productCard}
                          inBagCount={itemCountsById[item.id] ?? 0}
                          isStoreOpen={storeInfo?.isOpen !== false}
                          eagerImage={categoryIndex === 0 && itemIndex < 4}
                          onOpen={openProductModal}
                          onQuickAdd={handleQuickAdd}
                          onQuickDecrement={handleQuickDecrement}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </main>

            {/* Quiet Editorial Footer */}
            <footer className="border-t border-[var(--theme-border)] bg-[var(--theme-rail)]/50">
              <div className="max-w-[1240px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[12.5px] text-[var(--theme-muted)]">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-store-display font-bold text-[var(--theme-ink)]">
                    {storeInfo?.name || 'Atelier KL'}
                  </span>
                  <span aria-hidden="true" className="text-[var(--theme-border-strong)]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyStoreUrl}
                    className="inline-flex items-center gap-1 hover:text-[var(--theme-ink)] transition-colors cursor-pointer"
                  >
                    <span>{storeDisplayUrl}</span>
                    {copiedUrl ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3 h-3 opacity-70" />
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setIsTrackerOpen(true)}
                    className="hover:text-[var(--theme-ink)] transition-colors cursor-pointer"
                  >
                    Track Order
                  </button>
                  <a
                    href={getAdminHref()}
                    className="hover:text-[var(--theme-ink)] transition-colors"
                  >
                    Seller Dashboard
                  </a>
                </div>
              </div>
            </footer>
          </div>

          {/* ============================================================
              FLOATING BOTTOM STACK: CLOSEABLE INFO BOX + ORDER BAG BAR
             ============================================================ */}
          <div
            className={`absolute bottom-[max(16px,env(safe-area-inset-bottom))] inset-x-4 z-30 space-y-2 ${
              isMobileFrame ? '' : 'sm:inset-x-auto sm:right-6 sm:w-[360px]'
            }`}
          >
            {/* Closeable Payment & Fulfillment Info Message Box */}
            {showOrderInfoBubble && (
              <div
                role="region"
                aria-label="Payment and fulfillment information"
                className="bg-[var(--theme-card)]/96 backdrop-blur-md border border-[var(--theme-border-strong)] shadow-[0_10px_28px_rgba(0,0,0,0.12)] px-3.5 py-3 text-[12px] text-[var(--theme-muted)] animate-sheet-up"
                style={{ borderRadius: 'var(--radius-card)' }}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="font-semibold text-[var(--theme-ink)] text-[12.5px] leading-snug">
                    Payment &amp; Fulfillment Info
                  </span>
                  <button
                    type="button"
                    aria-label="Close payment and fulfillment info"
                    onClick={handleDismissOrderInfoBubble}
                    className="w-6 h-6 -mt-0.5 -mr-1 rounded-md hover:bg-[var(--theme-rail)] text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-1.5 leading-snug">
                  <div className="flex items-start gap-2">
                    <QrCode
                      className="w-3.5 h-3.5 text-[var(--theme-primary)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="min-w-0">
                      <span className="font-semibold text-[var(--theme-ink)]">Payment: </span>
                      <span>{paymentExplainer}</span>
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Truck
                      className="w-3.5 h-3.5 text-[var(--theme-primary)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="min-w-0">
                      <span className="font-semibold text-[var(--theme-ink)]">Fulfillment: </span>
                      <span>{fulfillmentExplainer}</span>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {totalBagCount > 0 ? (
              <div
                className="overflow-hidden shadow-[0_14px_32px_var(--theme-shadow)] border border-white/15"
                style={{ borderRadius: 'var(--radius-card)' }}
              >
                {remainingForFreePostage !== null && (
                  <div
                    className={`px-3.5 py-1.5 border-b flex items-center gap-2 text-[11.5px] ${
                      remainingForFreePostage <= 0
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-[var(--theme-card)] border-[var(--theme-border)] text-[var(--theme-ink)]'
                    }`}
                  >
                    {remainingForFreePostage <= 0 ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <Truck className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0" />
                    )}
                    <span className="truncate">
                      {remainingForFreePostage <= 0 ? (
                        <strong className="font-semibold">Free postage unlocked</strong>
                      ) : (
                        <>
                          Add{' '}
                          <strong className="font-semibold tabular-nums">
                            {currency} {remainingForFreePostage.toFixed(2)}
                          </strong>{' '}
                          for free postage
                        </>
                      )}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  aria-label={`Open order bag with ${totalBagCount} items totaling ${currency} ${bagSubtotal.toFixed(2)}`}
                  onClick={() => setIsCartOpen(true)}
                  className="w-full h-13 px-4 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-ink)] flex items-center justify-between gap-3 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center -space-x-2 shrink-0">
                      {bagThumbnails.slice(0, 3).map((thumb) => (
                        <div
                          key={thumb.id}
                          title={thumb.title}
                          className="w-7.5 h-7.5 rounded-full ring-2 ring-[var(--theme-primary)] bg-[var(--theme-card)] overflow-hidden flex items-center justify-center shrink-0"
                        >
                          {thumb.imageUrl ? (
                            <img
                              src={thumb.imageUrl}
                              alt={thumb.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-7.5 h-7.5 [&>div]:!h-7.5 [&>div]:!w-7.5 [&>div]:!rounded-full [&_svg]:!w-5 [&_svg]:!h-5">
                              <ProductIllustration type={thumb.illustration} />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-col items-start leading-tight min-w-0">
                      <span className="text-[13px] font-bold">Order Bag</span>
                      <span className="text-[11px] opacity-80 tabular-nums">
                        {totalBagCount} {totalBagCount === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[14px] font-bold tabular-nums">
                      {currency} {bagSubtotal.toFixed(2)}
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-85" aria-hidden="true" />
                  </div>
                </button>
              </div>
            ) : (
              <button
                type="button"
                aria-label="Open order bag"
                onClick={() => setIsCartOpen(true)}
                className="w-full h-13 px-3.5 bg-[var(--theme-card)]/95 backdrop-blur-md hover:bg-[var(--theme-card)] border border-[var(--theme-border-strong)] shadow-[0_12px_28px_rgba(0,0,0,0.12)] flex items-center justify-between gap-3 active:scale-[0.99] transition-all cursor-pointer"
                style={{ borderRadius: 'var(--radius-card)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8.5 h-8.5 bg-[var(--theme-primary)] text-[var(--theme-primary-ink)] flex items-center justify-center shrink-0"
                    style={{ borderRadius: 'var(--radius-btn)' }}
                  >
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col items-start leading-tight min-w-0">
                    <span className="text-[13px] font-bold text-[var(--theme-ink)] truncate">
                      Order Bag
                    </span>
                    <span className="text-[11px] text-[var(--theme-subtle)] truncate max-w-full">
                      {fulfillmentSummary}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-[12px] font-semibold text-[var(--theme-primary)] shrink-0 whitespace-nowrap">
                  <span className="tabular-nums">0 items</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
              </button>
            )}
          </div>

          {/* ============================================================
              MODALS & ON-DEMAND DRAWERS
             ============================================================ */}
          {selectedProduct && (
            <ProductSheet
              product={selectedProduct}
              modifiers={modifiers}
              currency={storeInfo?.currency}
              isStoreOpen={storeInfo?.isOpen ?? true}
              popupConfig={config.popup}
              onAddToBag={handleAddToBag}
              onClose={closeProductModal}
            />
          )}

          {isCartOpen && (
            <div style={lightModalStyle}>
              <CartDrawer
                variant="modal"
                items={cartItems}
                storeInfo={storeInfo}
                itemsById={itemsById}
                appliedPromoCode={appliedPromoCode}
                showFirstAddInfo={showFirstAddInfo}
                onDismissFirstAddInfo={() => setShowFirstAddInfo(false)}
                onUpdateQty={updateCartItemQty}
                onApplyPromo={setAppliedPromoCode}
                onClearBag={() => setCartItems([])}
                onOrderPlaced={handleOrderPlaced}
                onClose={() => setIsCartOpen(false)}
              />
            </div>
          )}

          {isTrackerOpen && (
            <div style={lightModalStyle}>
              <OrderTrackerModal
                initialRef={recentOrderRef}
                storeInfo={storeInfo}
                onOrderFound={(tracked) => saveRecentOrderRef(tracked.queueNumber)}
                onClose={() => setIsTrackerOpen(false)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Floating Right-Edge Studio Trigger (Admin-only, Outside Storefront Chrome) */}
      {canCustomize && !isCustomizerOpen && (
        <button
          type="button"
          onClick={() => setIsCustomizerOpen(true)}
          aria-label="Open storefront customizer"
          title="Customize storefront"
          className="fixed right-0 top-1/2 -translate-y-1/2 z-40 h-10 pl-3 pr-3.5 rounded-l-xl bg-[#18181B] hover:bg-[#09090B] text-white border border-r-0 border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.22)] inline-flex items-center gap-2 text-[12px] font-semibold whitespace-nowrap transition-transform duration-150 hover:-translate-x-0.5 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#18181B]"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Customize</span>
        </button>
      )}
    </div>
  );
}
