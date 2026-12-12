import React from 'react';
import { Package } from 'lucide-react';
import { WhatsAppIcon } from './icons/WhatsAppIcon';
import type { CategoryId, MenuCategory, StoreInfo } from '../types/menu';
import type { StorefrontConfig } from '../types/storefrontConfig';

interface StorefrontHeaderProps {
  headerConfig: StorefrontConfig['header'];
  storeInfo: StoreInfo | null;
  categories: MenuCategory[];
  activeCategoryId: CategoryId;
  isRailDocked: boolean;
  isSearching: boolean;
  isMobileFrame: boolean;
  whatsappHref: string;
  recentOrderRef: string | null;
  fulfillmentSummary: string;
  freePostageMin: number | null;
  currency: string;
  onBrandClick: () => void;
  onSelectCategory: (categoryId: CategoryId) => void;
  onOpenTracker: () => void;
}

export const StorefrontHeader: React.FC<StorefrontHeaderProps> = ({
  headerConfig,
  storeInfo,
  categories,
  activeCategoryId,
  isRailDocked,
  isSearching,
  isMobileFrame,
  whatsappHref,
  recentOrderRef,
  fulfillmentSummary,
  freePostageMin,
  currency,
  onBrandClick,
  onSelectCategory,
  onOpenTracker,
}) => {
  const storeName = storeInfo?.name || 'Atelier KL';
  const navHidden = !headerConfig.showNavLinks || isRailDocked || isSearching;
  const isBranded = headerConfig.style === 'branded';

  const renderActions = (variant: 'surface' | 'branded' | 'minimal' = 'surface') => {
    const btnClasses =
      variant === 'branded'
        ? 'border border-current/25 bg-black/10 hover:bg-black/20 text-[var(--theme-primary-ink)]'
        : variant === 'minimal'
        ? 'border border-transparent hover:border-[var(--theme-border)] hover:bg-[var(--theme-rail)] text-[var(--theme-ink)]'
        : 'border border-[var(--theme-border-strong)] bg-[var(--theme-card)] hover:bg-[var(--theme-rail)] text-[var(--theme-ink)]';

    const packageIconClass =
      variant === 'branded'
        ? 'text-[var(--theme-primary-ink)]/80'
        : 'text-[var(--theme-muted)]';

    const whatsappIconClass =
      variant === 'branded' ? 'text-[var(--theme-primary-ink)]' : 'text-[#16A34A]';

    return (
      <div className="flex items-center gap-2 shrink-0">
        {headerConfig.showWhatsApp && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            title="Chat on WhatsApp"
            className={`h-9 ${
              isMobileFrame ? 'w-9 px-0' : 'w-9 sm:w-auto sm:px-3.5'
            } ${btnClasses} text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 active:scale-[0.98]`}
            style={{ borderRadius: 'var(--radius-btn)' }}
          >
            <WhatsAppIcon className={`w-3.5 h-3.5 ${whatsappIconClass} shrink-0`} />
            {!isMobileFrame && <span className="hidden sm:inline">WhatsApp</span>}
          </a>
        )}
        <button
          type="button"
          onClick={onOpenTracker}
          aria-label={recentOrderRef ? `Track order #${recentOrderRef}` : 'Track order'}
          className={`h-9 px-3.5 ${btnClasses} text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums active:scale-[0.98]`}
          style={{ borderRadius: 'var(--radius-btn)' }}
        >
          <Package className={`w-3.5 h-3.5 ${packageIconClass} shrink-0`} aria-hidden="true" />
          <span>{recentOrderRef ? `Track #${recentOrderRef}` : 'Track Order'}</span>
        </button>
      </div>
    );
  };

  const renderCategoryNav = (
    maxItems: number,
    variant: 'surface' | 'branded' = 'surface'
  ) => {
    if (isMobileFrame || !headerConfig.showNavLinks) return null;

    return (
      <nav
        aria-label="Primary categories"
        aria-hidden={navHidden}
        className={`hidden md:flex items-center gap-6 text-[13.5px] font-medium min-w-0 transition-all duration-200 ${
          variant === 'branded'
            ? 'text-[var(--theme-primary-ink)]/75'
            : 'text-[var(--theme-muted)]'
        } ${
          navHidden
            ? 'opacity-0 -translate-y-1 pointer-events-none select-none'
            : 'opacity-100 translate-y-0'
        }`}
      >
        {categories.slice(0, maxItems).map((cat) => {
          const active = !isSearching && activeCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              tabIndex={navHidden ? -1 : 0}
              onClick={() => onSelectCategory(cat.id)}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                variant === 'branded'
                  ? active
                    ? 'text-[var(--theme-primary-ink)] border-[var(--theme-primary-ink)] font-semibold'
                    : 'border-transparent hover:text-[var(--theme-primary-ink)] hover:border-current/40'
                  : active
                  ? 'text-[var(--theme-ink)] border-[var(--theme-primary)] font-semibold'
                  : 'border-transparent hover:text-[var(--theme-ink)] hover:border-[var(--theme-border-strong)]'
              }`}
            >
              {cat.railLabel}
            </button>
          );
        })}
      </nav>
    );
  };

  // =========================================================================
  // DESIGN 2: CENTERED EDITORIAL MASTHEAD
  // Symmetric 3-column boutique header with centered brand typography
  // =========================================================================
  if (headerConfig.style === 'centered') {
    return (
      <header className="shrink-0 z-30 bg-[var(--theme-page)]/95 backdrop-blur-md border-b border-[var(--theme-border)] transition-colors duration-200">
        <div
          className={`max-w-[1240px] mx-auto w-full h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 ${
            !isMobileFrame ? 'md:grid md:grid-cols-[1fr_auto_1fr]' : ''
          }`}
        >
          {/* Left: Subtle Category Links (Desktop only, auto-hides when rail docks) */}
          {!isMobileFrame && (
            <div className="hidden md:flex items-center justify-start min-w-0">
              {renderCategoryNav(4, 'surface')}
            </div>
          )}

          {/* Center: Editorial Store Wordmark */}
          <button
            type="button"
            onClick={onBrandClick}
            className={`font-store-display text-[20px] sm:text-[22px] font-bold tracking-[0.04em] uppercase text-[var(--theme-ink)] hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] ${
              !isMobileFrame ? 'md:justify-self-center' : ''
            }`}
          >
            {storeName}
          </button>

          {/* Right: Clean Minimal WhatsApp + Track Order */}
          <div className="flex items-center justify-end shrink-0">
            {renderActions('minimal')}
          </div>
        </div>
      </header>
    );
  }

  // =========================================================================
  // DESIGN 3: FLOATING GLASS BAR
  // Elevated inset card header with translucent glass backdrop
  // =========================================================================
  if (headerConfig.style === 'floating') {
    return (
      <header className="shrink-0 z-30 bg-[var(--theme-page)] pt-2.5 pb-2 px-3 sm:px-6 lg:px-8 transition-colors duration-200">
        <div
          className="max-w-[1240px] mx-auto w-full h-14 px-3.5 sm:px-5 bg-[var(--theme-card)]/95 backdrop-blur-md border border-[var(--theme-border-strong)] shadow-[0_6px_24px_rgba(0,0,0,0.06)] flex items-center justify-between gap-6"
          style={{ borderRadius: 'var(--radius-card)' }}
        >
          <button
            type="button"
            onClick={onBrandClick}
            className="font-store-display text-[18px] sm:text-[19px] font-bold tracking-[-0.025em] text-[var(--theme-ink)] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
          >
            <span
              className="w-6 h-6 bg-[var(--theme-primary)] text-[var(--theme-primary-ink)] text-[11px] font-bold inline-flex items-center justify-center shrink-0"
              style={{ borderRadius: 'var(--radius-btn)' }}
              aria-hidden="true"
            >
              {storeName.trim().charAt(0).toUpperCase()}
            </span>
            <span>{storeName}</span>
          </button>

          {renderCategoryNav(5, 'surface')}

          {renderActions('surface')}
        </div>
      </header>
    );
  }

  // =========================================================================
  // DESIGN 4: BRANDED ACCENT HEADER
  // Full-bleed primary brand color header with automatic WCAG contrast ink
  // =========================================================================
  if (isBranded) {
    return (
      <header className="shrink-0 z-30 bg-[var(--theme-primary)] text-[var(--theme-primary-ink)] shadow-[0_2px_12px_rgba(0,0,0,0.08)] transition-colors duration-200">
        <div className="max-w-[1240px] mx-auto w-full h-15 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={onBrandClick}
            className="font-store-display text-[19px] sm:text-[20px] font-bold tracking-[-0.025em] text-[var(--theme-primary-ink)] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          >
            {storeName}
          </button>

          {renderCategoryNav(5, 'branded')}

          {renderActions('branded')}
        </div>
      </header>
    );
  }

  // =========================================================================
  // DESIGN 5: ANNOUNCEMENT + RETAIL BAR
  // Slim top promo/fulfillment strip paired with crisp main navigation bar
  // =========================================================================
  if (headerConfig.style === 'announcement') {
    const customAnnouncement = headerConfig.announcementText.trim();
    const defaultAnnouncement =
      storeInfo?.liveNotice?.trim() ||
      (freePostageMin !== null
        ? `Free postage on orders ${currency} ${freePostageMin.toFixed(0)}+ · ${fulfillmentSummary}`
        : `${fulfillmentSummary} · DuitNow QR & Pay on Pickup`);
    const announcementLine = customAnnouncement || defaultAnnouncement;

    return (
      <header className="shrink-0 z-30 transition-colors duration-200">
        {/* Slim Announcement Strip */}
        <div className="bg-[var(--theme-primary)] text-[var(--theme-primary-ink)] px-4 py-1.5 text-center">
          <p className="max-w-[1240px] mx-auto text-[11.5px] font-medium tracking-[0.01em] truncate">
            {announcementLine}
          </p>
        </div>

        {/* Main Navigation Row */}
        <div className="bg-[var(--theme-page)]/95 backdrop-blur-md border-b border-[var(--theme-border)]">
          <div className="max-w-[1240px] mx-auto w-full h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={onBrandClick}
              className="font-store-display text-[19px] sm:text-[20px] font-bold tracking-[-0.025em] text-[var(--theme-ink)] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
            >
              {storeName}
            </button>

            {renderCategoryNav(5, 'surface')}

            {renderActions('surface')}
          </div>
        </div>
      </header>
    );
  }

  // =========================================================================
  // DESIGN 1: CLASSIC 3-ZONE BAR (Default)
  // =========================================================================
  return (
    <header className="shrink-0 z-30 bg-[var(--theme-page)]/95 backdrop-blur-md border-b border-[var(--theme-border)] transition-colors duration-200">
      <div className="max-w-[1240px] mx-auto w-full h-15 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={onBrandClick}
          className="font-store-display text-[19px] sm:text-[20px] font-bold tracking-[-0.025em] text-[var(--theme-ink)] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
        >
          {storeName}
        </button>

        {renderCategoryNav(5, 'surface')}

        {renderActions('surface')}
      </div>
    </header>
  );
};
