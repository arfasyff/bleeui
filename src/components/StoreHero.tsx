import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Clock, MapPin, Share2 } from 'lucide-react';
import { ProductIllustration } from './illustrations/MenuIllustrations';
import { PWAInstallButton } from './PWAInstallButton';
import type { CategoryId, MenuCategory, MenuItem, StoreInfo } from '../types/menu';
import { DEFAULT_STOREFRONT_CONFIG, type StorefrontConfig } from '../types/storefrontConfig';

export interface StoreSocialLink {
  id: string;
  href: string;
  label: string;
  icon: React.ReactNode;
}

interface StoreHeroProps {
  storeInfo: StoreInfo | null;
  categories: MenuCategory[];
  heroConfig?: StorefrontConfig['hero'];
  onSelectCategory?: (categoryId: CategoryId) => void;
  onSelectProduct?: (item: MenuItem) => void;
  onExploreCatalog?: () => void;
  socialLinks?: StoreSocialLink[];
  recentOrderRef?: string | null;
  onOpenTracker?: () => void;
  onShareStore?: () => void;
  onInstalled?: () => void;
}

function getStoreInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'ST';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
}

function extractShortArea(address?: string | null): string | null {
  if (!address?.trim()) return null;
  const parts = address
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const cleaned = parts
      .slice(-2)
      .map((seg) => seg.replace(/^\d{5}\s+/, '').trim())
      .filter(Boolean);
    if (cleaned.length > 0) return cleaned.join(', ');
  }
  return parts[0] ?? null;
}

