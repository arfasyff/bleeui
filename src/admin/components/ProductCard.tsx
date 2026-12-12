import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Loader2, SlidersHorizontal } from 'lucide-react';
import { ProductIllustration } from '../../components/illustrations/MenuIllustrations';
import type { IllustrationType } from '../../types/menu';
import { adminApi, type AdminMenuItem } from '../adminApi';

interface ProductCardProps {
  item: AdminMenuItem;
  currency: string;
  canEdit: boolean;
  onUpdated: (next: AdminMenuItem) => void;
  onOpenEditor: (item: AdminMenuItem) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  item,
  currency,
  canEdit,
  onUpdated,
  onOpenEditor,
}) => {
  const [title, setTitle] = useState(item.title);
  const [priceStr, setPriceStr] = useState((item.priceSen / 100).toFixed(2));
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setTitle(item.title);
    setPriceStr((item.priceSen / 100).toFixed(2));
  }, [item.title, item.priceSen]);

  const flashSaved = () => {
    setSaveState('saved');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSaveState('idle'), 1500);
  };

  const commitPatch = async (
    patch: Parameters<typeof adminApi.updateMenuItem>[1],
    optimistic: Partial<AdminMenuItem>
  ) => {
    if (!canEdit) return;
    const previous = item;
    setSaveState('saving');
    onUpdated({ ...item, ...optimistic });
    try {
      await adminApi.updateMenuItem(item.id, patch);
      flashSaved();
    } catch {
      onUpdated(previous);
      setTitle(previous.title);
      setPriceStr((previous.priceSen / 100).toFixed(2));
      setSaveState('idle');
    }
  };

  const handleTitleBlur = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(item.title);
      return;
    }
    if (trimmed !== item.title) {
      commitPatch({ title: trimmed }, { title: trimmed });
    }
  };

  const handlePriceBlur = () => {
    const parsed = parseFloat(priceStr);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setPriceStr((item.priceSen / 100).toFixed(2));
      return;
    }
    const nextSen = Math.round(parsed * 100);
    setPriceStr((nextSen / 100).toFixed(2));
    if (nextSen !== item.priceSen) {
      commitPatch({ priceSen: nextSen }, { priceSen: nextSen });
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canEdit) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadMenuItemImage(item.id, file);
      onUpdated({ ...item, imageUrl: res.imageUrl });
      flashSaved();
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const optCount = item.modifierGroupIds?.length ?? 0;

  return (
    <div
      className={`group rounded-2xl border bg-white overflow-hidden flex flex-col transition-all ${
        item.isAvailable
          ? 'border-[#E4E4E7] hover:border-[#C5D6CC] hover:shadow-[0_6px_20px_rgba(24,28,25,0.06)]'
          : 'border-[#E4E4E7] opacity-75'
      }`}
    >
      {/* Visual Square Media Top */}
      <div className="relative aspect-square bg-[#F4F4F5] overflow-hidden">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />

        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-2 pointer-events-none">
            <ProductIllustration type={item.illustrationKey as IllustrationType} />
          </div>
        )}

        {/* Top-Right Stock Toggle */}
        <button
          type="button"
          disabled={!canEdit}
          onClick={() =>
            commitPatch({ isAvailable: !item.isAvailable }, { isAvailable: !item.isAvailable })
          }
          className={`absolute top-2 right-2 z-10 h-6 px-2 rounded-full text-[10.5px] font-bold shadow-xs backdrop-blur-xs transition-colors cursor-pointer disabled:cursor-default ${
            item.isAvailable
              ? 'bg-emerald-600/90 text-white hover:bg-emerald-700'
              : 'bg-stone-800/85 text-white hover:bg-stone-900'
          }`}
        >
          {item.isAvailable ? 'In Stock' : 'Sold Out'}
        </button>

        {/* Bottom-Left Photo Upload Button */}
        {canEdit && (
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            title="Upload product photo"
            className="absolute bottom-2 left-2 z-10 h-7 px-2 rounded-lg bg-black/55 hover:bg-black/75 text-white text-[10.5px] font-semibold flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Camera className="w-3 h-3" />
            )}
            <span>Photo</span>
          </button>
        )}

        {/* Save indicator pill */}
        {saveState !== 'idle' && (
          <span className="absolute top-2 left-2 z-10 h-6 px-2 rounded-full bg-white/95 text-[#18181B] text-[10.5px] font-bold flex items-center gap-1 shadow-xs">
            {saveState === 'saving' ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Check className="w-3 h-3" />
            )}
            {saveState === 'saved' && 'Saved'}
          </span>
        )}
      </div>

      {/* Card Body: Inline Title + Inline Price */}
      <div className="p-3 flex-1 flex flex-col justify-between gap-2">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#71717A] block truncate">
            {item.tag || item.itemType}
          </span>

          {canEdit ? (
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleBlur}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
                if (e.key === 'Escape') {
                  setTitle(item.title);
                  e.currentTarget.blur();
                }
              }}
              aria-label="Product title"
              className="mt-0.5 w-full font-display text-[13.5px] font-bold text-[#18181B] bg-transparent rounded px-1 -mx-1 border border-transparent hover:border-[#D4D4D8] focus:border-[#18181B] focus:bg-white focus:outline-none truncate"
            />
          ) : (
            <h4 className="mt-0.5 font-display text-[13.5px] font-bold text-[#18181B] leading-snug line-clamp-2">
              {item.title}
            </h4>
          )}

          {/* Inline Price */}
          <div className="mt-1 flex items-center gap-1">
            <span className="text-[11.5px] font-semibold text-[#18181B]">{currency}</span>
            {canEdit ? (
              <input
                type="number"
                step="0.10"
                min="0"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                onBlur={handlePriceBlur}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                  if (e.key === 'Escape') {
                    setPriceStr((item.priceSen / 100).toFixed(2));
                    e.currentTarget.blur();
                  }
                }}
                aria-label={`Price for ${item.title}`}
                className="w-[66px] h-6 px-1.5 rounded bg-[#F4F4F5]/80 border border-transparent hover:border-[#D4D4D8] focus:border-[#18181B] focus:bg-white text-[12.5px] font-bold text-[#18181B] tabular-nums focus:outline-none"
              />
            ) : (
              <span className="text-[12.5px] font-bold text-[#18181B] tabular-nums">
                {(item.priceSen / 100).toFixed(2)}
              </span>
            )}
          </div>
        </div>

        {/* Footer: Variants / Add-ons Count + Customize Button */}
        <div className="pt-2 border-t border-[#F4F4F5] flex items-center justify-between gap-1.5">
          <span className="text-[10.5px] text-[#71717A] truncate">
            {(() => {
              const vCount = item.variants?.length ?? 0;
              if (vCount > 0) {
                const tracked = (item.variants ?? []).filter(
                  (v) => v.stockQty !== null && v.stockQty !== undefined
                );
                if (tracked.length > 0) {
                  const totalStock = tracked.reduce((s, v) => s + (v.stockQty ?? 0), 0);
                  return (
                    <span className={totalStock <= 5 ? 'text-amber-700 font-semibold' : ''}>
                      {vCount} var · {totalStock} left
                    </span>
                  );
                }
                const soldOutCount = (item.variants ?? []).filter((v) => !v.isAvailable).length;
                return soldOutCount > 0
                  ? `${vCount} variants · ${soldOutCount} sold out`
                  : `${vCount} ${vCount === 1 ? 'variant' : 'variants'}`;
              }
              if (item.stockQty !== null && item.stockQty !== undefined) {
                return (
                  <span className={item.stockQty <= 5 ? 'text-amber-700 font-semibold' : ''}>
                    {item.stockQty} in stock
                  </span>
                );
              }
              return optCount === 0
                ? 'Single price'
                : `${optCount} ${optCount === 1 ? 'add-on' : 'add-ons'}`;
            })()}
          </span>
          {canEdit && (
            <button
              type="button"
              onClick={() => onOpenEditor(item)}
              className="h-7 px-2 rounded-lg bg-[#F4F4F5] hover:bg-[#ECFDF5] text-[#18181B] hover:text-[#18181B] text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-3 h-3" />
              Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
