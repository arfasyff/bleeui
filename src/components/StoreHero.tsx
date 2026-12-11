import React from 'react';
import { Bike, Headset, Link2, MapPin, Package, QrCode, Store } from 'lucide-react';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import type { CategoryId, MenuCategory, StoreInfo } from '../types/menu';

interface StoreHeroProps {
  storeInfo: StoreInfo | null;
  categories: MenuCategory[];
  onSelectCategory?: (categoryId: CategoryId) => void;
}

const DEFAULT_SUBTITLE =
  'Order directly online — select your items, choose fulfillment, and pay easily via DuitNow QR or WhatsApp.';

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
    return host.length > 18 ? 'Link' : host;
  } catch {
    return 'Link';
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

export const StoreHero: React.FC<StoreHeroProps> = ({ storeInfo, categories }) => {
  const storeName = storeInfo?.name?.trim() || 'Store';
  const storeInitials = storeName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
  const subtitle = storeInfo?.heroSubtitle?.trim() || DEFAULT_SUBTITLE;
  const coverUrl = storeInfo?.heroImageUrl || null;
  const isOpen = storeInfo?.isOpen ?? true;
  const currency = storeInfo?.currency || 'RM';
  const totalProducts = categories
    .filter((c) => c.id !== 'best-selling')
    .reduce((sum, c) => sum + c.items.length, 0);

  const socialLinks: Array<{ id: string; href: string; label: string; icon: React.ReactNode }> = [];
  const igHref = normalizeSocialUrl(storeInfo?.instagramUrl, 'instagram');
  if (igHref) {
    socialLinks.push({
      id: 'instagram',
      href: igHref,
      label: 'Instagram',
      icon: <InstagramIcon className="w-3.5 h-3.5 shrink-0" />,
    });
  }
  const threadsHref = normalizeSocialUrl(storeInfo?.threadsUrl, 'threads');
  if (threadsHref) {
    socialLinks.push({
      id: 'threads',
      href: threadsHref,
      label: 'Threads',
      icon: <ThreadsIcon className="w-3.5 h-3.5 shrink-0" />,
    });
  }
  const tiktokHref = normalizeSocialUrl(storeInfo?.tiktokUrl, 'tiktok');
  if (tiktokHref) {
    socialLinks.push({
      id: 'tiktok',
      href: tiktokHref,
      label: 'TikTok',
      icon: <TikTokIcon className="w-3.5 h-3.5 shrink-0" />,
    });
  }
  const customHref = normalizeSocialUrl(storeInfo?.customUrl, 'custom');
  if (customHref) {
    socialLinks.push({
      id: 'custom',
      href: customHref,
      label: getCustomLinkLabel(customHref),
      icon: <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    });
  }

  const locationLabel =
    storeInfo?.pickupAddress?.trim() || storeInfo?.deliveryAreaNote?.trim() || null;
  const locationMapsUrl =
    storeInfo?.pickupLat && storeInfo?.pickupLng
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${storeInfo.pickupLat},${storeInfo.pickupLng}`
        )}`
      : storeInfo?.pickupAddress?.trim()
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          storeInfo.pickupAddress.trim()
        )}`
      : null;

  const freePostageRm =
    storeInfo?.postageEnabled &&
    storeInfo.freePostageMinSen &&
    storeInfo.freePostageMinSen > 0
      ? Math.round(storeInfo.freePostageMinSen / 100)
      : null;

  const fulfillmentPills: Array<{ id: string; icon: React.ReactNode; label: string }> = [];
  if (storeInfo?.postageEnabled) {
    fulfillmentPills.push({
      id: 'postage',
      icon: <Package className="w-3 h-3 shrink-0" aria-hidden="true" />,
      label: freePostageRm ? `Free postage over ${currency} ${freePostageRm}` : 'Postage',
    });
  }
  if (storeInfo?.deliveryEnabled) {
    fulfillmentPills.push({
      id: 'delivery',
      icon: <Bike className="w-3 h-3 shrink-0" aria-hidden="true" />,
      label: storeInfo.deliveryAreaNote
        ? `Delivery · ${storeInfo.deliveryAreaNote}`
        : 'Local Delivery',
    });
  }
  if (storeInfo?.pickupEnabled ?? true) {
    fulfillmentPills.push({
      id: 'pickup',
      icon: <Store className="w-3 h-3 shrink-0" aria-hidden="true" />,
      label: 'Self-Pickup',
    });
  }
  fulfillmentPills.push({
    id: 'duitnow',
    icon: <QrCode className="w-3 h-3 shrink-0" aria-hidden="true" />,
    label: 'DuitNow QR',
  });

  return (
    <section
      aria-label={`${storeName} profile`}
      className="border-b border-[var(--theme-border)] bg-[var(--theme-page)] transition-colors duration-200"
    >
      {/* Top Cover Banner */}
      <div className="relative w-full h-[168px] sm:h-[270px] overflow-hidden bg-gradient-to-br from-[var(--theme-primary)] via-[var(--theme-banner-end)] to-[var(--theme-primary)]">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={`${storeName} cover`}
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.14),transparent_55%)]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/25 to-transparent"
        />
      </div>

      {/* Overlapping Avatar + Right-Side Minimalist Social Links */}
      <div className="px-4 sm:px-7 pb-4 sm:pb-5">
        <div className="flex items-start justify-between gap-3 relative z-10">
          <div className="-mt-9 sm:-mt-12 relative shrink-0">
            <div className="w-18 h-18 sm:w-24 sm:h-24 rounded-full ring-4 ring-[var(--theme-page)] bg-[var(--theme-primary)] text-white shadow-md flex items-center justify-center overflow-hidden select-none">
              <span className="font-display text-[24px] sm:text-[32px] font-extrabold tracking-tight leading-none">
                {storeInitials || 'S'}
              </span>
            </div>
            <span
              aria-label={isOpen ? 'Open for orders' : 'Currently closed'}
              title={isOpen ? 'Open for orders' : 'Currently closed'}
              className={`absolute bottom-0.5 right-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full ring-[3px] ring-[var(--theme-page)] ${
                isOpen ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 flex-wrap justify-end">
            {socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={link.label}
                title={link.label}
                className="w-8 h-8 sm:w-auto sm:h-8 sm:px-2.5 rounded-full bg-[var(--theme-page)] hover:bg-[var(--theme-rail)] border border-[var(--theme-border-strong)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)] text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all shrink-0"
              >
                {link.icon}
                <span className="hidden sm:inline">{link.label}</span>
              </a>
            ))}
            {storeInfo?.pickupPhone?.trim() && (
              <a
                href={buildWhatsAppUrl(
                  `Hi ${storeName}, I need help with an order.`,
                  storeInfo.pickupPhone
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp customer support (online)"
                title="WhatsApp Customer Support"
                className="h-8 px-2.5 rounded-full bg-[var(--theme-page)] hover:bg-[var(--theme-rail)] border border-[var(--theme-border-strong)] text-[var(--theme-ink)] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all shrink-0"
              >
                <span className="relative flex items-center justify-center shrink-0">
                  <Headset className="w-3.5 h-3.5 text-[var(--theme-muted)] stroke-[2.1]" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-500 ring-2 ring-white"
                  />
                </span>
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>

        {/* Store Name, Status, Bio & Location Pin */}
        <div className="mt-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <h1 className="font-display text-[20px] sm:text-[25px] font-extrabold tracking-[-0.025em] text-[var(--theme-ink)] leading-tight">
              {storeName}
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--theme-rail)] border border-[var(--theme-border)] text-[10.5px] font-semibold text-[var(--theme-muted)]">
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              {isOpen ? 'Open' : 'Closed'}
            </span>
            {totalProducts > 0 && (
              <span className="text-[11px] sm:text-[11.5px] text-[var(--theme-subtle)] tabular-nums">
                · {totalProducts} {totalProducts === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>

          <p className="mt-1 text-[12.5px] sm:text-[13px] text-[var(--theme-muted)] leading-relaxed max-w-2xl">
            {subtitle}
          </p>

          {locationLabel && (
            <div className="mt-1.5">
              {locationMapsUrl ? (
                <a
                  href={locationMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] hover:underline transition-colors max-w-full"
                >
                  <MapPin className="w-3.5 h-3.5 text-[var(--theme-primary-soft)] shrink-0" aria-hidden="true" />
                  <span className="truncate">{locationLabel}</span>
                </a>
              ) : (
                <span className="inline-flex items-center gap-1 text-[12px] text-[var(--theme-subtle)] max-w-full">
                  <MapPin className="w-3.5 h-3.5 text-[var(--theme-primary-soft)] shrink-0" aria-hidden="true" />
                  <span className="truncate">{locationLabel}</span>
                </span>
              )}
            </div>
          )}

          {/* Single-Row Scrollable Fulfillment Chips on Mobile */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
            {fulfillmentPills.map((pill) => (
              <span
                key={pill.id}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--theme-rail)] border border-[var(--theme-border)] text-[11px] font-medium text-[var(--theme-muted)]"
              >
                <span className="text-[var(--theme-primary-soft)]">{pill.icon}</span>
                <span>{pill.label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