export const StoreHero: React.FC<StoreHeroProps> = ({
  storeInfo,
  categories,
  heroConfig = DEFAULT_STOREFRONT_CONFIG.hero,
  onSelectCategory,
  onSelectProduct,
  onExploreCatalog,
  socialLinks = [],
  onShareStore,
  onInstalled,
}) => {
  const [coverError, setCoverError] = useState(false);

  useEffect(() => {
    setCoverError(false);
  }, [storeInfo?.heroImageUrl]);

  const storeName = storeInfo?.name?.trim() || 'Atelier KL';
  const isOpen = storeInfo?.isOpen !== false;
  const bio = heroConfig.showBio ? storeInfo?.heroSubtitle?.trim() || null : null;
  const liveNotice = heroConfig.showLiveNotice ? storeInfo?.liveNotice?.trim() || null : null;
  const coverUrl =
    heroConfig.showCover && !coverError && storeInfo?.heroImageUrl
      ? storeInfo.heroImageUrl
      : null;
  const initials = useMemo(() => getStoreInitials(storeName), [storeName]);

  const totalItemCount = useMemo(
    () => categories.reduce((sum, cat) => sum + cat.items.length, 0),
    [categories]
  );

  const shortArea = useMemo(
    () => (heroConfig.showLocation ? extractShortArea(storeInfo?.pickupAddress) : null),
    [heroConfig.showLocation, storeInfo?.pickupAddress]
  );

  const mapsUrl =
    storeInfo?.pickupLat && storeInfo?.pickupLng
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${storeInfo.pickupLat},${storeInfo.pickupLng}`
        )}`
      : storeInfo?.pickupAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          storeInfo.pickupAddress
        )}`
      : null;

  const ctaLabel = heroConfig.ctaLabel.trim() || 'Explore Collection';
  const currency = storeInfo?.currency || 'RM';

  const featuredProducts = useMemo(() => {
    const all = categories.flatMap((c) => c.items);
    const withImages = all.filter((item) => Boolean(item.imageUrl));
    return withImages.length > 0 ? withImages.slice(0, 3) : all.slice(0, 3);
  }, [categories]);

  const spotlightProduct = featuredProducts[0] ?? null;

  const renderNoticeBar = (className = 'mt-5') => {
    if (!isOpen) {
      return (
        <div
          className={`${className} px-3.5 py-2.5 bg-[var(--theme-rail)] border border-[var(--theme-border)] flex items-center gap-2 text-[12.5px] text-[var(--theme-muted)]`}
          style={{ borderRadius: 'var(--radius-btn)' }}
        >
          <Clock className="w-3.5 h-3.5 text-[var(--theme-subtle)] shrink-0" aria-hidden="true" />
          <span className="truncate">
            Currently closed for new orders — browse the catalog or message us on WhatsApp.
          </span>
        </div>
      );
    }
    if (!liveNotice) return null;
    return (
      <div
        className={`${className} px-3.5 py-2.5 bg-[var(--theme-rail)] border border-[var(--theme-border)] flex items-center gap-2 text-[12.5px] text-[var(--theme-muted)]`}
        style={{ borderRadius: 'var(--radius-btn)' }}
      >
        <span className="font-semibold text-[var(--theme-ink)] shrink-0">Notice</span>
        <span className="text-[var(--theme-border-strong)] shrink-0" aria-hidden="true">
          ·
        </span>
        <p className="truncate">{liveNotice}</p>
      </div>
    );
  };

  const renderMetaLine = (inverted = false) => {
    const textCls = inverted ? 'text-white/80' : 'text-[var(--theme-subtle)]';
    const sepCls = inverted ? 'text-white/40' : 'text-[var(--theme-border-strong)]';
    const linkCls = inverted
      ? 'text-white/90 hover:text-white underline-offset-2 hover:underline'
      : 'text-[var(--theme-muted)] hover:text-[var(--theme-ink)] underline-offset-2 hover:underline';

    return (
      <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] ${textCls}`}>
        <span className={`font-medium ${inverted ? 'text-white' : 'text-[var(--theme-ink)]'}`}>
          {isOpen ? 'Open for orders' : 'Closed'}
        </span>
        {shortArea && (
          <>
            <span className={sepCls} aria-hidden="true">
              ·
            </span>
            {mapsUrl ? (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 transition-colors ${linkCls}`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{shortArea}</span>
              </a>
            ) : (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{shortArea}</span>
              </span>
            )}
          </>
        )}
        {totalItemCount > 0 && (
          <>
            <span className={sepCls} aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">
              {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
            </span>
          </>
        )}
      </div>
    );
  };

  const renderUtilityActions = (inverted = false) => {
    if (!heroConfig.showSocialLinks && !onShareStore) return null;

    const iconBtnCls = inverted
      ? 'w-9 h-9 border border-white/25 bg-black/25 hover:bg-black/40 text-white inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer backdrop-blur-sm'
      : 'w-9 h-9 border border-[var(--theme-border)] bg-[var(--theme-card)] hover:bg-[var(--theme-rail)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer';

    return (
      <div className="flex flex-wrap items-center gap-2">
        {heroConfig.showSocialLinks &&
          socialLinks.map((link) => (
            <a
              key={link.id}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.label}
              title={link.label}
              className={iconBtnCls}
              style={{ borderRadius: 'var(--radius-btn)' }}
            >
              {link.icon}
            </a>
          ))}
        <PWAInstallButton variant="compact" onInstalled={onInstalled} />
        {onShareStore && (
          <button
            type="button"
            onClick={onShareStore}
            aria-label="Share store link"
            title="Share store link"
            className={iconBtnCls}
            style={{ borderRadius: 'var(--radius-btn)' }}
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  };

  // =========================================================================
  // LAYOUT 1: SPLIT HERO (Editorial 2-column desktop, stacked mobile)
  // =========================================================================
  if (heroConfig.layout === 'split') {
    const minHeightCls =
      heroConfig.height === 'compact'
        ? 'lg:min-h-[300px]'
        : heroConfig.height === 'tall'
        ? 'lg:min-h-[460px]'
        : 'lg:min-h-[370px]';

    const mediaAspectCls =
      heroConfig.height === 'compact'
        ? 'aspect-[16/10] lg:aspect-auto'
        : heroConfig.height === 'tall'
        ? 'aspect-[4/3] lg:aspect-auto'
        : 'aspect-[16/11] lg:aspect-auto';

    return (
      <section aria-label={`${storeName} hero`} className="pt-6 sm:pt-8 pb-6">
        <div
          className={`grid grid-cols-1 ${
            coverUrl ? 'lg:grid-cols-12' : 'lg:grid-cols-1'
          } gap-6 lg:gap-10 items-stretch ${minHeightCls}`}
        >
          {/* Left Narrative Column */}
          <div
            className={`${
              coverUrl ? 'lg:col-span-6' : 'max-w-2xl'
            } flex flex-col justify-between gap-6 py-1`}
          >
            <div className="space-y-4">
              {renderMetaLine(false)}
              <h1 className="font-store-display text-[clamp(2rem,4vw,3.35rem)] font-bold tracking-[-0.03em] text-[var(--theme-ink)] leading-[1.06] [text-wrap:balance]">
                {storeName}
              </h1>
              {bio && (
                <p className="text-[15px] sm:text-[16px] text-[var(--theme-muted)] leading-[1.6] max-w-[52ch]">
                  {bio}
                </p>
              )}

              <div className="pt-1 flex flex-wrap items-center gap-3">
                {onExploreCatalog && (
                  <button
                    type="button"
                    onClick={onExploreCatalog}
                    className="h-11 px-5 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-ink)] text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ borderRadius: 'var(--radius-btn)' }}
                  >
                    <span>{ctaLabel}</span>
                    <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
                {renderUtilityActions(false)}
              </div>
            </div>

            {renderNoticeBar('mt-2')}
          </div>

          {/* Right Framed Cover Photography */}
          {coverUrl && (
            <div className="lg:col-span-6">
              <div
                className={`relative w-full h-full ${mediaAspectCls} overflow-hidden bg-[var(--theme-rail)] border border-[var(--theme-border)]`}
                style={{ borderRadius: 'var(--radius-card)' }}
              >
                <img
                  src={coverUrl}
                  alt={`${storeName} showcase`}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  onError={() => setCoverError(true)}
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // LAYOUT 2: EDITORIAL FULL-BLEED BANNER (Measured scrim + headline overlay)
  // =========================================================================
  if (heroConfig.layout === 'editorial') {
    const heightCls =
      heroConfig.height === 'compact'
        ? 'min-h-[240px] sm:min-h-[300px]'
        : heroConfig.height === 'tall'
        ? 'min-h-[360px] sm:min-h-[460px]'
        : 'min-h-[300px] sm:min-h-[370px]';

    return (
      <section aria-label={`${storeName} hero`} className="pt-5 sm:pt-6 pb-5">
        <div
          className={`relative w-full ${heightCls} overflow-hidden border border-[var(--theme-border)] flex flex-col justify-end`}
          style={{ borderRadius: 'var(--radius-card)' }}
        >
          {coverUrl ? (
            <>
              <img
                src={coverUrl}
                alt={`${storeName} cover`}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                onError={() => setCoverError(true)}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/42 to-black/15"
              />
            </>
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[var(--theme-primary)] via-[var(--theme-banner-end)] to-black/80"
            />
          )}

          <div className="relative z-10 p-6 sm:p-9 md:p-11 flex flex-col gap-3.5 max-w-2xl">
            {renderMetaLine(true)}
            <h1 className="font-store-display text-[clamp(2rem,4.2vw,3.4rem)] font-bold tracking-[-0.025em] text-white leading-[1.06] [text-wrap:balance]">
              {storeName}
            </h1>
            {bio && (
              <p className="text-[14.5px] sm:text-[15.5px] text-white/85 leading-[1.55] max-w-[54ch]">
                {bio}
              </p>
            )}
            <div className="pt-1.5 flex flex-wrap items-center gap-2.5">
              {onExploreCatalog && (
                <button
                  type="button"
                  onClick={onExploreCatalog}
                  className="h-10 px-5 bg-white hover:bg-white/90 text-[#141416] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ borderRadius: 'var(--radius-btn)' }}
                >
                  <span>{ctaLabel}</span>
                  <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              )}
              {renderUtilityActions(true)}
            </div>
          </div>
        </div>
        {renderNoticeBar('mt-4')}
      </section>
    );
  }

  // =========================================================================
  // LAYOUT 3: SOCIAL PROFILE HERO (Cover banner + overlapping avatar)
  // =========================================================================
  if (heroConfig.layout === 'profile') {
    const coverHeightCls =
      heroConfig.height === 'compact'
        ? 'h-[130px] sm:h-[180px]'
        : heroConfig.height === 'tall'
        ? 'h-[200px] sm:h-[300px]'
        : 'h-[160px] sm:h-[230px]';

    return (
      <section aria-label={`${storeName} store profile`} className="pt-4 sm:pt-6 pb-5">
        <div
          className={`relative w-full ${coverHeightCls} overflow-hidden border border-[var(--theme-border)] bg-[var(--theme-rail)]`}
          style={{ borderRadius: 'var(--radius-card)' }}
        >
          {coverUrl ? (
            <>
              <img
                src={coverUrl}
                alt={`${storeName} cover`}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                onError={() => setCoverError(true)}
                className="w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent"
              />
            </>
          ) : (
            <div
              aria-hidden="true"
              className="w-full h-full bg-gradient-to-br from-[var(--theme-primary)] to-[var(--theme-banner-end)] opacity-90"
            />
          )}
        </div>

        <div className="px-2 sm:px-4">
          <div className="relative z-10 -mt-[42px] sm:-mt-[50px] flex flex-wrap items-end justify-between gap-4">
            <div className="w-[84px] h-[84px] sm:w-[100px] sm:h-[100px] rounded-full bg-[var(--theme-page)] p-1.5 border border-[var(--theme-border)] shrink-0">
              <div className="w-full h-full rounded-full bg-[var(--theme-primary)] text-[var(--theme-primary-ink)] flex items-center justify-center select-none">
                <span className="font-store-display text-[24px] sm:text-[28px] font-bold tracking-tight">
                  {initials}
                </span>
              </div>
            </div>

            <div className="pb-1">{renderUtilityActions(false)}</div>
          </div>

          <div className="mt-3.5 space-y-2">
            <h1 className="font-store-display text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-[var(--theme-ink)] leading-tight">
              {storeName}
            </h1>
            {renderMetaLine(false)}
            {bio && (
              <p className="text-[14px] sm:text-[15px] text-[var(--theme-muted)] leading-relaxed max-w-2xl">
                {bio}
              </p>
            )}
          </div>

          {renderNoticeBar('mt-4')}
        </div>
      </section>
    );
  }

  // =========================================================================
  // LAYOUT 5: CENTERED BOUTIQUE (Centered editorial copy over background cover)
  // =========================================================================
  if (heroConfig.layout === 'centered') {
    const minHeightCls =
      heroConfig.height === 'compact'
        ? 'min-h-[250px] sm:min-h-[300px] py-10 sm:py-12'
        : heroConfig.height === 'tall'
        ? 'min-h-[380px] sm:min-h-[480px] py-14 sm:py-20'
        : 'min-h-[310px] sm:min-h-[390px] py-12 sm:py-16';

    const hasBgCover = Boolean(coverUrl);

    return (
      <section aria-label={`${storeName} hero`} className="pt-5 sm:pt-6 pb-5">
        <div
          className={`relative w-full ${minHeightCls} px-6 sm:px-10 overflow-hidden border border-[var(--theme-border)] flex flex-col items-center justify-center text-center ${
            hasBgCover ? 'bg-[#141416]' : 'bg-[var(--theme-rail)]'
          }`}
          style={{ borderRadius: 'var(--radius-card)' }}
        >
          {hasBgCover && (
            <>
              <img
                src={coverUrl!}
                alt={`${storeName} background showcase`}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                onError={() => setCoverError(true)}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/52 to-black/62"
              />
            </>
          )}

          <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center gap-3.5 sm:gap-4">
            <div className="flex justify-center">{renderMetaLine(hasBgCover)}</div>
            <h1
              className={`font-store-display text-[clamp(2.15rem,4.4vw,3.55rem)] font-bold tracking-[-0.03em] leading-[1.05] [text-wrap:balance] ${
                hasBgCover ? 'text-white drop-shadow-xs' : 'text-[var(--theme-ink)]'
              }`}
            >
              {storeName}
            </h1>
            {bio && (
              <p
                className={`text-[14.5px] sm:text-[16px] leading-[1.6] max-w-[50ch] ${
                  hasBgCover ? 'text-white/90' : 'text-[var(--theme-muted)]'
                }`}
              >
                {bio}
              </p>
            )}
            <div className="pt-1.5 flex flex-wrap items-center justify-center gap-2.5">
              {onExploreCatalog && (
                <button
                  type="button"
                  onClick={onExploreCatalog}
                  className={`h-11 px-6 text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                    hasBgCover
                      ? 'bg-white hover:bg-white/90 text-[#141416] shadow-sm'
                      : 'bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-ink)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-btn)' }}
                >
                  <span>{ctaLabel}</span>
                  <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              )}
              {renderUtilityActions(hasBgCover)}
            </div>
          </div>
        </div>

        {renderNoticeBar('mt-4')}
      </section>
    );
  }

  // =========================================================================
  // LAYOUT 6: LOOKBOOK MOSAIC (Narrative left + 3-tile editorial collage right)
  // =========================================================================
  if (heroConfig.layout === 'collage') {
    const mosaicHeightCls =
      heroConfig.height === 'compact'
        ? 'lg:min-h-[300px]'
        : heroConfig.height === 'tall'
        ? 'lg:min-h-[460px]'
        : 'lg:min-h-[380px]';

    const showBento = heroConfig.showCover;

    return (
      <section aria-label={`${storeName} lookbook hero`} className="pt-6 sm:pt-8 pb-6">
        <div
          className={`grid grid-cols-1 ${
            showBento ? 'lg:grid-cols-12' : 'lg:grid-cols-1'
          } gap-6 lg:gap-8 items-stretch ${mosaicHeightCls}`}
        >
          {/* Left Narrative */}
          <div
            className={`${
              showBento ? 'lg:col-span-5' : 'max-w-2xl'
            } flex flex-col justify-between gap-5 py-1`}
          >
            <div className="space-y-4">
              {renderMetaLine(false)}
              <h1 className="font-store-display text-[clamp(2rem,3.8vw,3.15rem)] font-bold tracking-[-0.03em] text-[var(--theme-ink)] leading-[1.06] [text-wrap:balance]">
                {storeName}
              </h1>
              {bio && (
                <p className="text-[14.5px] sm:text-[15.5px] text-[var(--theme-muted)] leading-[1.6] max-w-[46ch]">
                  {bio}
                </p>
              )}
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                {onExploreCatalog && (
                  <button
                    type="button"
                    onClick={onExploreCatalog}
                    className="h-11 px-5 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-ink)] text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ borderRadius: 'var(--radius-btn)' }}
                  >
                    <span>{ctaLabel}</span>
                    <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
                {renderUtilityActions(false)}
              </div>
            </div>
            {renderNoticeBar('mt-1')}
          </div>

          {/* Right 3-Tile Asymmetric Bento (Single Cover Image Split Across 3 Frames) */}
          {showBento && (
            <div className="lg:col-span-7 grid grid-cols-12 gap-2.5 sm:gap-3 min-h-[240px] sm:min-h-[320px]">
              {/* Primary Left Bento Frame (7/12 width, full height) */}
              <div
                className="col-span-7 relative overflow-hidden bg-[var(--theme-rail)] border border-[var(--theme-border)]"
                style={{ borderRadius: 'var(--radius-card)' }}
              >
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt={`${storeName} featured visual`}
                    referrerPolicy="no-referrer"
                    loading="eager"
                    decoding="async"
                    onError={() => setCoverError(true)}
                    className="absolute top-0 left-0 w-[171.43%] max-w-none h-full object-cover object-center"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="w-full h-full bg-gradient-to-br from-[var(--theme-primary)] to-[var(--theme-banner-end)] opacity-95"
                  />
                )}
              </div>

              {/* Two Stacked Right Bento Frames (5/12 width, top & bottom halves) */}
              <div className="col-span-5 grid grid-rows-2 gap-2.5 sm:gap-3">
                <div
                  className="relative overflow-hidden bg-[var(--theme-rail)] border border-[var(--theme-border)]"
                  style={{ borderRadius: 'var(--radius-card)' }}
                >
                  {coverUrl ? (
                    <img
                      src={coverUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      loading="eager"
                      decoding="async"
                      onError={() => setCoverError(true)}
                      className="absolute top-0 -left-[140%] w-[240%] max-w-none h-[200%] object-cover object-center"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-full h-full bg-gradient-to-br from-[var(--theme-primary)] to-[var(--theme-banner-end)] opacity-80"
                    />
                  )}
                </div>

                <div
                  className="relative overflow-hidden bg-[var(--theme-rail)] border border-[var(--theme-border)]"
                  style={{ borderRadius: 'var(--radius-card)' }}
                >
                  {coverUrl ? (
                    <img
                      src={coverUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      loading="eager"
                      decoding="async"
                      onError={() => setCoverError(true)}
                      className="absolute bottom-0 -left-[140%] w-[240%] max-w-none h-[200%] object-cover object-center"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-full h-full bg-gradient-to-br from-[var(--theme-primary)] to-[var(--theme-banner-end)] opacity-65"
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // LAYOUT 7: FEATURED DROP SPOTLIGHT (Store narrative + clickable hero item)
  // =========================================================================
  if (heroConfig.layout === 'spotlight') {
    const padCls =
      heroConfig.height === 'compact'
        ? 'p-5 sm:p-7'
        : heroConfig.height === 'tall'
        ? 'p-6 sm:p-11'
        : 'p-6 sm:p-9';

    return (
      <section aria-label={`${storeName} featured spotlight`} className="pt-5 sm:pt-7 pb-6">
        <div
          className={`bg-[var(--theme-rail)] border border-[var(--theme-border)] ${padCls}`}
          style={{ borderRadius: 'var(--radius-card)' }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            {/* Left Copy & Brand Story */}
            <div className="lg:col-span-7 space-y-4">
              {renderMetaLine(false)}
              <h1 className="font-store-display text-[clamp(2rem,4vw,3.3rem)] font-bold tracking-[-0.03em] text-[var(--theme-ink)] leading-[1.06] [text-wrap:balance]">
                {storeName}
              </h1>
              {bio && (
                <p className="text-[15px] sm:text-[16px] text-[var(--theme-muted)] leading-[1.6] max-w-[50ch]">
                  {bio}
                </p>
              )}
              <div className="pt-1 flex flex-wrap items-center gap-3">
                {onExploreCatalog && (
                  <button
                    type="button"
                    onClick={onExploreCatalog}
                    className="h-11 px-5 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-ink)] text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ borderRadius: 'var(--radius-btn)' }}
                  >
                    <span>{ctaLabel}</span>
                    <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
                {renderUtilityActions(false)}
              </div>
            </div>

            {/* Right Interactive Featured Product Card */}
            <div className="lg:col-span-5">
              {spotlightProduct ? (
                <button
                  type="button"
                  onClick={() => onSelectProduct?.(spotlightProduct)}
                  className="group w-full bg-[var(--theme-card)] border border-[var(--theme-border-strong)] p-3 sm:p-3.5 text-left transition-all hover:shadow-[0_14px_34px_rgba(0,0,0,0.08)] cursor-pointer block"
                  style={{ borderRadius: 'var(--radius-card)' }}
                >
                  <div
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--theme-rail)] mb-3"
                    style={{ borderRadius: 'var(--radius-btn)' }}
                  >
                    {spotlightProduct.imageUrl ? (
                      <img
                        src={spotlightProduct.imageUrl}
                        alt={spotlightProduct.title}
                        referrerPolicy="no-referrer"
                        loading="eager"
                        decoding="async"
                        className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : coverUrl ? (
                      <img
                        src={coverUrl}
                        alt={spotlightProduct.title}
                        referrerPolicy="no-referrer"
                        loading="eager"
                        decoding="async"
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-6">
                        <div className="w-28 h-28">
                          <ProductIllustration type={spotlightProduct.illustration} />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-start justify-between gap-3 px-0.5">
                    <div className="min-w-0">
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--theme-subtle)]">
                        Featured Piece
                      </span>
                      <p className="text-[15px] font-bold text-[var(--theme-ink)] truncate mt-0.5">
                        {spotlightProduct.title}
                      </p>
                      <p className="text-[13.5px] font-semibold text-[var(--theme-muted)] tabular-nums mt-0.5">
                        {spotlightProduct.displayPrice ||
                          `${currency} ${spotlightProduct.price.toFixed(2)}`}
                      </p>
                    </div>
                    <span
                      className="w-9 h-9 bg-[var(--theme-rail)] group-hover:bg-[var(--theme-primary)] text-[var(--theme-ink)] group-hover:text-[var(--theme-primary-ink)] inline-flex items-center justify-center transition-colors shrink-0 mt-1"
                      style={{ borderRadius: 'var(--radius-btn)' }}
                    >
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              ) : (
                coverUrl && (
                  <div
                    className="aspect-[4/3] w-full overflow-hidden border border-[var(--theme-border)] bg-[var(--theme-card)]"
                    style={{ borderRadius: 'var(--radius-card)' }}
                  >
                    <img
                      src={coverUrl}
                      alt={`${storeName} showcase`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {renderNoticeBar('mt-4')}
      </section>
    );
  }

  // =========================================================================
  // LAYOUT 8: MAGAZINE POSTER (Un-dimmed cover + overlapping surface card)
  // =========================================================================
  if (heroConfig.layout === 'magazine') {
    const mediaHeightCls =
      heroConfig.height === 'compact'
        ? 'h-[220px] sm:h-[290px]'
        : heroConfig.height === 'tall'
        ? 'h-[320px] sm:h-[440px]'
        : 'h-[260px] sm:h-[360px]';

    return (
      <section aria-label={`${storeName} magazine hero`} className="pt-5 sm:pt-7 pb-6">
        <div className="relative">
          {/* Un-dimmed Primary Visual anchored to left 9 columns on desktop */}
          <div
            className={`w-full lg:w-[78%] ${mediaHeightCls} overflow-hidden border border-[var(--theme-border)] bg-[var(--theme-rail)]`}
            style={{ borderRadius: 'var(--radius-card)' }}
          >
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={`${storeName} editorial cover`}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                onError={() => setCoverError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[var(--theme-primary)] via-[var(--theme-banner-end)] to-black/75" />
            )}
          </div>

          {/* Overlapping Editorial Story Card */}
          <div
            className="relative z-10 -mt-12 mx-3 sm:mx-6 lg:mx-0 lg:mt-0 lg:absolute lg:right-0 lg:bottom-6 lg:w-[440px] max-w-full bg-[var(--theme-card)] border border-[var(--theme-border-strong)] p-5 sm:p-7 shadow-[0_18px_42px_rgba(0,0,0,0.1)] space-y-3.5"
            style={{ borderRadius: 'var(--radius-card)' }}
          >
            {renderMetaLine(false)}
            <h1 className="font-store-display text-[clamp(1.75rem,3.2vw,2.55rem)] font-bold tracking-[-0.025em] text-[var(--theme-ink)] leading-[1.08] [text-wrap:balance]">
              {storeName}
            </h1>
            {bio && (
              <p className="text-[14px] text-[var(--theme-muted)] leading-[1.55] line-clamp-3">
                {bio}
              </p>
            )}
            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              {onExploreCatalog && (
                <button
                  type="button"
                  onClick={onExploreCatalog}
                  className="h-10 px-5 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-ink)] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ borderRadius: 'var(--radius-btn)' }}
                >
                  <span>{ctaLabel}</span>
                  <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              )}
              {renderUtilityActions(false)}
            </div>
          </div>
        </div>

        {/* Clean Editorial Category Index Strip */}
        {categories.length > 0 && onSelectCategory && (
          <div className="mt-5 pt-4 border-t border-[var(--theme-border)] flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--theme-subtle)]">
              Departments
            </span>
            {categories.slice(0, 6).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="font-medium text-[var(--theme-muted)] hover:text-[var(--theme-ink)] transition-colors cursor-pointer"
              >
                {cat.railLabel}
              </button>
            ))}
          </div>
        )}

        {renderNoticeBar('mt-4')}
      </section>
    );
  }

  // =========================================================================
  // LAYOUT 4: MINIMAL HEADER (No cover — immediate catalog focus)
  // =========================================================================
  const paddingCls =
    heroConfig.height === 'compact'
      ? 'py-5'
      : heroConfig.height === 'tall'
      ? 'py-10 sm:py-12'
      : 'py-7 sm:py-9';

  return (
    <section
      aria-label={`${storeName} introduction`}
      className={`${paddingCls} border-b border-[var(--theme-border)]`}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-2.5 max-w-2xl">
          {renderMetaLine(false)}
          <h1 className="font-store-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold tracking-[-0.025em] text-[var(--theme-ink)] leading-[1.1] [text-wrap:balance]">
            {storeName}
          </h1>
          {bio && (
            <p className="text-[14.5px] sm:text-[15px] text-[var(--theme-muted)] leading-relaxed max-w-[58ch]">
              {bio}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {renderUtilityActions(false)}
        </div>
      </div>

      {renderNoticeBar('mt-5')}
    </section>
  );
};
