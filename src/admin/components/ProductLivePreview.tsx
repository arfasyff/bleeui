import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, LayoutGrid, Plus, Smartphone } from 'lucide-react';
import { ProductIllustration } from '../../components/illustrations/MenuIllustrations';
import { ProductStoryContent } from '../../lib/renderStory';
import type { IllustrationType, ModifierGroup, ProductImage } from '../../types/menu';

export interface LivePreviewVariant {
  id?: string;
  label: string;
  sku: string;
  priceStr: string;
  stockStr: string;
  weightStr: string;
  isAvailable: boolean;
}

interface ProductLivePreviewProps {
  title: string;
  tag: string;
  description: string;
  longDescription: string;
  basePriceRm: number;
  currency: string;
  coverUrl: string | null;
  galleryImages: ProductImage[];
  illustrationKey: string;
  stockStr: string;
  variants: LivePreviewVariant[];
  modifierGroups: ModifierGroup[];
  attachedGroupIds: string[];
}

function parsePrice(str: string, fallback: number): number {
  const n = parseFloat(str);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function parseOptionalInt(str: string): number | null {
  const trimmed = str.trim();
  if (!trimmed) return null;
  const n = parseInt(trimmed, 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export const ProductLivePreview: React.FC<ProductLivePreviewProps> = ({
  title,
  tag,
  description,
  longDescription,
  basePriceRm,
  currency,
  coverUrl,
  galleryImages,
  illustrationKey,
  stockStr,
  variants,
  modifierGroups,
  attachedGroupIds,
}) => {
  const [viewMode, setViewMode] = useState<'sheet' | 'card'>('sheet');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedAddonIds, setSelectedAddonIds] = useState<Record<string, string[]>>({});

  const galleryUrls = useMemo(() => {
    const urls: string[] = [];
    if (coverUrl) urls.push(coverUrl);
    for (const img of galleryImages) {
      if (img.imageUrl && !urls.includes(img.imageUrl)) {
        urls.push(img.imageUrl);
      }
    }
    return urls;
  }, [coverUrl, galleryImages]);

  const safePhotoIdx = Math.min(activePhotoIdx, Math.max(0, galleryUrls.length - 1));
  const activePhotoUrl = galleryUrls[safePhotoIdx] ?? null;

  const cleanedVariants = useMemo(
    () =>
      variants
        .filter((v) => v.label.trim().length > 0)
        .map((v) => {
          const stockQty = parseOptionalInt(v.stockStr);
          const available = v.isAvailable && (stockQty === null || stockQty > 0);
          return {
            label: v.label.trim(),
            price: parsePrice(v.priceStr, basePriceRm),
            stockQty,
            isAvailable: available,
          };
        }),
    [variants, basePriceRm]
  );

  const hasVariants = cleanedVariants.length > 0;
  const availableVariants = cleanedVariants.filter((v) => v.isAvailable);
  const itemStockQty = parseOptionalInt(stockStr);

  const isSoldOut = hasVariants
    ? availableVariants.length === 0
    : itemStockQty !== null && itemStockQty <= 0;

  const lowStockCount =
    !hasVariants && !isSoldOut && itemStockQty !== null && itemStockQty > 0 && itemStockQty <= 5
      ? itemStockQty
      : null;

  const safeVariantIdx = Math.min(selectedVariantIdx, Math.max(0, cleanedVariants.length - 1));
  const activeVariant = hasVariants ? cleanedVariants[safeVariantIdx] ?? null : null;

  const attachedGroups = useMemo(() => {
    const byId = new Map(modifierGroups.map((g) => [g.id, g]));
    return attachedGroupIds
      .map((id) => byId.get(id))
      .filter((g): g is ModifierGroup => Boolean(g && g.options.length > 0));
  }, [modifierGroups, attachedGroupIds]);

  const extraSen = useMemo(() => {
    let sum = 0;
    for (const group of attachedGroups) {
      const picked = selectedAddonIds[group.id] ?? [];
      for (const opt of group.options) {
        if (picked.includes(opt.id)) {
          sum += opt.priceDeltaSen;
        }
      }
    }
    return sum;
  }, [attachedGroups, selectedAddonIds]);

  const minVariantPrice = useMemo(() => {
    if (!hasVariants) return basePriceRm;
    const pool = availableVariants.length > 0 ? availableVariants : cleanedVariants;
    return Math.min(...pool.map((v) => v.price));
  }, [hasVariants, availableVariants, cleanedVariants, basePriceRm]);

  const cardDisplayPrice = hasVariants
    ? `From ${currency} ${minVariantPrice.toFixed(2)}`
    : `${currency} ${basePriceRm.toFixed(2)}`;

  const sheetUnitPrice = (activeVariant ? activeVariant.price : basePriceRm) + extraSen / 100;
  const canQuickAdd = !isSoldOut && !hasVariants && attachedGroups.length === 0;

  const toggleAddon = (group: ModifierGroup, optId: string) => {
    setSelectedAddonIds((prev) => {
      const current = prev[group.id] ?? [];
      if (group.selectionType === 'single') {
        return { ...prev, [group.id]: current.includes(optId) ? [] : [optId] };
      }
      if (current.includes(optId)) {
        return { ...prev, [group.id]: current.filter((id) => id !== optId) };
      }
      return { ...prev, [group.id]: [...current, optId] };
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#F4F4F5]">
      {/* Preview Toolbar */}
      <div className="px-4 py-3 border-b border-[#E4E4E7] bg-white/80 backdrop-blur-xs flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="text-[12px] font-bold text-[#18181B] truncate">Live Preview</span>
        </div>

        <div className="inline-flex p-0.5 rounded-lg bg-[#F4F4F5] border border-[#E4E4E7] shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('sheet')}
            className={`h-7 px-2.5 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
              viewMode === 'sheet'
                ? 'bg-white text-[#18181B] shadow-2xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Smartphone className="w-3 h-3" />
            Sheet
          </button>
          <button
            type="button"
            onClick={() => setViewMode('card')}
            className={`h-7 px-2.5 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
              viewMode === 'card'
                ? 'bg-white text-[#18181B] shadow-2xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <LayoutGrid className="w-3 h-3" />
            Card
          </button>
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center">
        {viewMode === 'card' ? (
          <div className="w-full max-w-[230px] mt-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#71717A] text-center mb-2.5">
              Storefront Grid Card
            </p>
            <div className="bg-white rounded-2xl p-3 border border-[#E4E4E7] shadow-sm">
              <div className="relative w-full mb-2">
                <div className={isSoldOut ? 'opacity-55 grayscale-[30%]' : ''}>
                  {coverUrl ? (
                    <div className="w-full aspect-square rounded-2xl bg-[#F4F4F5] overflow-hidden">
                      <img
                        src={coverUrl}
                        alt={title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <ProductIllustration type={illustrationKey as IllustrationType} />
                  )}
                </div>

                {isSoldOut ? (
                  <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full bg-[#181C19]/85 text-white text-[10px] font-bold tracking-wide">
                    Sold Out
                  </span>
                ) : lowStockCount !== null ? (
                  <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full bg-amber-500/95 text-white text-[10px] font-bold shadow-xs">
                    Only {lowStockCount} left
                  </span>
                ) : null}

                {hasVariants && !isSoldOut && (
                  <span className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded-full bg-white/92 backdrop-blur-xs border border-[#E4E4E7] text-[10px] font-semibold text-[#18181B] shadow-2xs">
                    {cleanedVariants.length} options
                  </span>
                )}

                {canQuickAdd && (
                  <span className="absolute bottom-2 right-2 z-20 w-8 h-8 rounded-full bg-white/95 text-[#18181B] border border-[#D4D4D8] shadow-sm flex items-center justify-center">
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                  </span>
                )}
              </div>

              <span className="text-[10px] font-medium text-[#71717A] leading-tight block">
                {tag.trim() || 'Tag'}
              </span>
              <h4 className="mt-0.5 font-display text-[13.5px] font-bold text-[#18181B] leading-[1.25] line-clamp-2">
                {title || 'Untitled Product'}
              </h4>
              <span className="mt-1 text-[13px] font-semibold text-[#18181B] tabular-nums block">
                {cardDisplayPrice}
              </span>
            </div>
          </div>
        ) : (
          /* Mobile Product Sheet Frame */
          <div className="w-full max-w-[340px] bg-white rounded-[26px] border border-[#E4E4E7] shadow-[0_14px_34px_rgba(24,24,27,0.08)] overflow-hidden flex flex-col">
            {/* Hero Image / Gallery */}
            <div className="relative w-full aspect-[4/3] bg-[#F4F4F5] overflow-hidden flex items-center justify-center shrink-0">
              {activePhotoUrl ? (
                <img
                  src={activePhotoUrl}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center [&>div]:!h-full [&>div]:!w-full [&>div]:!rounded-none [&_svg]:!w-24 [&_svg]:!h-24">
                  <ProductIllustration type={illustrationKey as IllustrationType} />
                </div>
              )}

              {isSoldOut && (
                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#18181B]/85 text-white text-[10.5px] font-bold">
                  Sold Out
                </span>
              )}

              {galleryUrls.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous preview photo"
                    onClick={() =>
                      setActivePhotoIdx((prev) =>
                        prev <= 0 ? galleryUrls.length - 1 : prev - 1
                      )
                    }
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-[#18181B] shadow-xs flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next preview photo"
                    onClick={() =>
                      setActivePhotoIdx((prev) =>
                        prev >= galleryUrls.length - 1 ? 0 : prev + 1
                      )
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-[#18181B] shadow-xs flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-semibold tabular-nums">
                    {safePhotoIdx + 1} / {galleryUrls.length}
                  </span>
                </>
              )}
            </div>

            {/* Gallery Thumbnails */}
            {galleryUrls.length > 1 && (
              <div className="px-3.5 pt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {galleryUrls.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`w-11 h-11 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                      idx === safePhotoIdx
                        ? 'border-[#18181B]'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Product Details */}
            <div className="p-4 space-y-3.5">
              <div>
                {tag.trim() && (
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#71717A]">
                    {tag.trim()}
                  </span>
                )}
                <div className="flex items-start justify-between gap-2 mt-0.5">
                  <h4 className="font-display text-[17px] font-extrabold text-[#18181B] leading-tight">
                    {title || 'Untitled Product'}
                  </h4>
                  <span className="text-[15px] font-extrabold text-[#18181B] tabular-nums shrink-0">
                    {currency} {sheetUnitPrice.toFixed(2)}
                  </span>
                </div>
                {lowStockCount !== null && (
                  <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10.5px] font-semibold">
                    Only {lowStockCount} left in stock
                  </span>
                )}
                {description.trim() && (
                  <p className="mt-2 text-[12.5px] text-[#52525B] leading-relaxed">
                    {description.trim()}
                  </p>
                )}
              </div>

              {/* Variants */}
              {hasVariants && (
                <div className="space-y-1.5 pt-1 border-t border-[#F4F4F5]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-bold text-[#18181B]">Select Option</span>
                    <span className="text-[10px] font-semibold text-[#71717A]">Required</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cleanedVariants.map((v, idx) => {
                      const active = idx === safeVariantIdx;
                      return (
                        <button
                          key={`${v.label}-${idx}`}
                          type="button"
                          disabled={!v.isAvailable}
                          onClick={() => setSelectedVariantIdx(idx)}
                          className={`px-2.5 py-1.5 rounded-xl border text-[11.5px] font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:line-through ${
                            active
                              ? 'bg-[#18181B] text-white border-[#18181B]'
                              : 'bg-white text-[#18181B] border-[#E4E4E7] hover:border-[#A1A1AA]'
                          }`}
                        >
                          <span>{v.label}</span>
                          <span className={`ml-1.5 text-[10.5px] tabular-nums ${active ? 'text-white/80' : 'text-[#71717A]'}`}>
                            {currency} {v.price.toFixed(2)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Attached Add-ons */}
              {attachedGroups.map((group) => {
                const picked = selectedAddonIds[group.id] ?? [];
                return (
                  <div key={group.id} className="space-y-1.5 pt-1 border-t border-[#F4F4F5]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-bold text-[#18181B]">{group.name}</span>
                      <span className="text-[10px] text-[#71717A]">
                        {group.selectionType === 'multiple' ? 'Optional · Multi' : 'Optional'}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {group.options.map((opt) => {
                        const checked = picked.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleAddon(group, opt.id)}
                            className={`w-full px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 text-[11.5px] transition-colors cursor-pointer ${
                              checked
                                ? 'bg-[#ECFDF5] border-emerald-400 text-[#18181B]'
                                : 'bg-white border-[#E4E4E7] text-[#52525B]'
                            }`}
                          >
                            <span className="font-medium truncate">{opt.label}</span>
                            {opt.priceDeltaSen > 0 && (
                              <span className="text-[11px] font-semibold tabular-nums shrink-0 text-[#18181B]">
                                +{currency} {(opt.priceDeltaSen / 100).toFixed(2)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Product Story */}
              {longDescription.trim() && (
                <div className="pt-2.5 border-t border-[#E4E4E7]">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#71717A] block mb-1.5">
                    About This Product
                  </span>
                  <ProductStoryContent content={longDescription} />
                </div>
              )}
            </div>

            {/* Mock Add-to-Bag Footer */}
            <div className="px-4 py-3 border-t border-[#E4E4E7] bg-[#FAFAFA] shrink-0">
              <div
                className={`w-full h-10 rounded-xl flex items-center justify-center text-[12.5px] font-bold ${
                  isSoldOut
                    ? 'bg-[#E4E4E7] text-[#71717A]'
                    : 'bg-[#18181B] text-white'
                }`}
              >
                {isSoldOut
                  ? 'Sold Out'
                  : `Add to Bag · ${currency} ${sheetUnitPrice.toFixed(2)}`}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
