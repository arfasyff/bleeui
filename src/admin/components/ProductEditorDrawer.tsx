import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  FileText,
  ImagePlus,
  Loader2,
  PenLine,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ProductIllustration } from '../../components/illustrations/MenuIllustrations';
import { ProductStoryContent } from '../../lib/renderStory';
import type { IllustrationType, ModifierGroup, ProductImage, ProductVariant } from '../../types/menu';
import { adminApi, type AdminCategory, type AdminMenuItem } from '../adminApi';
import { ProductLivePreview } from './ProductLivePreview';

interface ProductEditorDrawerProps {
  item: AdminMenuItem;
  categories: AdminCategory[];
  modifierGroups: ModifierGroup[];
  currency: string;
  onUpdated: (next: AdminMenuItem) => void;
  onDeleted: (id: string) => void;
  onModifiersChanged?: () => Promise<void> | void;
  onClose: () => void;
}

const PRODUCT_TYPE_SUGGESTIONS = [
  'Apparel',
  'Hijab & Scarves',
  'Beauty & Skincare',
  'Fragrance',
  'Gift & Hamper',
  'Accessory',
  'Electronics',
  'Home & Living',
  'Digital',
  'Other',
];

const VARIANT_PRESETS: Array<{ id: string; label: string; choices: string[] }> = [
  { id: 'sizes', label: 'Sizes (S / M / L / XL)', choices: ['S', 'M', 'L', 'XL'] },
  { id: 'volume', label: 'Volume (30ml / 50ml / 100ml)', choices: ['30ml', '50ml', '100ml'] },
  { id: 'tier', label: 'Standard / Deluxe', choices: ['Standard', 'Deluxe'] },
];

const STORY_SNIPPETS: Array<{ label: string; text: string }> = [
  {
    label: '+ Highlights',
    text: '\n## Highlights\n- **Material:** 100% breathable cotton\n- **Feel:** Lightweight & comfortable for Malaysian weather\n- **Ready stock:** Ships within 1–2 working days\n',
  },
  {
    label: '+ Size Guide',
    text: '\n## Size Guide\n- **S:** Chest 36" · Length 26"\n- **M:** Chest 38" · Length 27"\n- **L:** Chest 40" · Length 28"\n',
  },
  {
    label: '+ Care & Shipping',
    text: '\n## Care & Shipping\n- Cold gentle wash, hang dry\n- Packed safely in eco-friendly mailer\n',
  },
];

interface DraftVariant {
  id?: string;
  label: string;
  sku: string;
  priceStr: string;
  stockStr: string;
  weightStr: string;
  isAvailable: boolean;
}

