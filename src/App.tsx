import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, ChevronRight, Copy, Link2, Plus, Search, ShoppingBag, Truck, X } from 'lucide-react';
import {
  CategoryIcon,
  ProductIllustration,
} from './components/illustrations/MenuIllustrations';
import { CartDrawer } from './components/modals/CartDrawer';
import { OrderTrackerModal } from './components/modals/OrderTrackerModal';
import { ProductSheet } from './components/modals/ProductSheet';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StoreHero } from './components/StoreHero';
import { LIGHT_THEMES } from './data/themes';
import { fetchStorefront } from './lib/api';
import { getPathStoreSlug } from './lib/tenantContext';
import type {
  CartItem,
  CategoryId,
  MenuCategory,
  MenuItem,
  ModifierGroup,
  PlacedOrder,
  StoreInfo,
} from './types/menu';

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

function loadRecentOrderRef(): string | null {
  try {
    const raw = localStorage.getItem(RECENT_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { queueNumber?: string; savedAt?: number };
    // Keep active shortcut for 7 days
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

export default function App() {
  // Storefront data (live from Worker API with offline cache)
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

  // Store Navigation & Seller-Configured Theme
  const [activeCategoryId, setActiveCategoryId] = useState<CategoryId>(
    () => categories[0]?.id ?? 'new-arrivals'
  );
  const activeTheme = useMemo(
    () => LIGHT_THEMES.find((t) => t.id === storeInfo?.themeId) ?? LIGHT_THEMES[0],
    [storeInfo?.themeId]
  );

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
        try {
          localStorage.setItem(STOREFRONT_CACHE_KEY, JSON.stringify(data));
        } catch {
          // Ignore quota errors
        }
      })
      .catch(() => {
        // Offline or local static preview: keep cached/bundled menu
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Storefront Instant Product Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [searchOpen]);

  // Buyer Live Order Tracker
  const [recentOrderRef, setRecentOrderRef] = useState<string | null>(loadRecentOrderRef);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);

  const saveRecentOrderRef = (queueNumber: string) => {
    setRecentOrderRef(queueNumber);
    try {
      localStorage.setItem(
        RECENT_ORDER_KEY,
        JSON.stringify({ queueNumber, savedAt: Date.now() })
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleOrderPlaced = (order: PlacedOrder) => {
    saveRecentOrderRef(order.queueNumber);
  };

  // Product Customization Bottom Sheet State
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null);
  const deepLinkHandled = useRef(false);

  // Open product sheet automatically if shared via direct link (?product=<id>)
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

  // Sync ?product=<id> in URL so browser/Android Back button closes the product modal naturally
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const pid = params.get('product');
      if (!pid) {
        setSelectedProduct(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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

  // Cart / Bag State (Persisted locally for offline PWA readiness)
  const [cartItems, setCartItems] = useState<CartItem[]>(loadInitialCart);
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showFirstAddInfo, setShowFirstAddInfo] = useState(false);
  const hasShownFirstAddRef = useRef(cartItems.length > 0);

  // Refs for scroll-sync between Category Nav and Product Feed
  const productFeedRef = useRef<HTMLElement | null>(null);
  const navSentinelRef = useRef<HTMLDivElement | null>(null);
  const categoryNavRef = useRef<HTMLElement | null>(null);
  const categoryBtnRefs = useRef<Partial<Record<CategoryId, HTMLButtonElement | null>>>({});
  const sectionRefs = useRef<Partial<Record<CategoryId, HTMLDivElement | null>>>({});
  const isProgrammaticScroll = useRef(false);
  const scrollTimerRef = useRef<number | null>(null);
  const [isNavStuck, setIsNavStuck] = useState(false);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme.id;
    document.documentElement.dataset.bg = storeInfo?.bgTheme || 'white';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', activeTheme.themeColor);
    }
  }, [activeTheme, storeInfo?.bgTheme]);

  useEffect(() => {
    if (storeInfo?.name) {
      document.title = storeInfo.name;
    }
  }, [storeInfo?.name]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
    if (cartItems.length === 0) {
      setShowFirstAddInfo(false);
    }
  }, [cartItems]);

  // Close active modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeProductModal();
        setIsCartOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const [copiedUrl, setCopiedUrl] = useState(false);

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
      } else {
        const ta = document.createElement('textarea');
        ta.value = fullUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedUrl(true);
      showToast(`${storeDisplayUrl} copied!`);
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
      showToast('Store link copied!');
    } catch {
      // User cancelled native share sheet or clipboard unavailable
    }
  };

  // Keep active horizontal category pill centered in view
  useEffect(() => {
    const activeBtn = categoryBtnRefs.current[activeCategoryId];
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeCategoryId]);

  const handleCategoryClick = (categoryId: CategoryId) => {
    setActiveCategoryId(categoryId);
    const container = productFeedRef.current;
    const target = sectionRefs.current[categoryId];
    if (container && target) {
      isProgrammaticScroll.current = true;
      const topOffset = Math.max(0, target.offsetTop - 56);
      container.scrollTo({
        top: topOffset,
        behavior: 'smooth',
      });
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = window.setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 450);
    }
  };

  const handleProductFeedScroll = () => {
    const container = productFeedRef.current;
    if (!container) return;

    const sentinelTop = navSentinelRef.current?.offsetTop ?? 0;
    const stuck = sentinelTop > 0 && container.scrollTop >= sentinelTop - 1;
    setIsNavStuck((prev) => (prev === stuck ? prev : stuck));

    if (isProgrammaticScroll.current) return;
    const scrollTop = container.scrollTop + 76;

    for (let i = categories.length - 1; i >= 0; i--) {
      const cat = categories[i];
      const el = sectionRefs.current[cat.id];
      if (el && el.offsetTop <= scrollTop) {
        if (activeCategoryId !== cat.id) {
          setActiveCategoryId(cat.id);
        }
        break;
      }
    }
  };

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
    showToast(`Added ${newItem.title} to order`);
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

  const emptyBarFulfillmentSummary = useMemo(() => {
    const methods: string[] = [];
    if (storeInfo?.pickupEnabled ?? true) methods.push('Pickup');
    if (storeInfo?.deliveryEnabled) methods.push('Delivery');
    if (storeInfo?.postageEnabled) methods.push('Postage');
    return methods.length > 0 ? methods.join(' · ') : 'Pickup & Delivery';
  }, [storeInfo?.pickupEnabled, storeInfo?.deliveryEnabled, storeInfo?.postageEnabled]);

  // Filtered categories for instant storefront product search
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

  // Map product id -> MenuItem for quick lookup (e.g. cart bar thumbnails)
  const itemsById = useMemo(() => {
    const map: Record<string, MenuItem> = {};
    for (const cat of categories) {
      for (const it of cat.items) {
        map[it.id] = it;
      }
    }
    return map;
  }, [categories]);

  // Distinct products currently in bag for overlapping thumbnail stack in sticky cart bar
  const bagThumbnails = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ id: string; title: string; imageUrl?: string | null; illustration: MenuItem['illustration'] }> = [];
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

  // Map product id -> quantity in bag for subtle visual feedback on product cards
  const itemCountsById = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of cartItems) {
      counts[item.id] = (counts[item.id] ?? 0) + item.qty;
    }
    return counts;
  }, [cartItems]);

  const topBarSocialLinks = useMemo(() => {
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

  return (
    <div className="w-full h-dvh pt-[env(safe-area-inset-top)] bg-[var(--theme-page)] flex flex-col overflow-hidden relative font-sans antialiased selection:bg-[var(--theme-primary)] selection:text-white transition-colors duration-200">
      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[var(--theme-ink)] text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-fade-in whitespace-nowrap"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ============================================================
          TOP STOREFRONT HEADER (ABOVE COVER IMAGE)
         ============================================================ */}
      <header className="shrink-0 z-30 bg-[var(--theme-page)]/95 backdrop-blur-md border-b border-[var(--theme-border)] transition-colors duration-200">
        <div className="max-w-[1380px] mx-auto w-full h-13 sm:h-14 px-3.5 md:px-7 md:border-x md:border-[var(--theme-border)] flex items-center justify-between gap-6">
          {/* Store Site URL + Copy Icon */}
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (normalizedSearch) setSearchQuery('');
                setSearchOpen(false);
                productFeedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-display text-[15.5px] sm:text-[16.5px] tracking-[-0.02em] hover:opacity-80 transition-opacity whitespace-nowrap cursor-pointer truncate max-w-[52vw] sm:max-w-[300px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] rounded-sm"
            >
              {(() => {
                const dotIdx = storeDisplayUrl.indexOf('.');
                if (dotIdx > 0) {
                  return (
                    <>
                      <span className="font-extrabold text-[var(--theme-ink)]">
                        {storeDisplayUrl.slice(0, dotIdx)}
                      </span>
                      <span className="font-bold text-[var(--theme-muted)]">
                        {storeDisplayUrl.slice(dotIdx)}
                      </span>
                    </>
                  );
                }
                return (
                  <span className="font-extrabold text-[var(--theme-ink)]">
                    {storeDisplayUrl}
                  </span>
                );
              })()}
            </button>
            <button
              type="button"
              onClick={handleCopyStoreUrl}
              aria-label={`Copy ${storeDisplayUrl}`}
              title={copiedUrl ? 'Copied!' : `Copy ${storeDisplayUrl}`}
              className="w-7 h-7 rounded-md hover:bg-[var(--theme-rail)] text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] inline-flex items-center justify-center shrink-0 transition-colors active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
            >
              {copiedUrl ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 stroke-[2.1]" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsTrackerOpen(true)}
              aria-label={recentOrderRef ? `Track order #${recentOrderRef}` : 'Track order'}
              className="h-9 px-4 rounded-lg bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
            >
              {recentOrderRef ? `Track #${recentOrderRef}` : 'Track Order'}
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================
          MAIN STOREFRONT CONTENT (PROFILE + CATALOG LEFT | ORDER FORM RIGHT)
         ============================================================ */}
      <main className="flex-1 flex flex-col min-h-0 bg-[var(--theme-page)] overflow-hidden transition-colors duration-200">
        <div className="flex-1 flex min-h-0 max-w-[1380px] mx-auto w-full bg-[var(--theme-page)] md:border-x md:border-[var(--theme-border)] md:shadow-[0_0_28px_rgba(24,28,25,0.04)] overflow-hidden transition-colors duration-200">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[var(--theme-page)] overflow-hidden">
            <section
              ref={productFeedRef}
              onScroll={handleProductFeedScroll}
              className="relative flex-1 min-h-0 bg-[var(--theme-page)] overflow-y-auto scroll-smooth transition-colors duration-200"
            >
              {/* Instagram-Style Seller Profile at Top (Hidden while actively searching) */}
              {!normalizedSearch && (
                <StoreHero
                  storeInfo={storeInfo}
                  categories={categories}
                  onSelectCategory={handleCategoryClick}
                  socialLinks={topBarSocialLinks}
                  recentOrderRef={recentOrderRef}
                  onShareStore={handleShareStore}
                  onInstalled={() => showToast(`${storeInfo?.name || 'Store'} app installed!`)}
                />
              )}

              {/* Scroll Sentinel for Minimal -> Boxed Sticky Navigation Transition */}
              <div ref={navSentinelRef} aria-hidden="true" className="h-px w-full" />

              {/* Category Navigation + Instant Search (Minimal & Boxless at Rest, Crisp Sticky Bar on Scroll) */}
              {(() => {
                const navElevated = isNavStuck || Boolean(normalizedSearch);
                return (
                  <div
                    className={`sticky top-0 z-20 h-11 px-3.5 md:px-7 flex items-center gap-2 select-none transition-all duration-200 ${
                      navElevated
                        ? 'bg-[var(--theme-rail)]/95 backdrop-blur-md border-b border-[var(--theme-border)] shadow-[0_2px_10px_rgba(24,28,25,0.05)]'
                        : 'bg-[var(--theme-page)] border-b border-[var(--theme-border)]/75'
                    }`}
                  >
                    {/* Mobile & Tablet (< xl): Expanded Full-Width Search Bar */}
                    {searchOpen ? (
                      <div className="flex xl:hidden items-center gap-2 flex-1 min-w-0">
                        <div className="relative flex-1 min-w-0">
                          <Search className="w-3.5 h-3.5 text-[var(--theme-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                            placeholder="Search products..."
                            className="w-full h-8 pl-8 pr-7 rounded-lg bg-white border border-[var(--theme-border-strong)] text-[12.5px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)]"
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              aria-label="Clear search"
                              onClick={() => {
                                setSearchQuery('');
                                searchInputRef.current?.focus();
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setSearchOpen(false);
                          }}
                          className="h-8 px-2.5 rounded-lg text-[12px] font-semibold text-[var(--theme-muted)] hover:text-[var(--theme-ink)] hover:bg-[var(--theme-rail-hover)] shrink-0 cursor-pointer whitespace-nowrap"
                        >
                          Done
                        </button>
                      </div>
                    ) : null}

                    {/* Category Tabs */}
                    <nav
                      ref={categoryNavRef}
                      aria-label="Store categories"
                      className={`${
                        searchOpen ? 'hidden xl:flex' : 'flex'
                      } h-full items-center ${
                        navElevated ? 'gap-1.5' : 'gap-4'
                      } overflow-x-auto overflow-y-hidden no-scrollbar min-w-0 flex-1`}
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
                            className={
                              navElevated
                                ? `h-8 shrink-0 px-3 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap border text-[12px] leading-none tracking-[-0.01em] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--theme-primary)] ${
                                    isActive
                                      ? 'bg-white text-[var(--theme-primary)] font-semibold border-[var(--theme-border-strong)] shadow-[0_1px_2px_rgba(24,28,25,0.06)]'
                                      : 'bg-transparent text-[var(--theme-muted)] font-medium border-transparent hover:bg-[var(--theme-rail-hover)] hover:text-[var(--theme-ink)]'
                                  }`
                                : `h-full shrink-0 px-0.5 inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 -mb-px text-[12.5px] leading-none tracking-[-0.01em] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--theme-primary)] ${
                                    isActive
                                      ? 'border-[var(--theme-primary)] text-[var(--theme-ink)] font-semibold'
                                      : 'border-transparent text-[var(--theme-subtle)] font-medium hover:text-[var(--theme-ink)]'
                                  }`
                            }
                          >
                            <span className="inline-flex items-center justify-center w-3.5 h-3.5 [&>svg]:w-3.5 [&>svg]:h-3.5 shrink-0">
                              <CategoryIcon id={category.iconKey || category.id} active={isActive} />
                            </span>
                            <span>{category.railLabel}</span>
                          </button>
                        );
                      })}
                    </nav>

                    {/* Right Nav Controls: Active Order Quick Track (on scroll) + Search */}
                    <div
                      className={`${
                        searchOpen ? 'hidden xl:flex' : 'flex'
                      } items-center gap-1.5 shrink-0 ${
                        navElevated ? 'pl-2 border-l border-[var(--theme-border)]' : 'pl-2'
                      }`}
                    >
                      {recentOrderRef && navElevated && (
                        <button
                          type="button"
                          onClick={() => setIsTrackerOpen(true)}
                          aria-label={`Track order #${recentOrderRef}`}
                          title={`Track order #${recentOrderRef}`}
                          className="h-8 px-2.5 rounded-lg bg-white hover:bg-[var(--theme-page)] border border-[var(--theme-border-strong)] text-[var(--theme-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shrink-0 whitespace-nowrap tabular-nums"
                        >
                          <span
                            className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"
                            aria-hidden="true"
                          />
                          <span>#{recentOrderRef}</span>
                        </button>
                      )}

                      {/* Mobile & Tablet (< xl): Compact Icon Trigger */}
                      <button
                        type="button"
                        aria-label="Search products"
                        title="Search products"
                        onClick={() => setSearchOpen(true)}
                        className={`xl:hidden w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          normalizedSearch
                            ? 'bg-[var(--theme-primary)] text-white'
                            : navElevated
                            ? 'bg-white/90 hover:bg-white border border-[var(--theme-border-strong)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)]'
                            : 'bg-transparent hover:bg-[var(--theme-rail)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)]'
                        }`}
                      >
                        <Search className="w-3.5 h-3.5" />
                      </button>

                      {/* Wide Desktop (xl+): Minimal Search Input */}
                      <div className="relative hidden xl:block w-44">
                        <Search className="w-3.5 h-3.5 text-[var(--theme-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search items..."
                          className={`w-full h-8 pl-8 pr-6 rounded-lg text-[12px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none transition-colors ${
                            navElevated
                              ? 'bg-white border border-[var(--theme-border)] focus:border-[var(--theme-primary)]'
                              : 'bg-transparent border border-transparent hover:bg-[var(--theme-rail)]/65 focus:bg-white focus:border-[var(--theme-border-strong)]'
                          }`}
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="w-full px-3.5 md:px-7 pt-5 pb-28 lg:pb-10">
                {normalizedSearch && (
                  <div className="mb-4 flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--theme-border)] text-[12px]">
                    <span className="text-[var(--theme-muted)] truncate">
                      {searchResultCount === 0 ? (
                        <>No items matched “{searchQuery.trim()}”</>
                      ) : (
                        <>
                          Showing <strong className="text-[var(--theme-ink)] tabular-nums">{searchResultCount}</strong>{' '}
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
                      className="text-[11.5px] font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer shrink-0"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {visibleCategories.length === 0 && !normalizedSearch && storefrontLoaded ? (
                  <div className="py-16 text-center space-y-2">
                    <ShoppingBag className="w-7 h-7 text-[var(--theme-subtle)] mx-auto" />
                    <p className="font-display text-[16px] font-bold text-[var(--theme-ink)]">
                      No products available yet
                    </p>
                    <p className="text-[12.5px] text-[var(--theme-subtle)] max-w-xs mx-auto">
                      This storefront is getting ready. Check back soon!
                    </p>
                  </div>
                ) : visibleCategories.length === 0 && normalizedSearch ? (
                  <div className="py-14 text-center space-y-1.5">
                    <Search className="w-6 h-6 text-[var(--theme-subtle)] mx-auto" />
                    <p className="font-display text-[15px] font-bold text-[var(--theme-ink)]">
                      No matching products
                    </p>
                    <p className="text-[12px] text-[var(--theme-subtle)]">
                      Try another keyword or clear search to browse all items.
                    </p>
                  </div>
                ) : null}

                {visibleCategories.map((category, categoryIndex) => (
              <div
                key={category.id}
                ref={(el) => {
                  sectionRefs.current[category.id] = el;
                }}
                className="mb-8"
              >
                {/* Optional Per-Section Top Banner */}
                {category.bannerImageUrl && (
                  <div className="mb-3.5 w-full aspect-[16/6] sm:aspect-[21/6] max-h-[240px] rounded-2xl overflow-hidden bg-[var(--theme-card)] border border-[var(--theme-border)]">
                    <img
                      src={category.bannerImageUrl}
                      alt={`${category.label} banner`}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Redesigned Editorial Section Text Divider */}
                <div className="flex items-center gap-3 mb-4 pt-0.5">
                  <div className="flex items-baseline gap-2 shrink-0">
                    <span className="font-mono text-[11px] font-semibold text-[var(--theme-primary)] opacity-65 tabular-nums">
                      {String(categoryIndex + 1).padStart(2, '0')}
                    </span>
                    <h2 className="font-display text-[17px] sm:text-[18px] font-bold text-[var(--theme-ink)] tracking-[-0.02em] leading-none">
                      {category.label}
                    </h2>
                  </div>
                  <span
                    className="h-px flex-1 bg-gradient-to-r from-[var(--theme-divider)] via-[var(--theme-border)] to-transparent"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-medium text-[var(--theme-subtle)] tabular-nums shrink-0">
                    {category.items.length} {category.items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {/* Responsive Product Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-x-3.5 gap-y-5">
                  {category.items.map((item, itemIndex) => {
                    const inBagCount = itemCountsById[item.id] ?? 0;
                    const variants = item.variants ?? [];
                    const hasVariants = variants.length > 0;
                    const availableVariants = variants.filter(
                      (v) =>
                        v.isAvailable &&
                        (v.stockQty === null || v.stockQty === undefined || v.stockQty > 0)
                    );
                    const isSoldOut = hasVariants
                      ? availableVariants.length === 0
                      : item.stockQty !== null &&
                        item.stockQty !== undefined &&
                        item.stockQty <= 0;
                    const lowStockCount =
                      !hasVariants &&
                      !isSoldOut &&
                      item.stockQty !== null &&
                      item.stockQty !== undefined &&
                      item.stockQty > 0 &&
                      item.stockQty <= 5
                        ? item.stockQty
                        : null;
                    const canQuickAdd =
                      storeInfo?.isOpen !== false &&
                      !isSoldOut &&
                      !hasVariants &&
                      (!item.modifierGroupIds || item.modifierGroupIds.length === 0);

                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openProductModal(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openProductModal(item);
                          }
                        }}
                        className="relative flex flex-col items-start text-left group rounded-2xl focus-visible:outline-2 focus-visible:outline-[var(--theme-primary)] active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        <div className="relative w-full mb-2">
                          <div className={isSoldOut ? 'opacity-55 grayscale-[30%]' : ''}>
                            {item.imageUrl ? (
                              <div className="w-full aspect-square rounded-2xl bg-[var(--theme-card)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 overflow-hidden">
                                <img
                                  src={item.imageUrl}
                                  alt={item.title}
                                  loading={categoryIndex === 0 && itemIndex < 4 ? 'eager' : 'lazy'}
                                  decoding="async"
                                  className="w-full h-full object-cover group-hover:scale-[1.07] transition-transform duration-300 ease-out will-change-transform motion-reduce:transform-none"
                                />
                              </div>
                            ) : (
                              <ProductIllustration type={item.illustration} />
                            )}
                          </div>

                          {/* Top-left Status Badge (Sold Out / Low Stock) */}
                          {isSoldOut ? (
                            <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full bg-[#181C19]/85 text-white text-[10px] font-bold tracking-wide">
                              Sold Out
                            </span>
                          ) : lowStockCount !== null ? (
                            <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full bg-amber-500/95 text-white text-[10px] font-bold shadow-xs">
                              Only {lowStockCount} left
                            </span>
                          ) : null}

                          {/* Top-right In-Bag Count Badge */}
                          {inBagCount > 0 && (
                            <span
                              aria-label={`${inBagCount} in bag`}
                              className="absolute top-2 right-2 z-20 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[var(--theme-primary)] text-white text-[10.5px] font-extrabold flex items-center justify-center shadow-xs tabular-nums transition-colors duration-200"
                            >
                              {inBagCount}
                            </span>
                          )}

                          {/* Bottom-left Options Hint for Variant Products */}
                          {hasVariants && !isSoldOut && (
                            <span className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded-full bg-white/92 backdrop-blur-xs border border-[var(--theme-border)] text-[10px] font-semibold text-[var(--theme-ink)] shadow-2xs">
                              {variants.length} options
                            </span>
                          )}

                          {/* Bottom-right 1-Tap Quick Add for Simple Products */}
                          {canQuickAdd && (
                            <button
                              type="button"
                              aria-label={`Quick add ${item.title} to bag`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleQuickAdd(item);
                              }}
                              className="absolute bottom-2 right-2 z-20 w-8 h-8 rounded-full bg-white/95 hover:bg-[var(--theme-primary)] text-[var(--theme-primary)] hover:text-white border border-[var(--theme-border-strong)] shadow-sm flex items-center justify-center active:scale-90 transition-all cursor-pointer"
                            >
                              <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                            </button>
                          )}
                        </div>

                        <span className="text-[10px] font-medium text-[var(--theme-subtle)] leading-tight">
                          {item.tag}
                        </span>

                        <h3 className="mt-0.5 font-display text-[13.5px] font-bold text-[var(--theme-ink)] leading-[1.25] line-clamp-2 group-hover:text-[var(--theme-primary)] transition-colors">
                          {item.title}
                        </h3>

                        {item.displayPrice && (
                          <span className="mt-1 text-[13px] font-semibold text-[var(--theme-primary)] tabular-nums transition-colors duration-200">
                            {item.displayPrice}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              ))}
              </div>
            </section>
          </div>

          {/* Desktop Docked Order Form (Compact Ticket-Matched Width, Always Crisp White on Right) */}
          <div className="hidden lg:flex lg:flex-col w-[340px] xl:w-[360px] shrink-0 border-l border-[var(--theme-border)] bg-white min-h-0">
            <CartDrawer
              variant="panel"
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
              onClose={() => {}}
            />
          </div>
        </div>
      </main>

      {/* ============================================================
          STICKY FLOATING BOTTOM BAR (MOBILE / TABLET ONLY)
         ============================================================ */}
      <div className="lg:hidden fixed bottom-[max(14px,env(safe-area-inset-bottom))] inset-x-3.5 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-[440px] z-30">
        {totalBagCount > 0 ? (
          <div className="rounded-2xl overflow-hidden shadow-[0_12px_30px_var(--theme-shadow)] border border-white/15">
            {remainingForFreePostage !== null && (
              <div
                className={`px-3.5 py-1.5 border-b flex items-center gap-2 transition-colors ${
                  remainingForFreePostage <= 0
                    ? 'bg-emerald-50 border-emerald-200/80 text-emerald-800'
                    : 'bg-[var(--theme-page)] border-[var(--theme-border)] text-[var(--theme-ink)]'
                }`}
              >
                {remainingForFreePostage <= 0 ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.6] shrink-0" aria-hidden="true" />
                ) : (
                  <Truck className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0" aria-hidden="true" />
                )}
                <span className="text-[11.5px] leading-snug truncate">
                  {remainingForFreePostage <= 0 ? (
                    <span className="font-semibold">Free postage unlocked</span>
                  ) : (
                    <>
                      Add{' '}
                      <span className="font-bold text-[var(--theme-primary)] tabular-nums">
                        {currency} {remainingForFreePostage.toFixed(2)}
                      </span>{' '}
                      more for free postage
                    </>
                  )}
                </span>
              </div>
            )}

            <button
              type="button"
              aria-label={`Open order bag with ${totalBagCount} items totaling ${currency} ${bagSubtotal.toFixed(2)}`}
              onClick={() => setIsCartOpen(true)}
              className="w-full h-13 px-4 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white flex items-center justify-between gap-3 active:scale-[0.99] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex items-center -space-x-2 shrink-0">
                  {bagThumbnails.slice(0, 3).map((thumb) => (
                    <div
                      key={thumb.id}
                      title={thumb.title}
                      className="w-8 h-8 rounded-full ring-2 ring-[var(--theme-primary)] bg-[var(--theme-card)] overflow-hidden flex items-center justify-center shrink-0"
                    >
                      {thumb.imageUrl ? (
                        <img
                          src={thumb.imageUrl}
                          alt={thumb.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 [&>div]:!h-8 [&>div]:!w-8 [&>div]:!rounded-full [&_svg]:!w-6 [&_svg]:!h-6">
                          <ProductIllustration type={thumb.illustration} />
                        </div>
                      )}
                    </div>
                  ))}
                  {bagThumbnails.length > 3 && (
                    <span className="w-8 h-8 rounded-full ring-2 ring-[var(--theme-primary)] bg-white/20 text-white text-[10.5px] font-extrabold flex items-center justify-center tabular-nums shrink-0">
                      +{bagThumbnails.length - 3}
                    </span>
                  )}
                </div>
                <div className="flex flex-col items-start leading-tight min-w-0">
                  <span className="text-[13px] font-bold">View Bag</span>
                  <span className="text-[11px] text-white/80 tabular-nums">
                    {totalBagCount} {totalBagCount === 1 ? 'item' : 'items'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[14px] font-extrabold tabular-nums">
                  {currency} {bagSubtotal.toFixed(2)}
                </span>
                <ChevronRight className="w-4 h-4 opacity-85" aria-hidden="true" />
              </div>
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label="Open order form for fulfillment and payment info"
            onClick={() => setIsCartOpen(true)}
            className="w-full h-13 px-3.5 rounded-2xl bg-[var(--theme-page)]/95 backdrop-blur-sm hover:bg-white border border-[var(--theme-border-strong)] shadow-[0_10px_28px_rgba(24,28,25,0.10)] flex items-center justify-between gap-3 active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[var(--theme-tint)] text-[var(--theme-primary)] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 stroke-[2.1]" aria-hidden="true" />
              </span>
              <div className="flex flex-col items-start leading-tight min-w-0">
                <span className="text-[12.5px] font-semibold text-[var(--theme-ink)] truncate max-w-full">
                  {emptyBarFulfillmentSummary}
                </span>
                <span className="text-[11px] text-[var(--theme-subtle)] truncate max-w-full">
                  DuitNow QR · Bank Transfer
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 text-[12px] font-semibold text-[var(--theme-primary)] shrink-0 whitespace-nowrap">
              <span>Order Info</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>
        )}
      </div>

      {/* ============================================================
          MODALS: PRODUCT CUSTOMIZER, ORDER BAG
         ============================================================ */}
      {selectedProduct && (
        <ProductSheet
          product={selectedProduct}
          modifiers={modifiers}
          currency={storeInfo?.currency}
          isStoreOpen={storeInfo?.isOpen ?? true}
          onAddToBag={handleAddToBag}
          onClose={closeProductModal}
        />
      )}

      {isCartOpen && (
        <div className="lg:hidden">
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
        <OrderTrackerModal
          initialRef={recentOrderRef}
          storeInfo={storeInfo}
          onOrderFound={(tracked) => saveRecentOrderRef(tracked.queueNumber)}
          onClose={() => setIsTrackerOpen(false)}
        />
      )}
    </div>
  );
}
