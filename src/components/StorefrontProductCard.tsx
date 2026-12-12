import React, { useMemo, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { ProductIllustration } from './illustrations/MenuIllustrations';
import type { MenuItem } from '../types/menu';
import type { StorefrontConfig } from '../types/storefrontConfig';

interface StorefrontProductCardProps {
  item: MenuItem;
  cardConfig: StorefrontConfig['productCard'];
  inBagCount: number;
  isStoreOpen: boolean;
  eagerImage?: boolean;
  onOpen: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
  onQuickDecrement?: (item: MenuItem) => void;
}

export const StorefrontProductCard: React.FC<StorefrontProductCardProps> = ({
  item,
  cardConfig,
  inBagCount,
  isStoreOpen,
  eagerImage = false,
  onOpen,
  onQuickAdd,
  onQuickDecrement,
}) => {
  const [imgError, setImgError] = useState(false);
  const [secondaryImgError, setSecondaryImgError] = useState(false);

  const variants = item.variants ?? [];
  const hasVariants = variants.length > 0;
  const availableVariants = variants.filter(
    (v) => v.isAvailable && (v.stockQty === null || v.stockQty === undefined || v.stockQty > 0)
  );
  const isSoldOut = hasVariants
    ? availableVariants.length === 0
    : item.stockQty !== null && item.stockQty !== undefined && item.stockQty <= 0;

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
    isStoreOpen &&
    !isSoldOut &&
    !hasVariants &&
    (!item.modifierGroupIds || item.modifierGroupIds.length === 0);

  const showStepper =
    cardConfig.inlineQtyStepper &&
    canQuickAdd &&
    inBagCount > 0 &&
    Boolean(onQuickDecrement);

  const aspectCls =
    cardConfig.imageRatio === 'portrait'
      ? 'aspect-[4/5]'
      : cardConfig.imageRatio === 'landscape'
      ? 'aspect-[4/3]'
      : 'aspect-square';

  const surfaceCls =
    cardConfig.surface === 'bordered'
      ? 'bg-[var(--theme-card)] border border-[var(--theme-border)] hover:border-[var(--theme-border-strong)] p-2.5 sm:p-3'
      : cardConfig.surface === 'elevated'
      ? 'bg-[var(--theme-card)] shadow-[0_2px_12px_rgba(0,0,0,0.06)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.09)] p-2.5 sm:p-3'
      : 'bg-transparent';

  const alignCls =
    cardConfig.textAlign === 'center' ? 'items-center text-center' : 'items-start text-left';

  const statusText = isSoldOut
    ? 'Sold out'
    : lowStockCount !== null
    ? `Only ${lowStockCount} left`
    : hasVariants
    ? `${variants.length} options`
    : null;

  const hasImage = Boolean(item.imageUrl) && !imgError;

  const secondaryImage = useMemo(() => {
    if (!cardConfig.hoverImageSwap || !hasImage) return null;
    const alt = (item.images ?? []).find(
      (img) => img.imageUrl && img.imageUrl !== item.imageUrl
    );
    return alt?.imageUrl ?? null;
  }, [cardConfig.hoverImageSwap, hasImage, item.images, item.imageUrl]);

  const handleCardKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(item);
    }
  };

  const renderInlineStepper = (
    size: 'sm' | 'md' | 'full' = 'md',
    tone: 'primary' | 'inverted' = 'primary'
  ) => {
    const toneCls =
      tone === 'inverted'
        ? 'bg-white text-[#141416] shadow-md'
        : 'bg-[var(--theme-primary)] text-[var(--theme-primary-ink)] shadow-sm';

    if (size === 'full') {
      return (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`mt-2.5 w-full h-9 px-1 ${toneCls} flex items-center justify-between gap-2 select-none`}
          style={{ borderRadius: 'var(--radius-btn)' }}
        >
          <button
            type="button"
            aria-label={`Remove one ${item.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onQuickDecrement?.(item);
            }}
            className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-black/15 active:scale-95 transition-all cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5 stroke-[2.3]" aria-hidden="true" />
          </button>
          <span className="text-[12px] font-bold tabular-nums">{inBagCount} in bag</span>
          <button
            type="button"
            aria-label={`Add one more ${item.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(item);
            }}
            className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-black/15 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.3]" aria-hidden="true" />
          </button>
        </div>
      );
    }

    const hCls = size === 'sm' ? 'h-8' : 'h-9';
    const btnSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';

    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className={`${hCls} px-0.5 ${toneCls} inline-flex items-center gap-0.5 shrink-0 select-none`}
        style={{ borderRadius: 'var(--radius-btn)' }}
      >
        <button
          type="button"
          aria-label={`Remove one ${item.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onQuickDecrement?.(item);
          }}
          className={`${btnSize} flex items-center justify-center hover:bg-black/15 active:scale-95 transition-all cursor-pointer`}
          style={{ borderRadius: 'var(--radius-btn)' }}
        >
          <Minus className="w-3.5 h-3.5 stroke-[2.3]" aria-hidden="true" />
        </button>
        <span className="min-w-[20px] text-center text-[12px] font-bold tabular-nums">
          {inBagCount}
        </span>
        <button
          type="button"
          aria-label={`Add one more ${item.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onQuickAdd(item);
          }}
          className={`${btnSize} flex items-center justify-center hover:bg-black/15 active:scale-95 transition-all cursor-pointer`}
          style={{ borderRadius: 'var(--radius-btn)' }}
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.3]" aria-hidden="true" />
        </button>
      </div>
    );
  };

  const renderPhotoLayers = () => {
    if (!hasImage) {
      return (
        <div className="w-full h-full flex items-center justify-center [&>div]:!h-full [&>div]:!w-full [&>div]:!rounded-none [&>div]:!border-0">
          <ProductIllustration type={item.illustration} />
        </div>
      );
    }
    return (
      <>
        <img
          src={item.imageUrl!}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading={eagerImage ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300 ease-out will-change-transform motion-reduce:transform-none"
        />
        {secondaryImage && !secondaryImgError && (
          <img
            src={secondaryImage}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setSecondaryImgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out pointer-events-none"
          />
        )}
      </>
    );
  };

  const renderMedia = (
    wrapperClass: string,
    opts?: { showFloatingControl?: boolean; hideBadge?: boolean; borderless?: boolean }
  ) => {
    const showFloating = opts?.showFloatingControl ?? false;
    const hideBadge = opts?.hideBadge ?? false;

    return (
      <div
        className={`relative overflow-hidden bg-[var(--theme-rail)] ${
          !opts?.borderless && cardConfig.surface === 'minimal'
            ? 'border border-[var(--theme-border)]'
            : ''
        } ${wrapperClass} ${isSoldOut ? 'opacity-55 grayscale-[30%]' : ''}`}
        style={{ borderRadius: 'var(--radius-card)' }}
      >
        {renderPhotoLayers()}

        {/* Subtle In-Bag Counter (hidden if inline stepper is already displaying live count) */}
        {inBagCount > 0 && !hideBadge && (
          <span
            aria-label={`${inBagCount} in bag`}
            className="absolute top-2.5 right-2.5 z-10 min-w-[24px] h-[24px] px-1.5 bg-[var(--theme-primary)] text-[var(--theme-primary-ink)] text-[11px] font-bold flex items-center justify-center tabular-nums shadow-sm"
            style={{ borderRadius: 'var(--radius-chip)' }}
          >
            {inBagCount}
          </span>
        )}

        {/* Floating Quick-Add Icon or Live Stepper */}
        {showFloating && canQuickAdd && (
          <div className="absolute bottom-2.5 right-2.5 z-10">
            {showStepper ? (
              renderInlineStepper('md', 'primary')
            ) : (
              <button
                type="button"
                aria-label={`Quick add ${item.title} to bag`}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAdd(item);
                }}
                className="w-9 h-9 bg-[var(--theme-card)]/95 hover:bg-[var(--theme-primary)] text-[var(--theme-ink)] hover:text-[var(--theme-primary-ink)] border border-[var(--theme-border-strong)] shadow-sm flex items-center justify-center active:scale-95 transition-all cursor-pointer backdrop-blur-xs"
                style={{ borderRadius: 'var(--radius-btn)' }}
              >
                <Plus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderFullWidthAction = () => {
    if (cardConfig.quickAddStyle !== 'button') return null;
    if (showStepper) {
      return renderInlineStepper('full', 'primary');
    }
    return (
      <button
        type="button"
        disabled={!isStoreOpen || isSoldOut}
        onClick={(e) => {
          e.stopPropagation();
          if (canQuickAdd) {
            onQuickAdd(item);
          } else {
            onOpen(item);
          }
        }}
        className="mt-2.5 w-full h-9 px-3 bg-[var(--theme-rail)] hover:bg-[var(--theme-primary)] text-[var(--theme-ink)] hover:text-[var(--theme-primary-ink)] border border-[var(--theme-border)] hover:border-transparent text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        style={{ borderRadius: 'var(--radius-btn)' }}
      >
        {isSoldOut
          ? 'Sold Out'
          : !isStoreOpen
          ? 'Closed'
          : canQuickAdd
          ? 'Add to Bag'
          : 'Select Options'}
      </button>
    );
  };

  // =========================================================================
  // 1. EDITORIAL SPLIT CARD (Gallery hairline + title left, price right)
  // =========================================================================
  if (cardConfig.layout === 'editorial') {
    const floatingEnabled = cardConfig.quickAddStyle === 'icon';
    const hidesTopBadge =
      (floatingEnabled && showStepper) || (cardConfig.quickAddStyle === 'button' && showStepper);

    return (
      <article
        role="button"
        tabIndex={0}
        onClick={() => onOpen(item)}
        onKeyDown={handleCardKeyDown}
        className={`group flex flex-col h-full transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] ${surfaceCls}`}
        style={{ borderRadius: 'var(--radius-card)' }}
      >
        {renderMedia(`w-full ${aspectCls}`, {
          showFloatingControl: floatingEnabled,
          hideBadge: hidesTopBadge,
        })}

        <div className="mt-3 pt-2.5 border-t border-[var(--theme-border)] flex-1 flex flex-col gap-1">
          {(cardConfig.showCategoryTag || statusText) && (
            <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.06em] text-[var(--theme-subtle)] leading-tight">
              {cardConfig.showCategoryTag && item.tag && <span className="truncate">{item.tag}</span>}
              {cardConfig.showCategoryTag && item.tag && statusText && (
                <span aria-hidden="true">·</span>
              )}
              {statusText && (
                <span className={isSoldOut ? 'text-rose-500 font-semibold' : ''}>{statusText}</span>
              )}
            </div>
          )}

          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-store-display text-[14.5px] sm:text-[15.5px] font-semibold text-[var(--theme-ink)] leading-[1.3] line-clamp-2 group-hover:text-[var(--theme-primary)] transition-colors min-w-0">
              {item.title}
            </h3>
            {item.displayPrice && (
              <span className="text-[13.5px] sm:text-[14px] font-semibold text-[var(--theme-ink)] tabular-nums whitespace-nowrap shrink-0">
                {item.displayPrice}
              </span>
            )}
          </div>

          {cardConfig.showDescription && item.description && (
            <p className="text-[12px] text-[var(--theme-muted)] leading-relaxed line-clamp-2 mt-0.5">
              {item.description}
            </p>
          )}

          <div className="mt-auto">{renderFullWidthAction()}</div>
        </div>
      </article>
    );
  }

  // =========================================================================
  // 4. COMPACT MENU TILE (High-density fast-order tile + inline stepper)
  // =========================================================================
  if (cardConfig.layout === 'compact') {
    const showsInlineStepper = cardConfig.quickAddStyle !== 'none' && showStepper;
    return (
      <article
        role="button"
        tabIndex={0}
        onClick={() => onOpen(item)}
        onKeyDown={handleCardKeyDown}
        className={`group flex items-center gap-3 p-2.5 bg-[var(--theme-card)] border border-[var(--theme-border)] hover:border-[var(--theme-border-strong)] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] ${
          cardConfig.surface === 'elevated' ? 'shadow-[0_2px_10px_rgba(0,0,0,0.05)]' : ''
        }`}
        style={{ borderRadius: 'var(--radius-card)' }}
      >
        {renderMedia('w-[68px] h-[68px] shrink-0', {
          hideBadge: showsInlineStepper,
          borderless: true,
        })}

        <div className="flex-1 min-w-0 flex flex-col gap-0.5 text-left">
          <h3 className="font-store-display text-[14px] font-semibold text-[var(--theme-ink)] leading-snug truncate group-hover:text-[var(--theme-primary)] transition-colors">
            {item.title}
          </h3>

          {cardConfig.showDescription && item.description ? (
            <p className="text-[11.5px] text-[var(--theme-muted)] truncate">{item.description}</p>
          ) : (
            (cardConfig.showCategoryTag || statusText) && (
              <p className="text-[11px] text-[var(--theme-subtle)] truncate">
                {cardConfig.showCategoryTag && item.tag ? item.tag : ''}
                {cardConfig.showCategoryTag && item.tag && statusText ? ' · ' : ''}
                {statusText || ''}
              </p>
            )
          )}

          <div className="pt-1 flex items-center justify-between gap-2">
            {item.displayPrice && (
              <span className="text-[13.5px] font-bold text-[var(--theme-ink)] tabular-nums">
                {item.displayPrice}
              </span>
            )}

            {cardConfig.quickAddStyle !== 'none' && canQuickAdd && (
              <div className="shrink-0">
                {showStepper ? (
                  renderInlineStepper('sm', 'primary')
                ) : (
                  <button
                    type="button"
                    aria-label={`Add ${item.title} to bag`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAdd(item);
                    }}
                    className="h-7.5 px-2.5 bg-[var(--theme-rail)] hover:bg-[var(--theme-primary)] text-[var(--theme-ink)] hover:text-[var(--theme-primary-ink)] border border-[var(--theme-border)] hover:border-transparent text-[11.5px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    style={{ borderRadius: 'var(--radius-btn)' }}
                  >
                    <Plus className="w-3 h-3 stroke-[2.3]" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  // =========================================================================
  // 5. FRAMED GALLERY / POLAROID CARD (Matted card border + generous caption)
  // =========================================================================
  if (cardConfig.layout === 'polaroid') {
    const floatingEnabled = cardConfig.quickAddStyle === 'icon';
    const hidesTopBadge =
      (floatingEnabled && showStepper) || (cardConfig.quickAddStyle === 'button' && showStepper);

    return (
      <article
        role="button"
        tabIndex={0}
        onClick={() => onOpen(item)}
        onKeyDown={handleCardKeyDown}
        className="group flex flex-col h-full bg-[var(--theme-card)] border border-[var(--theme-border)] hover:border-[var(--theme-border-strong)] shadow-[0_6px_22px_rgba(0,0,0,0.06)] hover:shadow-[0_12px_30px_rgba(0,0,0,0.09)] p-2.5 pb-4 sm:p-3 sm:pb-5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
        style={{ borderRadius: 'var(--radius-card)' }}
      >
        {renderMedia(`w-full ${aspectCls}`, {
          showFloatingControl: floatingEnabled,
          hideBadge: hidesTopBadge,
          borderless: true,
        })}

        <div className="pt-3.5 px-1.5 flex-1 flex flex-col items-center text-center gap-1">
          {(cardConfig.showCategoryTag || statusText) && (
            <span className="text-[10.5px] uppercase tracking-[0.08em] text-[var(--theme-subtle)] leading-tight">
              {cardConfig.showCategoryTag && item.tag ? item.tag : ''}
              {cardConfig.showCategoryTag && item.tag && statusText ? ' · ' : ''}
              {statusText || ''}
            </span>
          )}

          <h3 className="font-store-display text-[15px] sm:text-[16px] font-semibold text-[var(--theme-ink)] leading-[1.3] line-clamp-2 group-hover:text-[var(--theme-primary)] transition-colors">
            {item.title}
          </h3>

          {cardConfig.showDescription && item.description && (
            <p className="text-[12px] text-[var(--theme-muted)] leading-relaxed line-clamp-2 mt-0.5">
              {item.description}
            </p>
          )}

          {item.displayPrice && (
            <p className="mt-auto pt-1.5 text-[14px] font-semibold text-[var(--theme-ink)] tabular-nums">
              {item.displayPrice}
            </p>
          )}

          <div className="w-full">{renderFullWidthAction()}</div>
        </div>
      </article>
    );
  }

  // =========================================================================
  // HORIZONTAL LIST ROW LAYOUT
  // =========================================================================
  if (cardConfig.layout === 'list') {
    const showsInlineStepper = cardConfig.quickAddStyle !== 'none' && showStepper;
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(item)}
        onKeyDown={handleCardKeyDown}
        className={`group flex items-center gap-4 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] ${
          cardConfig.surface === 'minimal'
            ? 'py-4 border-b border-[var(--theme-border)] hover:bg-[var(--theme-rail)]/40 px-1'
            : surfaceCls
        }`}
        style={cardConfig.surface !== 'minimal' ? { borderRadius: 'var(--radius-card)' } : undefined}
      >
        {renderMedia('w-24 h-24 sm:w-28 sm:h-28 shrink-0', { hideBadge: showsInlineStepper })}

        <div className="flex-1 min-w-0 flex flex-col gap-1">
          {(cardConfig.showCategoryTag || statusText) && (
            <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--theme-subtle)] truncate">
              {cardConfig.showCategoryTag && item.tag && <span>{item.tag}</span>}
              {cardConfig.showCategoryTag && item.tag && statusText && (
                <span aria-hidden="true">·</span>
              )}
              {statusText && (
                <span className={isSoldOut ? 'text-rose-500 font-medium' : ''}>{statusText}</span>
              )}
            </div>
          )}

          <h3 className="font-store-display text-[15.5px] sm:text-[16.5px] font-semibold text-[var(--theme-ink)] leading-snug truncate group-hover:text-[var(--theme-primary)] transition-colors">
            {item.title}
          </h3>

          {cardConfig.showDescription && item.description && (
            <p className="text-[12.5px] text-[var(--theme-muted)] leading-relaxed line-clamp-2">
              {item.description}
            </p>
          )}

          <div className="pt-1 flex items-center justify-between gap-3">
            {item.displayPrice && (
              <span className="text-[14.5px] font-semibold text-[var(--theme-ink)] tabular-nums">
                {item.displayPrice}
              </span>
            )}

            {cardConfig.quickAddStyle !== 'none' && canQuickAdd && (
              showStepper ? (
                renderInlineStepper('sm', 'primary')
              ) : (
                <button
                  type="button"
                  aria-label={`Add ${item.title} to bag`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickAdd(item);
                  }}
                  className="h-8 px-3 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ borderRadius: 'var(--radius-btn)' }}
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // DEFAULT GRID / LOOKBOOK / FEATURED-FIRST SIBLING CARD
  // =========================================================================
  const isLookbook = cardConfig.layout === 'lookbook';
  const floatingEnabled = cardConfig.quickAddStyle === 'icon';
  const hidesTopBadge =
    (floatingEnabled && showStepper) || (cardConfig.quickAddStyle === 'button' && showStepper);

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen(item)}
      onKeyDown={handleCardKeyDown}
      className={`group flex flex-col h-full transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] ${surfaceCls}`}
      style={{ borderRadius: 'var(--radius-card)' }}
    >
      {renderMedia(`w-full ${aspectCls} mb-3`, {
        showFloatingControl: floatingEnabled,
        hideBadge: hidesTopBadge,
      })}

      <div className={`flex-1 flex flex-col ${alignCls} gap-1 px-0.5`}>
        {(cardConfig.showCategoryTag || statusText) && (
          <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--theme-subtle)] leading-tight">
            {cardConfig.showCategoryTag && item.tag && <span>{item.tag}</span>}
            {cardConfig.showCategoryTag && item.tag && statusText && (
              <span aria-hidden="true">·</span>
            )}
            {statusText && (
              <span className={isSoldOut ? 'text-rose-500 font-medium' : ''}>{statusText}</span>
            )}
          </div>
        )}

        <h3
          className={`font-store-display ${
            isLookbook ? 'text-[16px] sm:text-[17.5px]' : 'text-[14.5px] sm:text-[15.5px]'
          } font-semibold text-[var(--theme-ink)] leading-[1.3] line-clamp-2 group-hover:text-[var(--theme-primary)] transition-colors`}
        >
          {item.title}
        </h3>

        {cardConfig.showDescription && item.description && (
          <p className="text-[12.5px] text-[var(--theme-muted)] leading-relaxed line-clamp-2 mt-0.5">
            {item.description}
          </p>
        )}

        {item.displayPrice && (
          <p
            className={`mt-auto pt-1.5 ${
              isLookbook ? 'text-[15px]' : 'text-[14px]'
            } font-semibold text-[var(--theme-ink)] tabular-nums`}
          >
            {item.displayPrice}
          </p>
        )}

        <div className="w-full">{renderFullWidthAction()}</div>
      </div>
    </article>
  );
};