export const ProductEditorDrawer: React.FC<ProductEditorDrawerProps> = ({
  item,
  categories,
  modifierGroups,
  currency,
  onUpdated,
  onDeleted,
  onModifiersChanged,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'story' | 'options'>('details');
  const [storyMode, setStoryMode] = useState<'write' | 'preview'>('write');
  const [showDesktopPreview, setShowDesktopPreview] = useState(true);
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  const [tag, setTag] = useState(item.tag);
  const [itemType, setItemType] = useState(item.itemType);
  const [categoryId, setCategoryId] = useState(item.categoryId);
  const [description, setDescription] = useState(item.description);
  const [longDescription, setLongDescription] = useState(item.longDescription ?? '');
  const [coverUrl, setCoverUrl] = useState<string | null>(item.imageUrl);
  const [galleryImages, setGalleryImages] = useState<ProductImage[]>(item.images ?? []);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [stockStr, setStockStr] = useState(
    item.stockQty !== null && item.stockQty !== undefined ? String(item.stockQty) : ''
  );
  const [weightStr, setWeightStr] = useState(
    item.weightGrams && item.weightGrams > 0 ? String(item.weightGrams) : ''
  );
  const [costStr, setCostStr] = useState(
    item.costSen !== null && item.costSen !== undefined ? (item.costSen / 100).toFixed(2) : ''
  );
  const [attachedGroupIds, setAttachedGroupIds] = useState<string[]>(item.modifierGroupIds ?? []);
  const [variants, setVariants] = useState<DraftVariant[]>(() =>
    (item.variants ?? []).map((v) => ({
      id: v.id,
      label: v.label,
      sku: v.sku ?? '',
      priceStr: (v.priceSen / 100).toFixed(2),
      stockStr: v.stockQty !== null && v.stockQty !== undefined ? String(v.stockQty) : '',
      weightStr: v.weightGrams !== null && v.weightGrams !== undefined ? String(v.weightGrams) : '',
      isAvailable: v.isAvailable,
    }))
  );
  const [showSku, setShowSku] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Quick inline add-on creator
  const [showCreateAddon, setShowCreateAddon] = useState(false);
  const [addonGroupName, setAddonGroupName] = useState('');
  const [addonLabel, setAddonLabel] = useState('');
  const [addonPrice, setAddonPrice] = useState('5.00');
  const [creatingAddon, setCreatingAddon] = useState(false);

  const basePriceRm = item.priceSen / 100;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setSaveError(null);
    try {
      const res = await adminApi.uploadMenuItemImage(item.id, file);
      setCoverUrl(res.imageUrl);
      onUpdated({ ...item, imageUrl: res.imageUrl, images: galleryImages });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to upload cover photo');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleRemoveCover = async () => {
    setUploadingPhoto(true);
    try {
      await adminApi.updateMenuItem(item.id, { imageUrl: null });
      setCoverUrl(null);
      onUpdated({ ...item, imageUrl: null, images: galleryImages });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUploadGalleryPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const remainingSlots = Math.max(0, 5 - galleryImages.length);
    const toUpload = files.slice(0, remainingSlots);
    if (toUpload.length === 0) {
      setSaveError('Maximum 5 extra gallery photos per product.');
      e.target.value = '';
      return;
    }

    setUploadingPhoto(true);
    setSaveError(null);
    try {
      const added: ProductImage[] = [];
      for (const f of toUpload) {
        const res = await adminApi.uploadProductGalleryImage(item.id, f);
        added.push(res);
      }
      const nextImages = [...galleryImages, ...added];
      setGalleryImages(nextImages);
      onUpdated({ ...item, imageUrl: coverUrl, images: nextImages });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to upload gallery photo');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleDeleteGalleryPhoto = async (imageId: string) => {
    setUploadingPhoto(true);
    try {
      await adminApi.deleteProductGalleryImage(item.id, imageId);
      const nextImages = galleryImages.filter((img) => img.id !== imageId);
      setGalleryImages(nextImages);
      onUpdated({ ...item, imageUrl: coverUrl, images: nextImages });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleToggleGroup = (groupId: string) => {
    setAttachedGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const handleApplyVariantPreset = (choices: string[]) => {
    const defaultPrice = basePriceRm.toFixed(2);
    setVariants(
      choices.map((label) => ({
        label,
        sku: '',
        priceStr: defaultPrice,
        stockStr: '',
        weightStr: '',
        isAvailable: true,
      }))
    );
  };

  const handleAddVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        label: '',
        sku: '',
        priceStr: basePriceRm.toFixed(2),
        stockStr: '',
        weightStr: '',
        isAvailable: true,
      },
    ]);
  };

  const handleCreateQuickAddon = async () => {
    const groupName = addonGroupName.trim();
    const label = addonLabel.trim();
    if (!groupName || !label) return;
    const priceDeltaSen = Math.max(0, Math.round((parseFloat(addonPrice) || 0) * 100));
    setCreatingAddon(true);
    try {
      const created = await adminApi.createModifierGroup({
        name: groupName,
        selectionType: 'multiple',
        sortOrder: modifierGroups.length + 1,
      });
      await adminApi.createModifierOption(created.id, {
        label,
        shortLabel: label.slice(0, 24),
        priceDeltaSen,
      });
      const nextAttached = [...attachedGroupIds, created.id];
      setAttachedGroupIds(nextAttached);
      await adminApi.setItemModifiers(item.id, nextAttached);
      onUpdated({ ...item, modifierGroupIds: nextAttached });
      await onModifiersChanged?.();
      setAddonGroupName('');
      setAddonLabel('');
      setAddonPrice('5.00');
      setShowCreateAddon(false);
    } finally {
      setCreatingAddon(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);

    const cleanedVariants: Array<{
      id?: string;
      label: string;
      sku: string | null;
      priceSen: number;
      isAvailable: boolean;
      stockQty: number | null;
      weightGrams: number | null;
    }> = [];

    for (const v of variants) {
      const label = v.label.trim();
      if (!label) continue;
      const parsed = parseFloat(v.priceStr);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setSaveError(`Invalid price for variant "${label}".`);
        setActiveTab('options');
        return;
      }
      const trimmedStock = v.stockStr.trim();
      let vStock: number | null = null;
      if (trimmedStock !== '') {
        const parsedStock = parseInt(trimmedStock, 10);
        if (!Number.isFinite(parsedStock) || parsedStock < 0) {
          setSaveError(`Invalid stock count for variant "${label}".`);
          setActiveTab('options');
          return;
        }
        vStock = parsedStock;
      }
      const trimmedVarWeight = v.weightStr.trim();
      let vWeight: number | null = null;
      if (trimmedVarWeight !== '') {
        const parsedWeight = parseInt(trimmedVarWeight, 10);
        if (!Number.isFinite(parsedWeight) || parsedWeight < 0) {
          setSaveError(`Invalid weight for variant "${label}".`);
          setActiveTab('options');
          return;
        }
        vWeight = parsedWeight;
      }
      cleanedVariants.push({
        id: v.id,
        label,
        sku: v.sku.trim() || null,
        priceSen: Math.round(parsed * 100),
        isAvailable: vStock === 0 ? false : v.isAvailable,
        stockQty: vStock,
        weightGrams: vWeight,
      });
    }

    const trimmedItemStock = stockStr.trim();
    let itemStockQty: number | null = null;
    if (trimmedItemStock !== '') {
      const parsedItemStock = parseInt(trimmedItemStock, 10);
      if (!Number.isFinite(parsedItemStock) || parsedItemStock < 0) {
        setSaveError('Invalid stock quantity.');
        setActiveTab('details');
        return;
      }
      itemStockQty = parsedItemStock;
    }

    const trimmedWeight = weightStr.trim();
    let itemWeightGrams = 0;
    if (trimmedWeight !== '') {
      const parsedWeight = parseInt(trimmedWeight, 10);
      if (!Number.isFinite(parsedWeight) || parsedWeight < 0) {
        setSaveError('Invalid product weight.');
        setActiveTab('details');
        return;
      }
      itemWeightGrams = parsedWeight;
    }

    const trimmedCost = costStr.trim();
    let itemCostSen: number | null = null;
    if (trimmedCost !== '') {
      const parsedCost = parseFloat(trimmedCost);
      if (!Number.isFinite(parsedCost) || parsedCost < 0) {
        setSaveError('Invalid product cost.');
        setActiveTab('details');
        return;
      }
      itemCostSen = Math.round(parsedCost * 100);
    }

    const trimmedStory = longDescription.trim() || null;

    setSaving(true);
    try {
      const [, , variantsRes] = await Promise.all([
        adminApi.updateMenuItem(item.id, {
          tag: tag.trim(),
          itemType: itemType.trim() || 'Product',
          categoryId,
          description: description.trim(),
          longDescription: trimmedStory,
          costSen: itemCostSen,
          stockQty: itemStockQty,
          weightGrams: itemWeightGrams,
          ...(itemStockQty === 0 ? { isAvailable: false } : {}),
        }),
        adminApi.setItemModifiers(item.id, attachedGroupIds),
        adminApi.setItemVariants(item.id, cleanedVariants),
      ]);

      const nextVariants: ProductVariant[] = variantsRes.variants;
      const nextPriceSen =
        nextVariants.length > 0
          ? Math.min(
              ...(nextVariants.some((v) => v.isAvailable)
                ? nextVariants.filter((v) => v.isAvailable).map((v) => v.priceSen)
                : nextVariants.map((v) => v.priceSen))
            )
          : item.priceSen;

      onUpdated({
        ...item,
        tag: tag.trim(),
        itemType: itemType.trim() || 'Product',
        categoryId,
        description: description.trim(),
        longDescription: trimmedStory,
        imageUrl: coverUrl,
        images: galleryImages,
        costSen: itemCostSen,
        stockQty: itemStockQty,
        weightGrams: itemWeightGrams,
        isAvailable: itemStockQty === 0 ? false : item.isAvailable,
        priceSen: nextPriceSen,
        modifierGroupIds: attachedGroupIds,
        variants: nextVariants,
      });
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${item.title}" from the catalog?`)) return;
    await adminApi.deleteMenuItem(item.id);
    onDeleted(item.id);
    onClose();
  };

  const totalPhotosCount = (coverUrl ? 1 : 0) + galleryImages.length;

  const livePreviewNode = (
    <ProductLivePreview
      title={item.title}
      tag={tag}
      description={description}
      longDescription={longDescription}
      basePriceRm={basePriceRm}
      currency={currency}
      coverUrl={coverUrl}
      galleryImages={galleryImages}
      illustrationKey={item.illustrationKey}
      stockStr={stockStr}
      variants={variants}
      modifierGroups={modifierGroups}
      attachedGroupIds={attachedGroupIds}
    />
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex justify-end"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full bg-white h-full shadow-2xl flex overflow-hidden transition-[max-width] duration-200 ${
          showDesktopPreview ? 'max-w-[540px] lg:max-w-[940px]' : 'max-w-[540px]'
        }`}
      >
        {/* Desktop Split Live Preview Pane */}
        {showDesktopPreview && (
          <div className="hidden lg:flex w-[390px] shrink-0 border-r border-[#E4E4E7] flex-col h-full">
            {livePreviewNode}
          </div>
        )}

        <form onSubmit={handleSave} className="flex-1 min-w-0 h-full flex flex-col bg-white">
          {/* Header */}
          <div className="px-5 pt-4 pb-3 border-b border-[#E4E4E7] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#F4F4F5] overflow-hidden flex items-center justify-center shrink-0">
                {coverUrl ? (
                  <img src={coverUrl} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-[88px] scale-[0.45] origin-center pointer-events-none">
                    <ProductIllustration type={item.illustrationKey as IllustrationType} />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-[16px] font-bold text-[#18181B] truncate">
                  {item.title}
                </h3>
                <p className="text-[12px] font-semibold text-[#52525B] tabular-nums">
                  {variants.length > 0 ? 'From ' : ''}
                  {currency} {basePriceRm.toFixed(2)}
                  {totalPhotosCount > 0 ? ` · ${totalPhotosCount} photos` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowDesktopPreview((v) => !v)}
                className={`hidden lg:inline-flex h-8 px-2.5 rounded-lg border text-[11.5px] font-semibold items-center gap-1.5 transition-colors cursor-pointer ${
                  showDesktopPreview
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-white text-[#52525B] border-[#D4D4D8] hover:text-[#18181B]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>

              <button
                type="button"
                onClick={() => setShowMobilePreview((v) => !v)}
                className={`lg:hidden inline-flex h-8 px-2.5 rounded-lg border text-[11.5px] font-semibold items-center gap-1.5 transition-colors cursor-pointer ${
                  showMobilePreview
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-white text-[#52525B] border-[#D4D4D8] hover:text-[#18181B]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showMobilePreview ? 'Edit' : 'Preview'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close editor"
                className="w-9 h-9 rounded-full hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showMobilePreview ? (
            <div className="flex-1 min-h-0 lg:hidden flex flex-col">
              {livePreviewNode}
            </div>
          ) : null}

          <div className={showMobilePreview ? 'hidden lg:flex lg:flex-1 lg:min-h-0 lg:flex-col' : 'flex-1 min-h-0 flex flex-col'}>

        {/* Clean 3-Tab Switcher (Details | Story | Options) */}
        <div className="px-5 py-2.5 bg-[#FAFAFA] border-b border-[#E4E4E7] shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F4F4F5]">
            {(
              [
                { id: 'details', label: 'Details', icon: ImagePlus },
                { id: 'story', label: 'Story', icon: FileText },
                { id: 'options', label: `Options${variants.length > 0 ? ` (${variants.length})` : ''}`, icon: SlidersHorizontal },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-8 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-[#18181B] shadow-2xs'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* ============================================================
              TAB 1: DETAILS (Photos Gallery, Category, Stock, Cost, Summary)
             ============================================================ */}
          {activeTab === 'details' && (
            <>
              {/* Multi-Photo Gallery Manager */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-bold text-[#18181B]">
                    Product Photos{' '}
                    <span className="font-normal text-[#71717A]">(cover + up to 5 gallery)</span>
                  </label>
                  {uploadingPhoto && (
                    <span className="text-[11px] text-[#52525B] flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Uploading...
                    </span>
                  )}
                </div>

                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadCover}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadGalleryPhotos}
                  className="hidden"
                />

                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {/* Cover Photo Slot */}
                  <div className="relative aspect-square rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] overflow-hidden group">
                    {coverUrl ? (
                      <>
                        <img
                          src={coverUrl}
                          alt="Cover"
                          onClick={() => coverInputRef.current?.click()}
                          className="w-full h-full object-cover cursor-pointer"
                        />
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                          Cover
                        </span>
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={handleRemoveCover}
                          aria-label="Remove cover photo"
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={() => coverInputRef.current?.click()}
                        className="w-full h-full flex flex-col items-center justify-center gap-1 text-[#71717A] hover:text-[#18181B] hover:bg-[#F4F4F5] cursor-pointer"
                      >
                        <ImagePlus className="w-4 h-4" />
                        <span className="text-[9.5px] font-semibold">Cover</span>
                      </button>
                    )}
                  </div>

                  {/* Extra Gallery Photos */}
                  {galleryImages.map((img) => (
                    <div
                      key={img.id}
                      className="relative aspect-square rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] overflow-hidden"
                    >
                      <img src={img.imageUrl} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={() => handleDeleteGalleryPhoto(img.id)}
                        aria-label="Remove gallery photo"
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  {/* Add Extra Photo Slot */}
                  {galleryImages.length < 5 && (
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => galleryInputRef.current?.click()}
                      className="aspect-square rounded-xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] hover:bg-[#F4F4F5] text-[#71717A] hover:text-[#18181B] flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="text-[9.5px] font-semibold">Add</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] bg-white text-[12.5px] focus:outline-none focus:border-[#18181B]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                    Product Type
                  </label>
                  <input
                    type="text"
                    list="drawer-product-types"
                    maxLength={30}
                    value={itemType}
                    onChange={(e) => setItemType(e.target.value)}
                    placeholder="Apparel, Beauty, Gift..."
                    className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px] focus:outline-none focus:border-[#18181B]"
                  />
                  <datalist id="drawer-product-types">
                    {PRODUCT_TYPE_SUGGESTIONS.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                    Badge / Tag
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    placeholder="NEW"
                    className="w-full h-10 px-2.5 rounded-xl border border-[#D4D4D8] text-[12.5px] focus:outline-none focus:border-[#18181B]"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                    Weight (g)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={weightStr}
                    onChange={(e) => setWeightStr(e.target.value)}
                    placeholder="e.g. 250"
                    className="w-full h-10 px-2.5 rounded-xl border border-[#D4D4D8] text-[12.5px] tabular-nums focus:outline-none focus:border-[#18181B]"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={stockStr}
                    onChange={(e) => setStockStr(e.target.value)}
                    placeholder="Unlimited"
                    className="w-full h-10 px-2.5 rounded-xl border border-[#D4D4D8] text-[12.5px] tabular-nums focus:outline-none focus:border-[#18181B]"
                  />
                </div>
              </div>

              {/* Product Cost (Optional) + Live Margin Preview */}
              {(() => {
                const parsedCost = parseFloat(costStr);
                const hasValidCost =
                  costStr.trim() !== '' && Number.isFinite(parsedCost) && parsedCost >= 0;
                const profitRm = hasValidCost ? basePriceRm - parsedCost : null;
                const marginPct =
                  hasValidCost && basePriceRm > 0
                    ? Math.round(((basePriceRm - parsedCost) / basePriceRm) * 100)
                    : null;
                return (
                  <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-between gap-3">
                    <div className="w-[150px] shrink-0">
                      <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                        Unit Cost ({currency}) <span className="text-[#A1A1AA]">· optional</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.10"
                        value={costStr}
                        onChange={(e) => setCostStr(e.target.value)}
                        placeholder="e.g. 35.00"
                        className="w-full h-9 px-2.5 rounded-lg border border-[#D4D4D8] bg-white text-[12.5px] tabular-nums focus:outline-none focus:border-[#18181B]"
                      />
                    </div>
                    <div className="flex-1 text-right">
                      {hasValidCost && profitRm !== null ? (
                        <>
                          <span className="block text-[10.5px] font-medium text-[#71717A]">
                            Est. Profit / Unit
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 mt-0.5 text-[13px] font-bold tabular-nums ${
                              profitRm <= 0
                                ? 'text-rose-600'
                                : marginPct !== null && marginPct < 25
                                ? 'text-amber-700'
                                : 'text-[#059669]'
                            }`}
                          >
                            {currency} {profitRm.toFixed(2)}
                            {marginPct !== null && (
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold ${
                                  profitRm <= 0
                                    ? 'bg-rose-100 text-rose-700'
                                    : marginPct < 25
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-[#ECFDF5] text-[#047857]'
                                }`}
                              >
                                {marginPct}%
                              </span>
                            )}
                          </span>
                        </>
                      ) : (
                        <p className="text-[11px] text-[#71717A] leading-snug">
                          Record your cost to unlock profit &amp; margin analytics.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                  Short Summary <span className="text-[#A1A1AA] font-normal">· 1–2 lines</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Quick 1-line summary shown right under the product title..."
                  className="w-full p-3 rounded-xl border border-[#D4D4D8] text-[12.5px] focus:outline-none focus:border-[#18181B] resize-none"
                />
              </div>
            </>
          )}

          {/* ============================================================
              TAB 2: STORY (Mini-Blog Rich Description + Live Preview)
             ============================================================ */}
          {activeTab === 'story' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <label className="block text-[12.5px] font-bold text-[#18181B]">
                    Product Story / Mini-Blog
                  </label>
                  <p className="text-[11px] text-[#71717A]">
                    Add highlights, size charts, materials, or care tips. Loaded lazily when buyers open the product.
                  </p>
                </div>

                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F4F4F5] shrink-0">
                  <button
                    type="button"
                    onClick={() => setStoryMode('write')}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                      storyMode === 'write'
                        ? 'bg-white text-[#18181B] shadow-2xs'
                        : 'text-[#52525B]'
                    }`}
                  >
                    <PenLine className="w-3 h-3" />
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setStoryMode('preview')}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                      storyMode === 'preview'
                        ? 'bg-white text-[#18181B] shadow-2xs'
                        : 'text-[#52525B]'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    Preview
                  </button>
                </div>
              </div>

              {storyMode === 'write' ? (
                <>
                  {/* Quick-Insert Template Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10.5px] font-semibold text-[#71717A]">Quick insert:</span>
                    {STORY_SNIPPETS.map((snip) => (
                      <button
                        key={snip.label}
                        type="button"
                        onClick={() =>
                          setLongDescription((prev) =>
                            prev.trim() ? `${prev.trimEnd()}\n${snip.text}` : snip.text.trimStart()
                          )
                        }
                        className="h-6 px-2.5 rounded-md border border-[#D4D4D8] bg-white hover:border-[#18181B] text-[11px] font-medium text-[#52525B] hover:text-[#18181B] cursor-pointer"
                      >
                        {snip.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={13}
                    maxLength={6000}
                    value={longDescription}
                    onChange={(e) => setLongDescription(e.target.value)}
                    placeholder={`Write your product story here...\n\nTip:\n## Section Heading\n- **Highlight:** Soft breathable fabric\n- Easy to care for`}
                    className="w-full p-3.5 rounded-xl border border-[#D4D4D8] text-[13px] leading-relaxed focus:outline-none focus:border-[#18181B] font-sans"
                  />

                  <div className="flex items-center justify-between text-[11px] text-[#71717A]">
                    <span>Supports ## Headings, **bold**, and - bullet points</span>
                    <span className="tabular-nums">{longDescription.length} / 6000</span>
                  </div>
                </>
              ) : (
                <div className="p-4 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] min-h-[260px]">
                  {longDescription.trim() ? (
                    <ProductStoryContent content={longDescription} />
                  ) : (
                    <p className="text-[12.5px] text-[#71717A] text-center py-12">
                      Nothing written yet — switch to <strong>Write</strong> or use a quick insert template.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============================================================
              TAB 3: OPTIONS (Variants + Optional Add-ons)
             ============================================================ */}
          {activeTab === 'options' && (
            <>
              {/* SECTION 1: PRODUCT VARIANTS */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <label className="block text-[12.5px] font-bold text-[#18181B]">
                      Product Variants
                    </label>
                    <p className="text-[11px] text-[#71717A]">
                      Sizes, colors, or volumes with their own exact price &amp; Sold Out status.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddVariantRow}
                    className="h-8 px-2.5 rounded-lg bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#047857] text-[11.5px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Variant
                  </button>
                </div>

                {variants.length === 0 ? (
                  <div className="p-3 rounded-xl bg-[#FAFAFA] border border-dashed border-[#D4D4D8] space-y-2">
                    <p className="text-[11.5px] text-[#71717A]">
                      No variants — this product sells at a single price ({currency}{' '}
                      {basePriceRm.toFixed(2)}).
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10.5px] font-semibold text-[#71717A] flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#059669]" />
                        Quick presets:
                      </span>
                      {VARIANT_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleApplyVariantPreset(p.choices)}
                          className="h-6 px-2 rounded-md border border-[#D4D4D8] bg-white hover:border-[#18181B] hover:text-[#18181B] text-[11px] font-medium text-[#52525B] cursor-pointer"
                        >
                          + {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {variants.map((v, idx) => (
                      <div
                        key={v.id ?? `draft-${idx}`}
                        className={`p-2.5 rounded-xl border space-y-2 ${
                          v.isAvailable
                            ? 'bg-white border-[#E4E4E7]'
                            : 'bg-[#FAFAFA] border-[#E4E4E7] opacity-80'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={v.label}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, label: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Variant name (e.g. Size M, 100ml)"
                            className="flex-1 h-8 px-2.5 rounded-lg border border-[#D4D4D8] text-[12px] font-semibold focus:outline-none focus:border-[#18181B]"
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[11px] font-semibold text-[#71717A]">
                              {currency}
                            </span>
                            <input
                              type="number"
                              step="0.10"
                              min="0"
                              value={v.priceStr}
                              onChange={(e) =>
                                setVariants((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, priceStr: e.target.value } : row
                                  )
                                )
                              }
                              aria-label="Variant price"
                              className="w-[74px] h-8 px-2 rounded-lg border border-[#D4D4D8] text-[12px] font-bold tabular-nums text-right focus:outline-none focus:border-[#18181B]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setVariants((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove variant"
                            className="w-7 h-8 rounded-lg hover:bg-rose-50 text-[#71717A] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-1.5">
                          {showSku && (
                            <input
                              type="text"
                              maxLength={40}
                              value={v.sku}
                              onChange={(e) =>
                                setVariants((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, sku: e.target.value } : row
                                  )
                                )
                              }
                              placeholder="SKU (optional)"
                              className="flex-1 min-w-0 h-7 px-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-[11px] text-[#52525B] focus:outline-none focus:border-[#18181B]"
                            />
                          )}
                          <input
                            type="number"
                            min="0"
                            step="10"
                            value={v.weightStr}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, weightStr: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Wt (g)"
                            aria-label="Variant weight in grams"
                            className={`${
                              showSku ? 'w-[66px]' : 'flex-1 min-w-0'
                            } h-7 px-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-[11px] text-[#52525B] tabular-nums focus:outline-none focus:border-[#18181B]`}
                          />
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={v.stockStr}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, stockStr: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Stock ∞"
                            aria-label="Variant stock quantity"
                            className={`${
                              showSku ? 'w-[66px]' : 'flex-1 min-w-0'
                            } h-7 px-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-[11px] text-[#52525B] tabular-nums focus:outline-none focus:border-[#18181B]`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, isAvailable: !row.isAvailable } : row
                                )
                              )
                            }
                            className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors shrink-0 cursor-pointer ${
                              v.isAvailable
                                ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {v.isAvailable ? 'In Stock' : 'Sold Out'}
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="flex justify-end pt-0.5">
                      <button
                        type="button"
                        onClick={() => setShowSku((prev) => !prev)}
                        className="text-[11px] font-semibold text-[#52525B] hover:text-[#18181B] cursor-pointer"
                      >
                        {showSku ? 'Hide SKU field' : '+ Enable SKU field'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 2: OPTIONAL ADD-ONS */}
              <div className="pt-3.5 border-t border-[#F4F4F5] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <label className="block text-[12.5px] font-bold text-[#18181B]">
                      Optional Add-ons
                    </label>
                    <p className="text-[11px] text-[#71717A]">
                      Attach reusable extras like Gift Wrap, Greeting Card, or Bubble Wrap.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreateAddon((v) => !v)}
                    className="h-8 px-2.5 rounded-lg border border-[#D4D4D8] hover:border-[#18181B] text-[#18181B] text-[11.5px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Add-on
                  </button>
                </div>

                {showCreateAddon && (
                  <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#D4D4D8] space-y-2">
                    <p className="text-[11px] font-semibold text-[#18181B]">
                      Create &amp; attach a reusable add-on
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={addonGroupName}
                        onChange={(e) => setAddonGroupName(e.target.value)}
                        placeholder="Group (e.g. Gift Wrap)"
                        className="h-8 px-2.5 rounded-lg border border-[#D4D4D8] bg-white text-[12px]"
                      />
                      <input
                        type="text"
                        value={addonLabel}
                        onChange={(e) => setAddonLabel(e.target.value)}
                        placeholder="Option (e.g. Gift Box)"
                        className="h-8 px-2.5 rounded-lg border border-[#D4D4D8] bg-white text-[12px]"
                      />
                      <input
                        type="number"
                        step="0.50"
                        min="0"
                        value={addonPrice}
                        onChange={(e) => setAddonPrice(e.target.value)}
                        placeholder={`+${currency}`}
                        className="h-8 px-2.5 rounded-lg border border-[#D4D4D8] bg-white text-[12px] tabular-nums"
                      />
                    </div>
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowCreateAddon(false)}
                        className="h-7 px-2.5 rounded-lg text-[11px] font-medium text-[#52525B] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={creatingAddon || !addonGroupName.trim() || !addonLabel.trim()}
                        onClick={handleCreateQuickAddon}
                        className="h-7 px-3 rounded-lg bg-[#18181B] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {creatingAddon && <Loader2 className="w-3 h-3 animate-spin" />}
                        Create &amp; Attach
                      </button>
                    </div>
                  </div>
                )}

                {modifierGroups.length === 0 ? (
                  <p className="text-[11.5px] text-[#71717A] italic">
                    No add-on groups yet. Click “New Add-on” above to create one.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {modifierGroups.map((group) => {
                      const isChecked = attachedGroupIds.includes(group.id);
                      return (
                        <button
                          key={group.id}
                          type="button"
                          onClick={() => handleToggleGroup(group.id)}
                          className={`w-full p-2.5 rounded-xl border text-left flex items-start justify-between gap-3 transition-all cursor-pointer ${
                            isChecked
                              ? 'border-[#18181B] bg-[#ECFDF5]/60'
                              : 'border-[#E4E4E7] bg-white hover:bg-[#FAFAFA]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                isChecked
                                  ? 'bg-[#18181B] border-[#18181B] text-white'
                                  : 'border-[#C8CFC9] bg-white'
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                            <div className="min-w-0">
                              <span className="block text-[12.5px] font-semibold text-[#18181B]">
                                {group.name}
                              </span>
                              <span className="block text-[11px] text-[#71717A] truncate">
                                {group.options.map((o) => o.shortLabel || o.label).join(' · ') ||
                                  'No options'}
                              </span>
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F4F4F5] text-[#52525B] shrink-0">
                            {group.selectionType === 'multiple' ? 'Multi' : 'Single'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {saveError && (
            <p className="text-[12px] text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {saveError}
            </p>
          )}
        </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDelete}
            className="h-10 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>

          <div className="flex items-center gap-2">
            {variants.length > 0 && activeTab === 'options' && (
              <button
                type="button"
                onClick={() => setVariants([])}
                title="Clear all variants"
                className="h-10 px-3 rounded-xl border border-[#D4D4D8] hover:bg-white text-[12px] font-medium text-[#52525B] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-[#D4D4D8] hover:bg-white text-[12.5px] font-medium text-[#52525B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
        </form>
      </div>
    </div>
  );
};
