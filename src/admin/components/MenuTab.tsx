import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_ICON_CHOICES,
  CategoryIcon,
} from '../../components/illustrations/MenuIllustrations';
import type { ModifierGroup } from '../../types/menu';
import { adminApi, type AdminCategory, type AdminMenuItem } from '../adminApi';
import { ModifiersPanel } from './ModifiersPanel';
import { ProductCard } from './ProductCard';
import { ProductEditorDrawer } from './ProductEditorDrawer';

interface MenuTabProps {
  currency: string;
  canEdit: boolean;
}

export const MenuTab: React.FC<MenuTabProps> = ({ currency, canEdit }) => {
  const [subView, setSubView] = useState<'products' | 'options'>('products');
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [items, setItems] = useState<AdminMenuItem[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [search, setSearch] = useState('');

  // Category icon picker & new category form
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatRail, setNewCatRail] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('shopping-bag');
  const [savingCat, setSavingCat] = useState(false);
  const [catSaved, setCatSaved] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  // Quick-add product card state
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProdTitle, setNewProdTitle] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdType, setNewProdType] = useState('Product');
  const [savingProd, setSavingProd] = useState(false);

  // Slide-over drawer for full product & option editing
  const [editingItem, setEditingItem] = useState<AdminMenuItem | null>(null);

  const loadMenu = useCallback(async () => {
    try {
      const data = await adminApi.getMenu();
      setCategories(data.categories);
      setItems(data.items);
      setModifierGroups(data.modifierGroups);
      setSelectedCatId((prev) => {
        if (prev && data.categories.some((c) => c.id === prev)) return prev;
        return data.categories[0]?.id ?? '';
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const flashCatSaved = () => {
    setCatSaved(true);
    window.setTimeout(() => setCatSaved(false), 1400);
  };

  const activeCategory = categories.find((c) => c.id === selectedCatId) ?? categories[0] ?? null;
  const activeCatIndex = activeCategory
    ? categories.findIndex((c) => c.id === activeCategory.id)
    : -1;

  const handleUpdateCategory = async (
    cat: AdminCategory,
    patch: Partial<{ label: string; railLabel: string; iconKey: string; bannerImageUrl: string | null }>
  ) => {
    if (!canEdit) return;
    setCategories((prev) => prev.map((c) => (c.id === cat.id ? { ...c, ...patch } : c)));
    await adminApi.updateCategory(cat.id, patch);
    flashCatSaved();
  };

  const handleUploadCategoryBanner = async (
    cat: AdminCategory,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !canEdit) return;
    setUploadingBanner(true);
    setBannerError(null);
    try {
      const res = await adminApi.uploadCategoryBanner(cat.id, file);
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, bannerImageUrl: res.bannerImageUrl } : c))
      );
      flashCatSaved();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to upload section banner');
    } finally {
      setUploadingBanner(false);
      e.target.value = '';
    }
  };

  const handleRemoveCategoryBanner = async (cat: AdminCategory) => {
    if (!canEdit) return;
    setUploadingBanner(true);
    setBannerError(null);
    try {
      await handleUpdateCategory(cat, { bannerImageUrl: null });
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to remove banner');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= categories.length) return;
    const copy = [...categories];
    const [a, b] = [copy[index], copy[swapIndex]];
    copy[index] = { ...b, sortOrder: index + 1 };
    copy[swapIndex] = { ...a, sortOrder: swapIndex + 1 };
    setCategories(copy);
    await Promise.all([
      adminApi.updateCategory(copy[index].id, { sortOrder: index + 1 }),
      adminApi.updateCategory(copy[swapIndex].id, { sortOrder: swapIndex + 1 }),
    ]);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatLabel.trim()) return;
    setSavingCat(true);
    try {
      const created = await adminApi.createCategory({
        label: newCatLabel.trim(),
        railLabel: newCatRail.trim() || newCatLabel.trim().slice(0, 10),
        iconKey: newCatIcon,
        sortOrder: categories.length + 1,
      });
      setNewCatLabel('');
      setNewCatRail('');
      setShowNewCat(false);
      await loadMenu();
      setSelectedCatId(created.id);
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: AdminCategory) => {
    const count = items.filter((i) => i.categoryId === cat.id).length;
    const msg =
      count > 0
        ? `Delete "${cat.label}" and all ${count} products inside it?`
        : `Delete empty category "${cat.label}"?`;
    if (!window.confirm(msg)) return;
    await adminApi.deleteCategory(cat.id);
    const remaining = categories.filter((c) => c.id !== cat.id);
    setCategories(remaining);
    setItems((prev) => prev.filter((i) => i.categoryId !== cat.id));
    setSelectedCatId(remaining[0]?.id ?? '');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCategory) return;
    const priceSen = Math.round(parseFloat(newProdPrice) * 100);
    if (!newProdTitle.trim() || !Number.isFinite(priceSen) || priceSen < 0) return;
    setSavingProd(true);
    try {
      await adminApi.createMenuItem({
        categoryId: activeCategory.id,
        title: newProdTitle.trim(),
        tag: '',
        description: '',
        priceSen,
        itemType: newProdType.trim() || 'Item',
      });
      setNewProdTitle('');
      setNewProdPrice('');
      setShowAddProduct(false);
      await loadMenu();
    } finally {
      setSavingProd(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-[13px] text-[#71717A]">Loading catalog...</div>;
  }

  const query = search.trim().toLowerCase();
  const displayedItems = query
    ? items.filter(
        (i) =>
          i.title.toLowerCase().includes(query) ||
          i.tag.toLowerCase().includes(query) ||
          i.description.toLowerCase().includes(query)
      )
    : activeCategory
    ? items.filter((i) => i.categoryId === activeCategory.id)
    : [];

  return (
    <div className="space-y-4">
      {/* Top Sub-Navigation + Search */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubView('products')}
            className={`h-9 px-3.5 rounded-xl text-[12.5px] font-semibold transition-colors cursor-pointer ${
              subView === 'products'
                ? 'bg-[#18181B] text-white'
                : 'bg-white border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            Catalog Products
          </button>
          <button
            type="button"
            onClick={() => setSubView('options')}
            className={`h-9 px-3.5 rounded-xl text-[12.5px] font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              subView === 'options'
                ? 'bg-[#18181B] text-white'
                : 'bg-white border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <span>Optional Add-ons</span>
            {modifierGroups.length > 0 && (
              <span
                className={`text-[11px] px-1.5 py-0.2 rounded-full tabular-nums ${
                  subView === 'options'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F4F4F5] text-[#52525B]'
                }`}
              >
                {modifierGroups.length}
              </span>
            )}
          </button>
        </div>

        {subView === 'products' && (
          <div className="relative w-full sm:w-[260px]">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search all products..."
              className="w-full h-9 pl-8 pr-7 rounded-xl bg-white border border-[#E4E4E7] text-[12.5px] text-[#18181B] placeholder:text-[#71717A] focus:outline-none focus:border-[#18181B]"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#18181B] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {subView === 'options' ? (
        <ModifiersPanel
          currency={currency}
          canEdit={canEdit}
          categories={categories}
          onChanged={loadMenu}
        />
      ) : (
        /* ============================================================
           VISUAL STOREFRONT-STYLE SPLIT CMS (LEFT RAIL + PRODUCT CARDS)
           ============================================================ */
        <div className="bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden flex min-h-[600px]">
          {/* LEFT: Editable Category Rail (mirrors customer storefront) */}
          <aside className="w-[82px] sm:w-[98px] bg-[#F4F4F5] border-r border-[#E4E4E7] shrink-0 flex flex-col">
            <div className="px-2 py-2.5 border-b border-[#E4E4E7] text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A]">
                Rail Nav
              </span>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col">
              <div className="my-auto p-1.5 space-y-1">
                {categories.map((cat) => {
                  const isSelected = !query && activeCategory?.id === cat.id;
                  const count = items.filter((i) => i.categoryId === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setSelectedCatId(cat.id);
                        setShowIconPicker(false);
                        setShowAddProduct(false);
                      }}
                      className={`w-full px-1 py-2 rounded-xl flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-white text-[#18181B] font-bold shadow-[0_1px_3px_rgba(24,28,25,0.08)] ring-1 ring-[#D4D4D8]'
                          : 'text-[#52525B] font-medium hover:bg-[#EAECE8] hover:text-[#18181B]'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-center w-6 h-6 [&>svg]:w-6 [&>svg]:h-6">
                        <CategoryIcon id={cat.iconKey || cat.slug} active={isSelected} />
                      </div>
                      <span className="text-[10px] leading-[1.15] truncate max-w-full px-0.5">
                        {cat.railLabel}
                      </span>
                      <span className="text-[9px] text-[#A1A1AA] tabular-nums mt-0.5">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {canEdit && (
              <div className="p-1.5 border-t border-[#E4E4E7]">
                <button
                  type="button"
                  onClick={() => setShowNewCat(true)}
                  className="w-full py-2 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#18181B] text-[10.5px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>New</span>
                </button>
              </div>
            )}
          </aside>

          {/* RIGHT: Category Editor Header + Visual Product Card Grid */}
          <div className="flex-1 min-w-0 flex flex-col bg-[#FAFAFA]">
            {/* New Category Inline Bar */}
            {showNewCat && canEdit && (
              <form
                onSubmit={handleCreateCategory}
                className="p-4 bg-[#ECFDF5]/55 border-b border-[#D4D4D8] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-[#18181B]">
                    Create New Rail Category
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewCat(false)}
                    className="text-[#52525B] hover:text-[#18181B] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    required
                    autoFocus
                    value={newCatLabel}
                    onChange={(e) => setNewCatLabel(e.target.value)}
                    placeholder="Section title (e.g. New Arrivals, Skincare)"
                    className="flex-1 min-w-[180px] h-9 px-3 rounded-xl border border-[#D4D4D8] bg-white text-[12.5px] focus:outline-none focus:border-[#18181B]"
                  />
                  <input
                    type="text"
                    maxLength={14}
                    value={newCatRail}
                    onChange={(e) => setNewCatRail(e.target.value)}
                    placeholder="Short rail label"
                    className="w-[140px] h-9 px-3 rounded-xl border border-[#D4D4D8] bg-white text-[12.5px] focus:outline-none focus:border-[#18181B]"
                  />
                  <button
                    type="submit"
                    disabled={savingCat}
                    className="h-9 px-4 rounded-xl bg-[#18181B] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {savingCat && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Create
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_ICON_CHOICES.map((ic) => (
                    <button
                      key={ic.key}
                      type="button"
                      title={ic.label}
                      onClick={() => setNewCatIcon(ic.key)}
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                        newCatIcon === ic.key
                          ? 'bg-white border-[#18181B] ring-2 ring-[#18181B]/20'
                          : 'bg-white/70 border-[#D4D4D8] hover:bg-white'
                      }`}
                    >
                      <div className="w-5 h-5 flex items-center justify-center [&>svg]:w-5 [&>svg]:h-5">
                        <CategoryIcon id={ic.key} active={newCatIcon === ic.key} />
                      </div>
                    </button>
                  ))}
                </div>
              </form>
            )}

            {/* Active Category Header (Inline Edit Icon, Title & Rail Label) */}
            {!query && activeCategory && (
              <div className="px-4 sm:px-5 py-3.5 bg-white border-b border-[#E4E4E7] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Clickable Icon Button -> Opens Icon Picker */}
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setShowIconPicker((v) => !v)}
                      title={canEdit ? 'Click to change rail icon' : activeCategory.label}
                      className="relative w-11 h-11 rounded-xl bg-[#F4F4F5] hover:bg-[#ECFDF5] border border-[#E4E4E7] flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-default transition-colors"
                    >
                      <div className="w-6 h-6 flex items-center justify-center [&>svg]:w-6 [&>svg]:h-6">
                        <CategoryIcon
                          id={activeCategory.iconKey || activeCategory.slug}
                          active
                        />
                      </div>
                      {canEdit && (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#18181B] text-white flex items-center justify-center shadow-xs">
                          <Pencil className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {canEdit ? (
                          <input
                            type="text"
                            key={`label-${activeCategory.id}-${activeCategory.label}`}
                            defaultValue={activeCategory.label}
                            onBlur={(e) => {
                              const v = e.target.value.trim();
                              if (v && v !== activeCategory.label) {
                                handleUpdateCategory(activeCategory, { label: v });
                              }
                            }}
                            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                            aria-label="Category section title"
                            className="font-display text-[17px] font-bold text-[#18181B] bg-transparent rounded px-1.5 py-0.5 -ml-1.5 border border-transparent hover:border-[#D4D4D8] focus:border-[#18181B] focus:bg-white focus:outline-none max-w-[260px]"
                          />
                        ) : (
                          <h2 className="font-display text-[17px] font-bold text-[#18181B]">
                            {activeCategory.label}
                          </h2>
                        )}
                        {catSaved && (
                          <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> Saved
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11.5px] text-[#71717A] mt-0.5">
                        <span>Rail label:</span>
                        {canEdit ? (
                          <input
                            type="text"
                            maxLength={14}
                            key={`rail-${activeCategory.id}-${activeCategory.railLabel}`}
                            defaultValue={activeCategory.railLabel}
                            onBlur={(e) => {
                              const v = e.target.value.trim();
                              if (v && v !== activeCategory.railLabel) {
                                handleUpdateCategory(activeCategory, { railLabel: v });
                              }
                            }}
                            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                            aria-label="Rail navigation short label"
                            className="w-[105px] px-1.5 py-0.5 rounded bg-[#F4F4F5]/80 border border-transparent hover:border-[#D4D4D8] focus:border-[#18181B] focus:bg-white text-[11.5px] font-semibold text-[#18181B] focus:outline-none"
                          />
                        ) : (
                          <span className="font-semibold text-[#18181B]">
                            {activeCategory.railLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={activeCatIndex <= 0}
                        aria-label="Move category up"
                        onClick={() => handleMoveCategory(activeCatIndex, -1)}
                        className="h-8 w-8 rounded-lg border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[#52525B] flex items-center justify-center cursor-pointer disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={activeCatIndex >= categories.length - 1}
                        aria-label="Move category down"
                        onClick={() => handleMoveCategory(activeCatIndex, 1)}
                        className="h-8 w-8 rounded-lg border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[#52525B] flex items-center justify-center cursor-pointer disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${activeCategory.label}`}
                        onClick={() => handleDeleteCategory(activeCategory)}
                        className="h-8 w-8 rounded-lg border border-[#E4E4E7] hover:bg-rose-50 hover:text-rose-600 text-[#71717A] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Inline Icon Picker Grid */}
                {showIconPicker && canEdit && (
                  <div className="pt-3 border-t border-[#F4F4F5]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#71717A]">
                        Choose Rail Icon
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowIconPicker(false)}
                        className="text-[11px] text-[#52525B] hover:text-[#18181B] cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                      {CATEGORY_ICON_CHOICES.map((ic) => {
                        const isPicked =
                          (activeCategory.iconKey || activeCategory.slug) === ic.key;
                        return (
                          <button
                            key={ic.key}
                            type="button"
                            title={ic.label}
                            onClick={() => {
                              handleUpdateCategory(activeCategory, { iconKey: ic.key });
                              setShowIconPicker(false);
                            }}
                            className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                              isPicked
                                ? 'bg-[#ECFDF5] border-[#18181B] text-[#18181B]'
                                : 'bg-[#FAFAFA] border-[#E4E4E7] hover:bg-white text-[#52525B]'
                            }`}
                          >
                            <div className="w-5 h-5 flex items-center justify-center [&>svg]:w-5 [&>svg]:h-5">
                              <CategoryIcon id={ic.key} active={isPicked} />
                            </div>
                            <span className="text-[9px] truncate max-w-full">{ic.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Section Top Banner Manager */}
                {(activeCategory.bannerImageUrl || canEdit) && (
                  <div className="pt-2.5 border-t border-[#F4F4F5] space-y-2">
                    <input
                      ref={bannerInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadCategoryBanner(activeCategory, e)}
                      className="hidden"
                    />

                    {activeCategory.bannerImageUrl ? (
                      <div className="relative w-full aspect-[16/5] max-h-[160px] rounded-xl overflow-hidden bg-[#F4F4F5] border border-[#E4E4E7] group">
                        <img
                          src={activeCategory.bannerImageUrl}
                          alt={`${activeCategory.label} banner`}
                          className="w-full h-full object-cover"
                        />
                        {canEdit && (
                          <div className="absolute top-2 right-2 flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={uploadingBanner}
                              onClick={() => bannerInputRef.current?.click()}
                              className="h-7 px-2.5 rounded-lg bg-white/95 hover:bg-white text-[#18181B] border border-black/10 text-[11px] font-semibold shadow-xs flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              {uploadingBanner ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <ImagePlus className="w-3 h-3" />
                              )}
                              <span>Change Banner</span>
                            </button>
                            <button
                              type="button"
                              disabled={uploadingBanner}
                              onClick={() => handleRemoveCategoryBanner(activeCategory)}
                              aria-label="Remove section banner"
                              className="h-7 w-7 rounded-lg bg-white/95 hover:bg-rose-50 text-[#52525B] hover:text-rose-600 border border-black/10 shadow-xs flex items-center justify-center cursor-pointer disabled:opacity-60"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ) : canEdit ? (
                      <button
                        type="button"
                        disabled={uploadingBanner}
                        onClick={() => bannerInputRef.current?.click()}
                        className="w-full py-2 px-3 rounded-xl border border-dashed border-[#D4D4D8] hover:border-[#18181B] hover:bg-[#FAFAFA] text-[#52525B] hover:text-[#18181B] flex items-center justify-center gap-2 text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {uploadingBanner ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ImagePlus className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {uploadingBanner
                            ? 'Uploading section banner...'
                            : 'Add section banner image (shown above this section)'}
                        </span>
                      </button>
                    ) : null}

                    {bannerError && (
                      <p className="text-[11.5px] text-rose-600">{bannerError}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Search Heading when filtering */}
            {query && (
              <div className="px-5 py-3 bg-white border-b border-[#E4E4E7] text-[12.5px] text-[#52525B]">
                Showing <strong>{displayedItems.length}</strong> results for “{search}”
              </div>
            )}

            {/* Product Card Grid */}
            <div className="p-4 sm:p-5 flex-1">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {displayedItems.map((item) => (
                  <ProductCard
                    key={item.id}
                    item={item}
                    currency={currency}
                    canEdit={canEdit}
                    onUpdated={(updated) => {
                      setItems((prev) =>
                        prev.map((i) => (i.id === updated.id ? updated : i))
                      );
                      setEditingItem((prev) => (prev?.id === updated.id ? updated : prev));
                    }}
                    onOpenEditor={(it) => setEditingItem(it)}
                  />
                ))}

                {/* Dashed "+ Add Product" Card */}
                {!query && activeCategory && canEdit && (
                  showAddProduct ? (
                    <form
                      onSubmit={handleCreateProduct}
                      className="rounded-2xl border-2 border-[#18181B] bg-white p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11.5px] font-bold text-[#18181B]">
                            New Product
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowAddProduct(false)}
                            className="text-[#71717A] hover:text-[#18181B] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={newProdTitle}
                          onChange={(e) => setNewProdTitle(e.target.value)}
                          placeholder="Product name"
                          className="w-full h-9 px-2.5 rounded-lg border border-[#D4D4D8] text-[12.5px] focus:outline-none focus:border-[#18181B]"
                        />
                        <input
                          type="number"
                          step="0.10"
                          min="0"
                          required
                          value={newProdPrice}
                          onChange={(e) => setNewProdPrice(e.target.value)}
                          placeholder={`Price (${currency})`}
                          className="w-full h-9 px-2.5 rounded-lg border border-[#D4D4D8] text-[12.5px] tabular-nums focus:outline-none focus:border-[#18181B]"
                        />
                        <input
                          type="text"
                          value={newProdType}
                          onChange={(e) => setNewProdType(e.target.value)}
                          placeholder="Type (Apparel, Beauty, Gift...)"
                          className="w-full h-9 px-2.5 rounded-lg border border-[#D4D4D8] text-[12px] focus:outline-none focus:border-[#18181B]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingProd}
                        className="w-full h-9 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {savingProd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Add Product
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowAddProduct(true)}
                      className="min-h-[220px] rounded-2xl border-2 border-dashed border-[#D4D4D8] hover:border-[#18181B] bg-white/60 hover:bg-[#ECFDF5]/35 flex flex-col items-center justify-center gap-2 text-[#52525B] hover:text-[#18181B] transition-colors cursor-pointer p-4"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#ECFDF5] text-[#18181B] flex items-center justify-center">
                        <Plus className="w-5 h-5" />
                      </div>
                      <span className="font-display text-[13px] font-bold">Add Product</span>
                      <span className="text-[11px] text-center opacity-75">
                        to {activeCategory.label}
                      </span>
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Product Editor Drawer */}
      {editingItem && canEdit && (
        <ProductEditorDrawer
          item={editingItem}
          categories={categories}
          modifierGroups={modifierGroups}
          currency={currency}
          onUpdated={(updated) => {
            setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
            setEditingItem(updated);
          }}
          onDeleted={(id) => {
            setItems((prev) => prev.filter((i) => i.id !== id));
            setEditingItem(null);
          }}
          onModifiersChanged={loadMenu}
          onClose={() => setEditingItem(null)}
        />
      )}
    </div>
  );
};
