import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronRight, Plus, Share2, Truck } from 'lucide-react';
import {
  CategoryIcon,
  ProductIllustration,
} from './components/illustrations/MenuIllustrations';
import { CartDrawer } from './components/modals/CartDrawer';
import { ProductSheet } from './components/modals/ProductSheet';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StoreHero } from './components/StoreHero';
import { PWAInstallButton } from './components/PWAInstallButton';
import { CATEGORIES } from './data/menuData';
import { LIGHT_THEMES } from './data/themes';
import { fetchStorefront } from './lib/api';
import { getPathStoreSlug } from './lib/tenantContext';
import type {
  CartItem,
  CategoryId,
  MenuCategory,
  MenuItem,
  ModifierGroup,
  StoreInfo,
} from './types/menu';

const TENANT_STORAGE_SCOPE = getPathStoreSlug() || window.location.host;
const CART_STORAGE_KEY = `order_pwa_cart_v1_${TENANT_STORAGE_SCOPE}`;
const STOREFRONT_CACHE_KEY = `order_pwa_storefront_v1_${TENANT_STORAGE_SCOPE}`;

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
  // Storefront data (live from Worker API with offline cache & static fallback)
  const [categories, setCategories] = useState<MenuCategory[]>(() => {
    try {
      const cached = localStorage.getItem(STOREFRONT_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { categories?: MenuCategory[] };
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          return parsed.categories;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return CATEGORIES;
  });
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
        if (data.categories.length > 0) {
          setCategories(data.categories);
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

  // Refs for scroll-sync between Category Nav and Product Feed
  const productFeedRef = useRef<HTMLElement | null>(null);
  const categoryNavRef = useRef<HTMLElement | null>(null);
  const categoryBtnRefs = useRef<Partial<Record<CategoryId, HTMLButtonElement | null>>>({});
  const sectionRefs = useRef<Partial<Record<CategoryId, HTMLDivElement | null>>>({});
  const isProgrammaticScroll = useRef(false);
  const scrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme.id;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', activeTheme.themeColor);
    }
  }, [activeTheme]);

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
      const stickyOffset = (categoryNavRef.current?.offsetHeight ?? 56) + 12;
      const topOffset = Math.max(0, target.offsetTop - stickyOffset);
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
    if (isProgrammaticScroll.current || !productFeedRef.current) return;
    const stickyOffset = (categoryNavRef.current?.offsetHeight ?? 56) + 32;
    const scrollTop = productFeedRef.current.scrollTop + stickyOffset;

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
  const freePostageProgress =
    freePostageMin !== null && freePostageMin > 0
      ? Math.min(100, Math.round((bagSubtotal / freePostageMin) * 100))
      : 0;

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
          TOP BAR (SHOP TITLE + PWA INSTALL)
         ============================================================ */}
      <header className="shrink-0 z-30 bg-[var(--theme-rail)]/95 backdrop-blur-xs border-b border-[var(--theme-border)] transition-colors duration-200">
        <div className="max-w-6xl mx-auto w-full h-13 px-3.5 md:px-7 flex items-center justify-between gap-3">
          <span className="font-display text-[17px] sm:text-[19px] font-extrabold tracking-tight text-[var(--theme-primary)] leading-none truncate min-w-0 flex-1">
            {storeInfo?.name || 'Store'}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton
              variant="compact"
              onInstalled={() => showToast(`${storeInfo?.name || 'Store'} app installed!`)}
            />
            <button
              type="button"
              onClick={handleShareStore}
              aria-label="Share store link"
              title="Share store link"
              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[var(--theme-border-strong)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)] flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <Share2 className="w-3.5 h-3.5 stroke-[2.1]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================
          MAIN STOREFRONT CONTENT (GALLERY + HORIZONTAL RAIL + FEED)
         ============================================================ */}
      <main className="flex-1 flex flex-col min-h-0 bg-[var(--theme-page)] md:bg-[var(--theme-rail)]/60 overflow-hidden transition-colors duration-200">
        <section
          ref={productFeedRef}
          onScroll={handleProductFeedScroll}
          className="relative flex-1 bg-[var(--theme-page)] md:bg-[var(--theme-rail)]/60 overflow-y-auto scroll-smooth transition-colors duration-200"
        >
          <div className="max-w-6xl mx-auto w-full min-h-full bg-[var(--theme-page)] md:border-x md:border-[var(--theme-border)] md:shadow-[0_0_28px_rgba(24,28,25,0.04)] pb-28 transition-colors duration-200">
            {/* Storefront Hero Section (uses store's chosen heroStyle) */}
            <StoreHero
              storeInfo={storeInfo}
              categories={categories}
              onSelectCategory={handleCategoryClick}
            />

            {/* Sticky Horizontal Category Rail (Below Gallery) */}
            <nav
              ref={categoryNavRef}
              aria-label="Store categories"
              className="sticky top-0 z-20 bg-[var(--theme-rail)]/95 backdrop-blur-xs border-b border-[var(--theme-border)] select-none transition-colors duration-200"
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3.5 md:px-7 py-2.5">
                {categories.map((category) => {
                  const isActive = activeCategoryId === category.id;
                  return (
                    <button
                      key={category.id}
                      ref={(el) => {
                        categoryBtnRefs.current[category.id] = el;
                      }}
                      type="button"
                      onClick={() => handleCategoryClick(category.id)}
                      className={`shrink-0 px-3 py-1.5 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--theme-primary)] ${
                        isActive
                          ? 'bg-white text-[var(--theme-primary)] font-bold shadow-[0_1px_3px_rgba(24,28,25,0.08)] ring-1 ring-[var(--theme-border-strong)]'
                          : 'text-[var(--theme-muted)] font-medium hover:bg-[var(--theme-rail-hover)] hover:text-[var(--theme-ink)]'
                      }`}
                    >
                      <span className="flex items-center justify-center w-4 h-4 [&>svg]:w-4 [&>svg]:h-4 shrink-0">
                        <CategoryIcon id={category.iconKey || category.id} active={isActive} />
                      </span>
                      <span className="text-[12px] leading-none tracking-[-0.01em]">
                        {category.railLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>

            <div className="px-3.5 md:px-7 pt-5">
              {categories.map((category, categoryIndex) => (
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
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3.5 gap-y-5">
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
                              <div className="w-full aspect-square rounded-2xl bg-[var(--theme-card)] overflow-hidden">
                                <img
                                  src={item.imageUrl}
                                  alt={item.title}
                                  loading={categoryIndex === 0 && itemIndex < 4 ? 'eager' : 'lazy'}
                                  decoding="async"
                                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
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
          </div>
        </section>
      </main>

      {/* ============================================================
          STICKY FLOATING CART BAR (BOTTOM)
         ============================================================ */}
      {totalBagCount > 0 && (
        <div className="fixed bottom-[max(14px,env(safe-area-inset-bottom))] inset-x-3.5 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-[440px] z-30">
          <div className="rounded-2xl overflow-hidden shadow-[0_12px_30px_var(--theme-shadow)] border border-white/15">
            {remainingForFreePostage !== null && (
              <div className="bg-[var(--theme-tint)] px-3.5 py-1.5 border-b border-[var(--theme-border-strong)]">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--theme-primary)]">
                  <span className="flex items-center gap-1.5 truncate">
                    <Truck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {remainingForFreePostage > 0
                      ? `Add ${currency} ${remainingForFreePostage.toFixed(2)} more for free postage`
                      : 'Free postage unlocked!'}
                  </span>
                  <span className="tabular-nums shrink-0">{freePostageProgress}%</span>
                </div>
                <div className="mt-1 h-1 w-full rounded-full bg-white/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--theme-primary)] transition-all duration-300"
                    style={{ width: `${freePostageProgress}%` }}
                  />
                </div>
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
        </div>
      )}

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
        <CartDrawer
          items={cartItems}
          storeInfo={storeInfo}
          itemsById={itemsById}
          appliedPromoCode={appliedPromoCode}
          onUpdateQty={updateCartItemQty}
          onApplyPromo={setAppliedPromoCode}
          onClearBag={() => setCartItems([])}
          onClose={() => setIsCartOpen(false)}
        />
      )}
    </div>
  );
}
