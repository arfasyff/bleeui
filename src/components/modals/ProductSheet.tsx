import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Minus, Plus, Share2, X } from 'lucide-react';
import { fetchProductDetail } from '../../lib/api';
import { ProductStoryContent } from '../../lib/renderStory';
import type { CartItem, MenuItem, ModifierGroup, ModifierOption } from '../../types/menu';
import { DEFAULT_STOREFRONT_CONFIG, type StorefrontConfig } from '../../types/storefrontConfig';
import { ProductIllustration } from '../illustrations/MenuIllustrations';

interface ProductSheetProps {
  product: MenuItem;
  modifiers?: ModifierGroup[];
  currency?: string;
  isStoreOpen?: boolean;
  popupConfig?: StorefrontConfig['popup'];
  onAddToBag: (item: Omit<CartItem, 'uid'>) => void;
  onClose: () => void;
}

const FALLBACK_MODIFIERS: ModifierGroup[] = [
  {
    id: 'mg-gift-wrap',
    code: 'gift-wrap',
    name: 'Gift Wrapping',
    selectionType: 'single',
    minSelect: 0,
    maxSelect: 1,
    options: [
      { id: 'mo-wrap-none', label: 'Standard Packaging', shortLabel: 'Standard', priceDeltaSen: 0, isDefault: true },
      { id: 'mo-wrap-box', label: 'Signature Gift Box & Ribbon', shortLabel: 'Gift Box', priceDeltaSen: 500, isDefault: false },
    ],
  },
  {
    id: 'mg-greeting-card',
    code: 'greeting-card',
    name: 'Greeting Card',
    selectionType: 'single',
    minSelect: 0,
    maxSelect: 1,
    options: [
      { id: 'mo-card-none', label: 'No Card', shortLabel: 'No Card', priceDeltaSen: 0, isDefault: true },
      { id: 'mo-card-note', label: 'Handwritten Gift Card', shortLabel: 'Gift Card', priceDeltaSen: 300, isDefault: false },
    ],
  },
];

function formatDelta(deltaSen: number, currency: string): string {
  const amount = deltaSen / 100;
  return `+${currency} ${Number.isInteger(amount) ? amount.toFixed(0) : amount.toFixed(2)}`;
}

