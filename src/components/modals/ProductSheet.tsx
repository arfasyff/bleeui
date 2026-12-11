import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Minus, Plus, Share2, X } from 'lucide-react';
import { fetchProductDetail } from '../../lib/api';
import { ProductStoryContent } from '../../lib/renderStory';
import type { CartItem, MenuItem, ModifierGroup, ModifierOption } from '../../types/menu';
import { ProductIllustration } from '../illustrations/MenuIllustrations';

interface ProductSheetProps {
  product: MenuItem;
  modifiers?: ModifierGroup[];
  currency?: string;
  isStoreOpen?: boolean;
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

  const renderGallery = (isDesktop: boolean) => (
    <div className={isDesktop ? 'flex flex-col gap-3' : 'shrink-0'}>
      <div
        className={`relative w-full ${
          isDesktop ? 'aspect-square rounded-2xl' : 'aspect-[4/3] rounded-t-2xl'
        } bg-[var(--theme-card)] overflow-hidden flex items-center justify-center`}
      >
        {activePhotoUrl ? (
          <img
            src={activePhotoUrl}
            alt={product.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center [&>div]:!h-full [&>div]:!w-full [&>div]:!rounded-none [&_svg]:!w-32 [&_svg]:!h-32">
            <ProductIllustration type={product.illustration} />
          </div>
        )}

        {/* Mobile Floating Top-Right Share & Close Controls */}
        {!isDesktop && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Share product link"
              onClick={handleShareProduct}
              className="h-9 px-2.5 rounded-full bg-white/90 backdrop-blur-md border border-black/10 text-[#18181B] shadow-sm flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
            >
              {copiedShare ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              aria-label="Close product details"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-md border border-black/10 text-[#18181B] shadow-sm flex items-center justify-center cursor-pointer"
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
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#18181B] shadow-sm flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setActivePhotoIdx((i) => (i + 1) % galleryUrls.length)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#18181B] shadow-sm flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="absolute bottom-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10.5px] font-semibold tabular-nums">
              {safePhotoIdx + 1} / {galleryUrls.length}
            </span>
          </>
        )}
      </div>

      {/* Clickable Thumbnail Strip */}
      {galleryUrls.length > 1 && (
        <div
          className={`flex items-center gap-2 overflow-x-auto no-scrollbar ${
            isDesktop ? '' : 'px-4 pt-3'
          }`}
        >
          {galleryUrls.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setActivePhotoIdx(idx)}
              aria-label={`View photo ${idx + 1}`}
              className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                safePhotoIdx === idx
                  ? 'border-[var(--theme-primary)] ring-1 ring-[var(--theme-primary)]'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img src={url} alt="" className="w-full h-full object-cover" />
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
        {product.tag && (
          <span className="inline-block text-[10.5px] font-semibold uppercase tracking-wide text-[var(--theme-subtle)] mb-1">
            {product.tag}
          </span>
        )}
        <h3
          id="product-sheet-title"
          className="font-display text-[21px] sm:text-[23px] font-extrabold text-[#18181B] leading-tight tracking-[-0.02em]"
        >
          {product.title}
        </h3>
        <div className="mt-1.5 flex items-center gap-2.5 flex-wrap">
          <span className="font-display text-[18px] font-bold text-[var(--theme-primary)] tabular-nums">
            {currency} {unitPrice.toFixed(2)}
          </span>
          {!hasVariants && product.stockQty !== null && product.stockQty !== undefined && (
            <span
              className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                product.stockQty === 0
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : product.stockQty <= 5
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-[#F4F4F5] text-[#52525B]'
              }`}
            >
              {product.stockQty === 0
                ? 'Out of stock'
                : product.stockQty <= 5
                ? `Only ${product.stockQty} left`
                : `${product.stockQty} in stock`}
            </span>
          )}
        </div>
        {product.description && (
          <p className="text-[13px] text-[#52525B] mt-2 leading-relaxed">{product.description}</p>
        )}
      </div>

      {/* Variants */}
      {hasVariants && (
        <div className="pt-3 border-t border-[#F4F4F5]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-semibold text-[#18181B]">Select Option</span>
            {selectedVariant ? (
              <span className="text-[11px] font-semibold text-[var(--theme-primary)] tabular-nums">
                {selectedVariant.label} · {currency} {(selectedVariant.priceSen / 100).toFixed(2)}
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-rose-600">Sold out</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {variants.map((v) => {
              const isSelected = selectedVariant?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={!v.isAvailable}
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:cursor-not-allowed ${
                    !v.isAvailable
                      ? 'border-[#E4E4E7] bg-[#F4F4F5] text-[#A1A1AA] opacity-70'
                      : isSelected
                      ? 'border-[var(--theme-primary)] bg-[var(--theme-tint)]/60 text-[#18181B] ring-1 ring-[var(--theme-primary)]'
                      : 'border-[#E4E4E7] bg-white hover:bg-[var(--theme-rail)] text-[#3F3F46]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-[12.5px] font-semibold truncate ${!v.isAvailable ? 'line-through' : ''}`}>
                      {v.label}
                    </span>
                    {!v.isAvailable && (
                      <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 shrink-0">
                        Sold out
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <span className="text-[11.5px] font-bold text-[var(--theme-primary)] tabular-nums">
                      {currency} {(v.priceSen / 100).toFixed(2)}
                    </span>
                    {v.isAvailable && v.stockQty !== null && v.stockQty !== undefined && (
                      <span
                        className={`text-[10px] font-semibold tabular-nums ${
                          v.stockQty <= 5 ? 'text-amber-700' : 'text-[#71717A]'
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
            <div key={group.id} className="pt-3 border-t border-[#F4F4F5]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-[#18181B]">{group.name}</span>
                <span className="text-[11px] text-[#71717A] tabular-nums">
                  Optional{group.maxSelect > 0 ? ` · max ${group.maxSelect}` : ''}
                </span>
              </div>

              <div className="space-y-1.5">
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
                      className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer disabled:opacity-45 ${
                        isSelected
                          ? 'border-[var(--theme-primary)] bg-[var(--theme-tint)]/55 text-[#18181B]'
                          : 'border-[#E4E4E7] bg-white hover:bg-[var(--theme-rail)] text-[#52525B]'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-[12.5px] font-medium min-w-0">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                            isSelected
                              ? 'bg-[var(--theme-primary)] border-[var(--theme-primary)] text-white'
                              : 'border-[#D4D4D8] bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {opt.priceDeltaSen > 0 && (
                        <span className="text-[11.5px] font-semibold text-[var(--theme-primary)] tabular-nums shrink-0">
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
          <div key={group.id} className="pt-3 border-t border-[#F4F4F5]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12px] font-semibold text-[#18181B]">{group.name}</span>
              {activeOpt && (
                <span className="text-[11px] text-[#71717A] tabular-nums">{activeOpt.label}</span>
              )}
            </div>

            <div className={`grid ${colsClass} gap-1 p-1 bg-[var(--theme-rail)] rounded-xl`}>
              {group.options.map((opt) => {
                const isSelected = chosenIds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleToggleOption(group, opt.id)}
                    className={`min-h-[38px] px-2 py-1 rounded-lg text-[11.5px] font-semibold flex flex-col items-center justify-center leading-tight transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white text-[#18181B] shadow-[0_1px_2px_rgba(24,24,27,0.08)]'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    <span className="truncate max-w-full">{opt.shortLabel || opt.label}</span>
                    {opt.priceDeltaSen > 0 && (
                      <span className="text-[10px] font-normal text-[#71717A] tabular-nums mt-0.5">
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
      {longDescription && longDescription.trim() && (
        <div className="pt-3.5 border-t border-[#E4E4E7]">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#71717A] mb-2">
            About this product
          </span>
          <ProductStoryContent content={longDescription} />
        </div>
      )}

      {/* Special Request Note */}
      <div className="pt-3 border-t border-[#F4F4F5]">
        <label
          htmlFor="order-note"
          className="block text-[11.5px] font-medium text-[#52525B] mb-1"
        >
          Special Request <span className="text-[#A1A1AA] font-normal">· optional</span>
        </label>
        <input
          id="order-note"
          type="text"
          maxLength={80}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Gift message, color preference, or note..."
          className="w-full py-2 bg-transparent border-b border-[var(--theme-border)] text-[13px] text-[var(--theme-ink)] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[var(--theme-primary)] transition-colors"
        />
      </div>
    </div>
  );

  const renderActionFooter = () => (
    <div className="px-4 sm:px-6 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] md:pb-5 border-t border-[#E4E4E7] flex items-center gap-3 shrink-0 bg-white">
      <div className="flex items-center border border-[#D4D4D8] rounded-xl h-[46px] px-1">
        <button
          type="button"
          aria-label="Decrease quantity"
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="w-9 h-9 rounded-lg hover:bg-[var(--theme-rail)] text-[#18181B] flex items-center justify-center transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="w-7 text-center text-[13px] font-semibold text-[#18181B] tabular-nums">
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
          className="w-9 h-9 rounded-lg hover:bg-[var(--theme-rail)] text-[#18181B] flex items-center justify-center transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      <button
        type="button"
        disabled={isUnavailable}
        onClick={handleConfirm}
        className="flex-1 h-[46px] px-4 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] active:scale-[0.99] transition-all text-white text-[13px] font-semibold flex items-center justify-between cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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

  return (
    <div
      className="fixed inset-0 z-50 bg-[#18181B]/45 backdrop-blur-[2px] flex flex-col justify-end md:justify-center md:items-center md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-sheet-title"
        className="bg-white flex flex-col shadow-[0_24px_60px_rgba(24,24,27,0.2)] animate-sheet-up rounded-t-2xl md:rounded-2xl w-full md:max-w-[820px] h-[92dvh] md:h-[620px] md:max-h-[88dvh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MOBILE LAYOUT (< md): Big swipeable top gallery + scrollable story + sticky footer */}
        <div className="flex flex-col h-full md:hidden">
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {renderGallery(false)}
            <div className="px-4 py-4">{renderDetailsBody()}</div>
          </div>
          {renderActionFooter()}
        </div>

        {/* DESKTOP LAYOUT (md+): 2-Column Split Modal (Left Big Gallery, Right Scrollable Story + Footer) */}
        <div className="hidden md:grid md:grid-cols-12 h-full min-h-0">
          <div className="md:col-span-6 p-5 bg-[#FAFAFA] border-r border-[#E4E4E7] flex flex-col justify-center overflow-y-auto no-scrollbar">
            {renderGallery(true)}
          </div>

          <div className="md:col-span-6 flex flex-col h-full min-h-0">
            <div className="px-6 pt-4 pb-2 flex items-center justify-end gap-1 shrink-0">
              <button
                type="button"
                aria-label="Share product link"
                title="Copy or share direct product link"
                onClick={handleShareProduct}
                className="h-9 px-2.5 rounded-full hover:bg-[var(--theme-rail)] flex items-center justify-center gap-1 text-[#52525B] hover:text-[var(--theme-primary)] transition-colors cursor-pointer"
              >
                {copiedShare ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-[11px] font-semibold text-emerald-700">Copied</span>
                  </>
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                aria-label="Close product details"
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-[var(--theme-rail)] flex items-center justify-center text-[#71717A] hover:text-[#18181B] transition-colors cursor-pointer"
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
      </div>
    </div>
  );
};
