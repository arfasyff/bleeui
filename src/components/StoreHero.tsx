import React, { useMemo, useState } from 'react';
import { Clock, MapPin, Package, Share2 } from 'lucide-react';
import { WhatsAppIcon } from './icons/WhatsAppIcon';
import { PWAInstallButton } from './PWAInstallButton';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import type { CategoryId, MenuCategory, StoreInfo } from '../types/menu';

export interface StoreSocialLink {
  id: string;
  href: string;
  label: string;
  icon: React.ReactNode;
}

interface StoreHeroProps {
  storeInfo: StoreInfo | null;
  categories: MenuCategory[];
  onSelectCategory?: (categoryId: CategoryId) => void;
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
  socialLinks = [],
  recentOrderRef,
  onOpenTracker,
  onShareStore,
  onInstalled,
}) => {
  const [coverError, setCoverError] = useState(false);

  const storeName = storeInfo?.name?.trim() || 'Store';
  const isOpen = storeInfo?.isOpen !== false;
  const bio = storeInfo?.heroSubtitle?.trim() || null;
  const liveNotice = storeInfo?.liveNotice?.trim() || null;
  const coverUrl = !coverError && storeInfo?.heroImageUrl ? storeInfo.heroImageUrl : null;
  const initials = useMemo(() => getStoreInitials(storeName), [storeName]);

  const shortArea = useMemo(
    () => extractShortArea(storeInfo?.pickupAddress),
    [storeInfo?.pickupAddress]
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

  const hasWhatsApp = Boolean(storeInfo?.pickupPhone?.trim());

  return (
    <header aria-label={`${storeName} store profile`} className="pb-3.5">
      {/* Full-Width Cover Photo Banner */}
      <div className="relative w-full h-[136px] sm:h-[220px] md:h-[260px] lg:h-[300px] overflow-hidden border-b border-[var(--theme-border)] bg-[var(--theme-rail)]">
        {coverUrl ? (
          <>
            <img
              src={coverUrl}
              alt={`${storeName} cover`}
              loading="eager"
              decoding="async"
              onError={() => setCoverError(true)}
              className="w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/5 pointer-events-none"
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full bg-gradient-to-br from-[var(--theme-primary)] via-[var(--theme-banner-end)] to-[var(--theme-primary)] opacity-90"
          />
        )}

        {/* Track Order Button Docked Inside Cover Photo Top-Right */}
        {onOpenTracker && (
          <button
            type="button"
            onClick={onOpenTracker}
            aria-label={recentOrderRef ? `Track order #${recentOrderRef}` : 'Track order'}
            title={recentOrderRef ? `Track order #${recentOrderRef}` : 'Track order'}
            className="absolute top-3 right-3.5 sm:top-3.5 sm:right-5 z-10 h-8 px-3 rounded-full bg-white/90 hover:bg-white backdrop-blur-md border border-black/10 shadow-[0_2px_10px_rgba(24,28,25,0.10)] text-[#18181B] text-[11.5px] font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
          >
            {recentOrderRef ? (
              <span
                className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Package className="w-3.5 h-3.5 stroke-[2.1] text-[var(--theme-primary)] shrink-0" aria-hidden="true" />
            )}
            <span className="tabular-nums">
              {recentOrderRef ? `Track #${recentOrderRef}` : 'Track Order'}
            </span>
          </button>
        )}
      </div>

      {/* Overlapping Circular Profile Picture + Store Details */}
      <div className="px-3.5 md:px-7">
        <div className="relative z-10 -mt-[44px] sm:-mt-[54px] flex items-end justify-between gap-3">
          {/* Big Circular Profile Picture Overlapping Cover Photo */}
          <div className="relative shrink-0">
            <div className="w-[88px] h-[88px] sm:w-[108px] sm:h-[108px] rounded-full bg-[var(--theme-page)] p-[4px] shadow-[0_6px_22px_rgba(24,28,25,0.10)]">
              <div
                className={`w-full h-full rounded-full p-[2.5px] border-2 transition-colors ${
                  isOpen ? 'border-[var(--theme-primary)]' : 'border-[var(--theme-border-strong)]'
                }`}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-[var(--theme-primary)] text-white flex items-center justify-center select-none">
                  <span
                    aria-hidden="true"
                    className="font-display text-[26px] sm:text-[32px] font-bold tracking-tight"
                  >
                    {initials}
                  </span>
                </div>
              </div>
            </div>

            {/* Live Status Indicator Dot */}
            <span
              title={isOpen ? 'Open for orders' : 'Currently closed'}
              aria-label={isOpen ? 'Open for orders' : 'Currently closed'}
              className={`absolute bottom-1.5 right-1.5 w-3.5 h-3.5 rounded-full ring-[2.5px] ring-white ${
                isOpen ? 'bg-emerald-500' : 'bg-[#A1A1AA]'
              }`}
            />
          </div>

          {/* Right-Aligned WhatsApp, Social Links, Install & Share on Same Line Below Cover Edge */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 pb-1 min-w-0">
            {hasWhatsApp && (
              <a
                href={buildWhatsAppUrl(
                  `Hi ${storeName}, I need help with an order.`,
                  storeInfo!.pickupPhone!
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                title="Chat on WhatsApp"
                className="w-8 h-8 md:w-auto md:px-2.5 rounded-full bg-white hover:bg-[var(--theme-rail)] border border-[var(--theme-border-strong)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)] text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all shrink-0 whitespace-nowrap"
              >
                <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
                <span className="hidden md:inline">WhatsApp</span>
              </a>
            )}
            {socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={link.label}
                title={link.label}
                className="w-8 h-8 md:w-auto md:px-2.5 rounded-full bg-white hover:bg-[var(--theme-rail)] border border-[var(--theme-border-strong)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)] text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all shrink-0 whitespace-nowrap"
              >
                {link.icon}
                <span className="hidden md:inline">{link.label}</span>
              </a>
            ))}
            <PWAInstallButton variant="compact" onInstalled={onInstalled} />
            {onShareStore && (
              <button
                type="button"
                onClick={onShareStore}
                aria-label="Share store link"
                title="Share store link"
                className="w-8 h-8 rounded-full bg-white hover:bg-[var(--theme-rail)] border border-[var(--theme-border-strong)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)] flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Share2 className="w-3.5 h-3.5 stroke-[2.1]" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Store Name + Live Status */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <h1 className="font-display text-[21px] sm:text-[24px] font-bold tracking-[-0.025em] text-[var(--theme-ink)] leading-tight truncate">
            {storeName}
          </h1>
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold shrink-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-[#A1A1AA]'
              }`}
              aria-hidden="true"
            />
            <span className={isOpen ? 'text-emerald-700' : 'text-[var(--theme-subtle)]'}>
              {isOpen ? 'Open now' : 'Closed'}
            </span>
          </span>
        </div>

        {/* Concise Seller Bio */}
        {bio && (
          <p className="mt-1 text-[13px] text-[var(--theme-muted)] leading-snug line-clamp-2 max-w-xl">
            {bio}
          </p>
        )}

        {/* Location Anchor */}
        {shortArea && (
          <div className="mt-1.5 text-[12px] text-[var(--theme-subtle)]">
            {mapsUrl ? (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--theme-muted)] hover:text-[var(--theme-ink)] hover:underline underline-offset-2 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[var(--theme-subtle)] shrink-0" aria-hidden="true" />
                <span>{shortArea}</span>
              </a>
            ) : (
              <span className="inline-flex items-center gap-1 text-[var(--theme-muted)]">
                <MapPin className="w-3.5 h-3.5 text-[var(--theme-subtle)] shrink-0" aria-hidden="true" />
                <span>{shortArea}</span>
              </span>
            )}
          </div>
        )}

        {/* Subtle Today's Live Notice Strip */}
        {!isOpen ? (
          <div className="mt-3.5 px-3 py-2 rounded-xl bg-[var(--theme-rail)]/80 border border-[var(--theme-border)]/80 flex items-center gap-2 text-[12px] text-[var(--theme-muted)]">
            <Clock className="w-3.5 h-3.5 text-[var(--theme-subtle)] shrink-0" aria-hidden="true" />
            <span className="truncate">
              Temporarily closed for new orders — feel free to browse or message us on WhatsApp.
            </span>
          </div>
        ) : liveNotice ? (
          <div className="mt-3.5 px-3 py-2 rounded-xl bg-[var(--theme-rail)]/75 border border-[var(--theme-border)]/75 flex items-center gap-2 text-[12px]">
            <span
              className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0"
              aria-hidden="true"
            />
            <span className="font-semibold text-[var(--theme-ink)] shrink-0">Today</span>
            <span className="text-[var(--theme-border-strong)] shrink-0" aria-hidden="true">
              ·
            </span>
            <p className="text-[var(--theme-muted)] truncate">{liveNotice}</p>
          </div>
        ) : null}
      </div>
    </header>
  );
};