export const ProductSheet: React.FC<ProductSheetProps> = ({
  product,
  modifiers,
  currency = 'RM',
  isStoreOpen = true,
  popupConfig = DEFAULT_STOREFRONT_CONFIG.popup,
  onAddToBag,
  onClose,
}) => {
  const applicableGroups = useMemo(() => {
    const source = modifiers && modifiers.length > 0 ? modifiers : FALLBACK_MODIFIERS;
    const byId = new Map(source.map((g) => [g.id, g]));

    if (Array.isArray(product.modifierGroupIds)) {
      return product.modifierGroupIds
        .map((id) => byId.get(id))
        .filter((g): g is ModifierGroup => Boolean(g && g.options.length > 0));
    }

    return [];
  }, [modifiers, product.modifierGroupIds]);

  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const group of applicableGroups) {
      if (group.selectionType === 'multiple') {
        const defaults = group.options.filter((o) => o.isDefault).map((o) => o.id);
        initial[group.id] = defaults;
      } else {
        const def = group.options.find((o) => o.isDefault) ?? group.options[0];
        initial[group.id] = def ? [def.id] : [];
      }
    }
    return initial;
  });

  const variants = product.variants ?? [];
  const hasVariants = variants.length > 0;
  const isVariantAvailable = (v: (typeof variants)[number]) =>
    v.isAvailable && (v.stockQty === null || v.stockQty === undefined || v.stockQty > 0);
  const firstAvailableVariant = variants.find(isVariantAvailable) ?? null;
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    firstAvailableVariant?.id ?? null
  );
  const selectedVariant = hasVariants
    ? variants.find((v) => v.id === selectedVariantId) ?? null
    : null;
  const allVariantsSoldOut = hasVariants && !firstAvailableVariant;
  const isItemOutOfStock =
    !hasVariants && product.stockQty !== null && product.stockQty !== undefined && product.stockQty <= 0;
  const isUnavailable = allVariantsSoldOut || isItemOutOfStock || !isStoreOpen;

  const [notes, setNotes] = useState('');
  const [qty, setQty] = useState(1);
  const [copiedShare, setCopiedShare] = useState(false);

  // Clamp qty if user switches to a variant with lower stock
  useEffect(() => {
    const maxStock = hasVariants ? selectedVariant?.stockQty : product.stockQty;
    if (maxStock !== null && maxStock !== undefined && maxStock > 0) {
      setQty((q) => Math.max(1, Math.min(maxStock, q)));
    }
  }, [hasVariants, selectedVariant?.stockQty, product.stockQty]);

  // Lazy-loaded rich product detail (extra gallery images + mini-blog longDescription)
  const [extraImages, setExtraImages] = useState<string[]>(() =>
    (product.images ?? []).map((img) => img.imageUrl)
  );
  const [longDescription, setLongDescription] = useState<string | null>(
    product.longDescription ?? null
  );
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setActivePhotoIdx(0);
    fetchProductDetail(product.id)
      .then((detail) => {
        if (cancelled) return;
        setExtraImages(detail.images.map((img) => img.imageUrl));
        setLongDescription(detail.longDescription);
      })
      .catch(() => {
        // Offline or demo fallback: keep primary image + short description
      });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  const galleryUrls = useMemo(() => {
    const urls: string[] = [];
    if (product.imageUrl) urls.push(product.imageUrl);
    for (const u of extraImages) {
      if (u && !urls.includes(u)) urls.push(u);
    }
    return urls;
  }, [product.imageUrl, extraImages]);

  const safePhotoIdx = Math.min(activePhotoIdx, Math.max(0, galleryUrls.length - 1));
  const activePhotoUrl = galleryUrls[safePhotoIdx] ?? null;

  const selectedOptions = useMemo(() => {
    const list: ModifierOption[] = [];
    for (const group of applicableGroups) {
      const ids = selectedByGroup[group.id] ?? [];
      for (const opt of group.options) {
        if (ids.includes(opt.id)) {
          list.push(opt);
        }
      }
    }
    return list;
  }, [applicableGroups, selectedByGroup]);

  const basePrice = selectedVariant ? selectedVariant.priceSen / 100 : product.price;
  const extraSen = selectedOptions.reduce((sum, opt) => sum + opt.priceDeltaSen, 0);
  const unitPrice = basePrice + extraSen / 100;
  const totalPrice = unitPrice * qty;

  const handleShareProduct = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?product=${encodeURIComponent(product.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.title,
          text: `${product.title} — ${currency} ${unitPrice.toFixed(2)}`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // User cancelled share dialog
    }
  };

  const handleToggleOption = (group: ModifierGroup, optId: string) => {
    setSelectedByGroup((prev) => {
      const current = prev[group.id] ?? [];
      if (group.selectionType === 'single') {
        return { ...prev, [group.id]: [optId] };
      }
      if (current.includes(optId)) {
        return { ...prev, [group.id]: current.filter((id) => id !== optId) };
      }
      if (group.maxSelect > 0 && current.length >= group.maxSelect) {
        return prev;
      }
      return { ...prev, [group.id]: [...current, optId] };
    });
  };

  const handleConfirm = () => {
    if (isUnavailable || (hasVariants && !selectedVariant)) return;
    const summaryParts = [
      ...(selectedVariant ? [selectedVariant.label] : []),
      ...selectedOptions.map((o) => o.shortLabel || o.label),
    ];
    const effectiveWeightGrams =
      selectedVariant?.weightGrams !== null && selectedVariant?.weightGrams !== undefined
        ? selectedVariant.weightGrams
        : product.weightGrams ?? 0;
    onAddToBag({
      id: product.id,
      variantId: selectedVariant?.id,
      title: product.title,
      price: unitPrice,
      itemType: product.itemType,
      modifierOptionIds: selectedOptions.map((o) => o.id),
      optionSummary: summaryParts.length > 0 ? summaryParts.join(' · ') : undefined,
      notes: notes.trim() || undefined,
      qty,
      weightGrams: effectiveWeightGrams,
      illustration: product.illustration,
      imageUrl: product.imageUrl ?? null,
    });
  };

  const renderGallery = (mode: 'split' | 'stacked') => (
    <div className={mode === 'split' ? 'flex flex-col gap-3' : 'shrink-0'}>
      <div
        className={`relative w-full ${
          mode === 'split' ? 'aspect-square' : 'aspect-[4/3]'
        } bg-[var(--theme-rail)] overflow-hidden flex items-center justify-center`}
        style={mode === 'split' ? { borderRadius: 'var(--radius-card)' } : undefined}
      >
        {activePhotoUrl ? (
          <img
            src={activePhotoUrl}
            alt={product.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center [&>div]:!h-full [&>div]:!w-full [&>div]:!rounded-none [&>div]:!border-0 [&_svg]:!w-32 [&_svg]:!h-32">
            <ProductIllustration type={product.illustration} />
          </div>
        )}

        {/* Stacked Top-Right Share & Close Controls */}
        {mode === 'stacked' && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            {popupConfig.showShare && (
              <button
                type="button"
                aria-label="Share product link"
                onClick={handleShareProduct}
                className="h-9 px-2.5 bg-[var(--theme-card)]/90 backdrop-blur-md border border-[var(--theme-border)] text-[var(--theme-ink)] shadow-sm flex items-center gap-1 text-[11.5px] font-semibold cursor-pointer"
                style={{ borderRadius: 'var(--radius-btn)' }}
              >
                {copiedShare ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </button>
            )}
            <button
              type="button"
              aria-label="Close product details"
              onClick={onClose}
              className="w-9 h-9 bg-[var(--theme-card)]/90 backdrop-blur-md border border-[var(--theme-border)] text-[var(--theme-ink)] shadow-sm flex items-center justify-center cursor-pointer"
              style={{ borderRadius: 'var(--radius-btn)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Prev / Next Gallery Arrows */}
        {galleryUrls.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() =>
                setActivePhotoIdx((i) => (i - 1 + galleryUrls.length) % galleryUrls.length)
              }
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-[var(--theme-card)]/90 hover:bg-[var(--theme-card)] text-[var(--theme-ink)] shadow-sm flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setActivePhotoIdx((i) => (i + 1) % galleryUrls.length)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-[var(--theme-card)]/90 hover:bg-[var(--theme-card)] text-[var(--theme-ink)] shadow-sm flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="absolute bottom-2.5 right-2.5 z-10 px-2 py-0.5 rounded bg-black/65 text-white text-[10.5px] font-semibold tabular-nums">
              {safePhotoIdx + 1} / {galleryUrls.length}
            </span>
          </>
        )}
      </div>

      {/* Clickable Thumbnail Strip */}
      {galleryUrls.length > 1 && (
        <div
          className={`flex items-center gap-2 overflow-x-auto no-scrollbar ${
            mode === 'split' ? '' : 'px-5 pt-3'
          }`}
        >
          {galleryUrls.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setActivePhotoIdx(idx)}
              aria-label={`View photo ${idx + 1}`}
              className={`w-14 h-14 overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                safePhotoIdx === idx
                  ? 'border-[var(--theme-primary)]'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
              style={{ borderRadius: 'var(--radius-chip)' }}
            >
              <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const renderDetailsBody = () => (
    <div className="space-y-4">
      {/* Title, Tag & Price */}
      <div>
        <div className="flex items-center gap-1.5 text-[12px] text-[var(--theme-subtle)] mb-1">
          {product.tag && <span>{product.tag}</span>}
          {!hasVariants && product.stockQty !== null && product.stockQty !== undefined && (
            <>
              {product.tag && <span aria-hidden="true">·</span>}
              <span
                className={
                  product.stockQty === 0
                    ? 'text-rose-500 font-medium'
                    : product.stockQty <= 5
                    ? 'text-amber-600 font-medium'
                    : ''
                }
              >
                {product.stockQty === 0
                  ? 'Out of stock'
                  : product.stockQty <= 5
                  ? `Only ${product.stockQty} left`
                  : `${product.stockQty} in stock`}
              </span>
            </>
          )}
        </div>
        <h3
          id="product-sheet-title"
          className="font-store-display text-[22px] sm:text-[24px] font-bold text-[var(--theme-ink)] leading-tight tracking-[-0.02em]"
        >
          {product.title}
        </h3>
        <div className="mt-2">
          <span className="font-store-display text-[19px] font-bold text-[var(--theme-primary)] tabular-nums">
            {currency} {unitPrice.toFixed(2)}
          </span>
        </div>
        {product.description && (
          <p className="text-[13.5px] text-[var(--theme-muted)] mt-2.5 leading-relaxed">
            {product.description}
          </p>
        )}
      </div>

      {/* Variants */}
      {hasVariants && (
        <div className="pt-4 border-t border-[var(--theme-border)]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[12.5px] font-semibold text-[var(--theme-ink)]">Select Option</span>
            {selectedVariant ? (
              <span className="text-[12px] font-medium text-[var(--theme-muted)] tabular-nums">
                {selectedVariant.label} · {currency} {(selectedVariant.priceSen / 100).toFixed(2)}
              </span>
            ) : (
              <span className="text-[12px] font-semibold text-rose-500">Sold out</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {variants.map((v) => {
              const isSelected = selectedVariant?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={!v.isAvailable}
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`px-3 py-2.5 border text-left transition-all cursor-pointer disabled:cursor-not-allowed ${
                    !v.isAvailable
                      ? 'border-[var(--theme-border)] bg-[var(--theme-rail)] text-[var(--theme-subtle)] opacity-65'
                      : isSelected
                      ? 'border-[var(--theme-primary)] bg-[var(--theme-tint)] text-[var(--theme-ink)]'
                      : 'border-[var(--theme-border)] bg-[var(--theme-card)] hover:border-[var(--theme-border-strong)] text-[var(--theme-muted)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-btn)' }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-[12.5px] font-semibold truncate ${!v.isAvailable ? 'line-through' : ''}`}>
                      {v.label}
                    </span>
                    {!v.isAvailable && (
                      <span className="text-[10px] font-semibold text-rose-500 shrink-0">
                        Sold out
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <span className="text-[12px] font-semibold text-[var(--theme-primary)] tabular-nums">
                      {currency} {(v.priceSen / 100).toFixed(2)}
                    </span>
                    {v.isAvailable && v.stockQty !== null && v.stockQty !== undefined && (
                      <span
                        className={`text-[10.5px] tabular-nums ${
                          v.stockQty <= 5 ? 'text-amber-600 font-medium' : 'text-[var(--theme-subtle)]'
                        }`}
                      >
                        {v.stockQty <= 5 ? `Only ${v.stockQty} left` : `${v.stockQty} left`}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Add-ons */}
      {applicableGroups.map((group) => {
        const chosenIds = selectedByGroup[group.id] ?? [];
        const isMulti = group.selectionType === 'multiple';

        if (isMulti) {
          return (
            <div key={group.id} className="pt-4 border-t border-[var(--theme-border)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12.5px] font-semibold text-[var(--theme-ink)]">{group.name}</span>
                <span className="text-[11.5px] text-[var(--theme-subtle)] tabular-nums">
                  Optional{group.maxSelect > 0 ? ` · max ${group.maxSelect}` : ''}
                </span>
              </div>

              <div className="space-y-2">
                {group.options.map((opt) => {
                  const isSelected = chosenIds.includes(opt.id);
                  const atMax =
                    !isSelected && group.maxSelect > 0 && chosenIds.length >= group.maxSelect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={atMax}
                      onClick={() => handleToggleOption(group, opt.id)}
                      className={`w-full px-3 py-2.5 border text-left flex items-center justify-between gap-2 transition-all cursor-pointer disabled:opacity-45 ${
                        isSelected
                          ? 'border-[var(--theme-primary)] bg-[var(--theme-tint)] text-[var(--theme-ink)]'
                          : 'border-[var(--theme-border)] bg-[var(--theme-card)] hover:bg-[var(--theme-rail)] text-[var(--theme-muted)]'
                      }`}
                      style={{ borderRadius: 'var(--radius-btn)' }}
                    >
                      <span className="flex items-center gap-2 text-[12.5px] font-medium min-w-0">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                            isSelected
                              ? 'bg-[var(--theme-primary)] border-[var(--theme-primary)] text-[var(--theme-primary-ink)]'
                              : 'border-[var(--theme-border-strong)] bg-[var(--theme-card)]'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {opt.priceDeltaSen > 0 && (
                        <span className="text-[12px] font-semibold text-[var(--theme-primary)] tabular-nums shrink-0">
                          {formatDelta(opt.priceDeltaSen, currency)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }

        const activeOpt = group.options.find((o) => chosenIds.includes(o.id));
        const colsClass =
          group.options.length === 2
            ? 'grid-cols-2'
            : group.options.length === 3
            ? 'grid-cols-3'
            : 'grid-cols-2 sm:grid-cols-3';

        return (
          <div key={group.id} className="pt-4 border-t border-[var(--theme-border)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12.5px] font-semibold text-[var(--theme-ink)]">{group.name}</span>
              {activeOpt && (
                <span className="text-[11.5px] text-[var(--theme-subtle)] tabular-nums">
                  {activeOpt.label}
                </span>
              )}
            </div>

            <div
              className={`grid ${colsClass} gap-1 p-1 bg-[var(--theme-rail)]`}
              style={{ borderRadius: 'var(--radius-btn)' }}
            >
              {group.options.map((opt) => {
                const isSelected = chosenIds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleToggleOption(group, opt.id)}
                    className={`min-h-[40px] px-2 py-1 text-[12px] font-semibold flex flex-col items-center justify-center leading-tight transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--theme-card)] text-[var(--theme-ink)] shadow-xs'
                        : 'text-[var(--theme-muted)] hover:text-[var(--theme-ink)]'
                    }`}
                    style={{ borderRadius: 'calc(var(--radius-btn) - 2px)' }}
                  >
                    <span className="truncate max-w-full">{opt.shortLabel || opt.label}</span>
                    {opt.priceDeltaSen > 0 && (
                      <span className="text-[10.5px] font-normal text-[var(--theme-subtle)] tabular-nums mt-0.5">
                        {formatDelta(opt.priceDeltaSen, currency)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Mini-Blog Long Description / Product Story */}
      {popupConfig.showStory && longDescription && longDescription.trim() && (
        <div className="pt-4 border-t border-[var(--theme-border)]">
          <span className="block text-[12px] font-semibold text-[var(--theme-subtle)] mb-2">
            About this product
          </span>
          <ProductStoryContent content={longDescription} />
        </div>
      )}

      {/* Special Request Note */}
      {popupConfig.showNotes && (
        <div className="pt-4 border-t border-[var(--theme-border)]">
          <label
            htmlFor="order-note"
            className="block text-[12px] font-medium text-[var(--theme-muted)] mb-1.5"
          >
            Special Request <span className="text-[var(--theme-subtle)] font-normal">· optional</span>
          </label>
          <input
            id="order-note"
            type="text"
            maxLength={80}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Gift message, color preference, or note..."
            className="w-full h-10 px-3 bg-[var(--theme-rail)] border border-[var(--theme-border)] text-[13px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)] transition-colors"
            style={{ borderRadius: 'var(--radius-btn)' }}
          />
        </div>
      )}
    </div>
  );

  const renderActionFooter = () => (
    <div className="px-5 pt-3.5 pb-[max(16px,env(safe-area-inset-bottom))] md:pb-5 border-t border-[var(--theme-border)] flex items-center gap-3 shrink-0 bg-[var(--theme-card)]">
      <div
        className="flex items-center border border-[var(--theme-border-strong)] h-[46px] px-1 bg-[var(--theme-card)]"
        style={{ borderRadius: 'var(--radius-btn)' }}
      >
        <button
          type="button"
          aria-label="Decrease quantity"
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="w-9 h-9 hover:bg-[var(--theme-rail)] text-[var(--theme-ink)] flex items-center justify-center transition-colors cursor-pointer"
          style={{ borderRadius: 'var(--radius-chip)' }}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="w-7 text-center text-[13.5px] font-semibold text-[var(--theme-ink)] tabular-nums">
          {qty}
        </span>
        <button
          type="button"
          aria-label="Increase quantity"
          onClick={() => {
            const maxStock = hasVariants ? selectedVariant?.stockQty : product.stockQty;
            setQty((q) =>
              maxStock !== null && maxStock !== undefined && maxStock > 0
                ? Math.min(maxStock, q + 1)
                : q + 1
            );
          }}
          className="w-9 h-9 hover:bg-[var(--theme-rail)] text-[var(--theme-ink)] flex items-center justify-center transition-colors cursor-pointer"
          style={{ borderRadius: 'var(--radius-chip)' }}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      <button
        type="button"
        disabled={isUnavailable}
        onClick={handleConfirm}
        className="flex-1 h-[46px] px-4 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] active:scale-[0.99] transition-all text-[var(--theme-primary-ink)] text-[13.5px] font-semibold flex items-center justify-between cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ borderRadius: 'var(--radius-btn)' }}
      >
        <span>{!isStoreOpen ? 'Store Closed' : isUnavailable ? 'Sold Out' : 'Add to Bag'}</span>
        {!isUnavailable && (
          <span className="tabular-nums">
            {currency} {totalPrice.toFixed(2)}
          </span>
        )}
      </button>
    </div>
  );

  // =========================================================================
  // STYLE A: RIGHT SIDE DRAWER (Desktop) / Bottom Sheet (Mobile)
  // =========================================================================
  if (popupConfig.style === 'drawer') {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex flex-col justify-end md:flex-row md:justify-end"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-sheet-title"
          className="bg-[var(--theme-card)] text-[var(--theme-ink)] flex flex-col shadow-[0_24px_60px_rgba(0,0,0,0.28)] animate-sheet-up md:animate-drawer-left rounded-t-2xl md:rounded-none w-full md:w-[460px] md:max-w-[92vw] h-[90dvh] md:h-dvh overflow-hidden border-l border-[var(--theme-border)]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {renderGallery('stacked')}
            <div className="px-5 py-5">{renderDetailsBody()}</div>
          </div>
          {renderActionFooter()}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STYLE B: COMPACT QUICK-VIEW SHEET (Single-column centered)
  // =========================================================================
  if (popupConfig.style === 'compact') {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex flex-col justify-end md:justify-center md:items-center md:p-6"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-sheet-title"
          className="bg-[var(--theme-card)] text-[var(--theme-ink)] flex flex-col shadow-[0_24px_60px_rgba(0,0,0,0.26)] animate-sheet-up w-full md:max-w-[440px] max-h-[88dvh] overflow-hidden border border-[var(--theme-border)]"
          style={{ borderRadius: 'var(--radius-modal)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {renderGallery('stacked')}
            <div className="px-5 py-4">{renderDetailsBody()}</div>
          </div>
          {renderActionFooter()}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STYLE C: CENTERED MODAL (Split Left Image or Top Image on Desktop)
  // =========================================================================
  const useSplitDesktop = popupConfig.imagePosition === 'left';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex flex-col justify-end md:justify-center md:items-center md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-sheet-title"
        className={`bg-[var(--theme-card)] text-[var(--theme-ink)] flex flex-col shadow-[0_24px_60px_rgba(0,0,0,0.26)] animate-sheet-up w-full ${
          useSplitDesktop ? 'md:max-w-[840px] md:h-[620px]' : 'md:max-w-[540px]'
        } h-[92dvh] md:max-h-[88dvh] overflow-hidden border border-[var(--theme-border)]`}
        style={{ borderRadius: 'var(--radius-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile & Top-Image Modal */}
        <div className={`flex flex-col h-full ${useSplitDesktop ? 'md:hidden' : ''}`}>
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {renderGallery('stacked')}
            <div className="px-5 py-5">{renderDetailsBody()}</div>
          </div>
          {renderActionFooter()}
        </div>

        {/* Desktop 2-Column Split Modal */}
        {useSplitDesktop && (
          <div className="hidden md:grid md:grid-cols-12 h-full min-h-0">
            <div className="md:col-span-6 p-6 bg-[var(--theme-rail)] border-r border-[var(--theme-border)] flex flex-col justify-center overflow-y-auto no-scrollbar">
              {renderGallery('split')}
            </div>

            <div className="md:col-span-6 flex flex-col h-full min-h-0">
              <div className="px-6 pt-4 pb-2 flex items-center justify-end gap-1 shrink-0">
                {popupConfig.showShare && (
                  <button
                    type="button"
                    aria-label="Share product link"
                    title="Copy or share direct product link"
                    onClick={handleShareProduct}
                    className="h-9 px-2.5 hover:bg-[var(--theme-rail)] flex items-center justify-center gap-1 text-[var(--theme-muted)] hover:text-[var(--theme-primary)] transition-colors cursor-pointer"
                    style={{ borderRadius: 'var(--radius-btn)' }}
                  >
                    {copiedShare ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-[11px] font-semibold text-emerald-600">Copied</span>
                      </>
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close product details"
                  onClick={onClose}
                  className="w-9 h-9 hover:bg-[var(--theme-rail)] flex items-center justify-center text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] transition-colors cursor-pointer"
                  style={{ borderRadius: 'var(--radius-btn)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 pb-5 no-scrollbar">
                {renderDetailsBody()}
              </div>

              {renderActionFooter()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
