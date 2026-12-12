import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Plus, SlidersHorizontal, Sparkles, Star, Trash2, X } from 'lucide-react';
import type { ModifierGroup, ModifierOption } from '../../types/menu';
import { adminApi, type AdminCategory } from '../adminApi';

interface ModifiersPanelProps {
  currency: string;
  canEdit: boolean;
  categories: AdminCategory[];
  onChanged?: () => void;
}

interface PresetTemplate {
  id: string;
  name: string;
  selectionType: 'single' | 'multiple';
  options: Array<{ label: string; priceDeltaSen: number; isDefault?: boolean }>;
}

const ADDON_PRESETS: PresetTemplate[] = [
  {
    id: 'gift-wrap',
    name: 'Gift Wrap & Box',
    selectionType: 'multiple',
    options: [
      { label: 'Gift Wrap + Ribbon', priceDeltaSen: 500 },
      { label: 'Premium Gift Box', priceDeltaSen: 1000 },
    ],
  },
  {
    id: 'card',
    name: 'Greeting Card',
    selectionType: 'multiple',
    options: [
      { label: 'Printed Wish Card', priceDeltaSen: 300 },
      { label: 'Handwritten Note', priceDeltaSen: 200 },
    ],
  },
  {
    id: 'packaging',
    name: 'Extra Protection',
    selectionType: 'multiple',
    options: [
      { label: 'Extra Bubble Wrap', priceDeltaSen: 200 },
      { label: 'Fragile Box', priceDeltaSen: 400 },
    ],
  },
];

interface InlineOptionRowProps {
  option: ModifierOption;
  currency: string;
  canEdit: boolean;
  showDefault: boolean;
  onUpdated: (next: ModifierOption) => void;
  onSetDefault: (optionId: string) => void;
  onDeleted: (optionId: string) => void;
}

const InlineOptionRow: React.FC<InlineOptionRowProps> = ({
  option,
  currency,
  canEdit,
  showDefault,
  onUpdated,
  onSetDefault,
  onDeleted,
}) => {
  const [label, setLabel] = useState(option.label);
  const [priceStr, setPriceStr] = useState((option.priceDeltaSen / 100).toFixed(2));
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setLabel(option.label);
    setPriceStr((option.priceDeltaSen / 100).toFixed(2));
  }, [option.label, option.priceDeltaSen]);

  const flashSaved = () => {
    setSaveState('saved');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSaveState('idle'), 1500);
  };

  const commit = async (
    patch: Parameters<typeof adminApi.updateModifierOption>[1],
    optimistic: Partial<ModifierOption>
  ) => {
    if (!canEdit) return;
    setSaveState('saving');
    onUpdated({ ...option, ...optimistic });
    try {
      await adminApi.updateModifierOption(option.id, patch);
      flashSaved();
    } catch {
      setSaveState('idle');
    }
  };

  const handleLabelBlur = () => {
    const trimmed = label.trim();
    if (!trimmed) {
      setLabel(option.label);
      return;
    }
    if (trimmed !== option.label) {
      const shortLabel = trimmed.slice(0, 24);
      commit({ label: trimmed, shortLabel }, { label: trimmed, shortLabel });
    }
  };

  const handlePriceBlur = () => {
    const parsed = parseFloat(priceStr);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setPriceStr((option.priceDeltaSen / 100).toFixed(2));
      return;
    }
    const nextSen = Math.round(parsed * 100);
    setPriceStr((nextSen / 100).toFixed(2));
    if (nextSen !== option.priceDeltaSen) {
      commit({ priceDeltaSen: nextSen }, { priceDeltaSen: nextSen });
    }
  };

  const handleDelete = async () => {
    if (!canEdit || !window.confirm(`Remove choice "${option.label}"?`)) return;
    await adminApi.deleteModifierOption(option.id);
    onDeleted(option.id);
  };

  return (
    <div className="px-4 py-2.5 flex items-center gap-2.5">
      {/* Choice Name */}
      <div className="flex-1 min-w-[120px]">
        {canEdit ? (
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={handleLabelBlur}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            aria-label="Choice name"
            className="w-full h-8 px-2 -ml-2 rounded-lg border border-transparent hover:border-[#D4D4D8] focus:border-[#18181B] focus:bg-white text-[13px] font-semibold text-[#18181B] focus:outline-none"
          />
        ) : (
          <span className="text-[13px] font-semibold text-[#18181B]">{option.label}</span>
        )}
      </div>

      {/* Extra Price (+RM) */}
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-[11px] font-semibold text-[#71717A]">+{currency}</span>
        {canEdit ? (
          <input
            type="number"
            step="0.10"
            min="0"
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            onBlur={handlePriceBlur}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            aria-label={`Extra price for ${option.label}`}
            className={`w-[70px] h-8 px-2 rounded-lg border border-transparent hover:border-[#D4D4D8] focus:border-[#18181B] focus:bg-white text-[12.5px] font-bold tabular-nums text-right focus:outline-none ${
              option.priceDeltaSen > 0
                ? 'bg-[#ECFDF5]/70 text-[#18181B]'
                : 'bg-[#F4F4F5]/70 text-[#71717A]'
            }`}
          />
        ) : (
          <span className="text-[12.5px] font-bold text-[#18181B] tabular-nums">
            {option.priceDeltaSen === 0 ? 'Free' : (option.priceDeltaSen / 100).toFixed(2)}
          </span>
        )}
      </div>

      {/* Default Toggle (Pick-1 groups only) + Save State + Delete */}
      <div className="flex items-center gap-1.5 shrink-0">
        {showDefault && (
          <button
            type="button"
            disabled={!canEdit || option.isDefault}
            onClick={() => onSetDefault(option.id)}
            title={option.isDefault ? 'Pre-selected by default' : 'Set as default choice'}
            className={`h-7 px-2 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition-colors cursor-pointer disabled:cursor-default ${
              option.isDefault
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-white text-[#71717A] border-[#E4E4E7] hover:text-[#18181B]'
            }`}
          >
            <Star className={`w-3 h-3 ${option.isDefault ? 'fill-amber-400 text-amber-500' : ''}`} />
            <span className="hidden sm:inline">Default</span>
          </button>
        )}

        <div className="w-4 flex items-center justify-center">
          {saveState === 'saving' && <Loader2 className="w-3.5 h-3.5 text-[#71717A] animate-spin" />}
          {saveState === 'saved' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
        </div>

        {canEdit && (
          <button
            type="button"
            aria-label={`Delete ${option.label}`}
            onClick={handleDelete}
            className="h-7 w-7 rounded-lg hover:bg-rose-50 text-[#71717A] hover:text-rose-600 flex items-center justify-center cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

export const ModifiersPanel: React.FC<ModifiersPanelProps> = ({
  currency,
  canEdit,
  categories,
  onChanged,
}) => {
  const [groups, setGroups] = useState<ModifierGroup[]>([]);
  const [loading, setLoading] = useState(true);

  // New group inline form
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newSelectionType, setNewSelectionType] = useState<'single' | 'multiple'>('single');
  const [savingGroup, setSavingGroup] = useState(false);
  const [addingPresetId, setAddingPresetId] = useState<string | null>(null);
  const [assignToast, setAssignToast] = useState<string | null>(null);

  // New option inline form (per group)
  const [addingInGroupId, setAddingInGroupId] = useState<string | null>(null);
  const [newOptLabel, setNewOptLabel] = useState('');
  const [newOptPrice, setNewOptPrice] = useState('0.00');
  const [savingOpt, setSavingOpt] = useState(false);

  const loadModifiers = useCallback(async () => {
    try {
      const data = await adminApi.getModifiers();
      setGroups(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadModifiers();
  }, [loadModifiers]);

  const showToast = (msg: string) => {
    setAssignToast(msg);
    window.setTimeout(() => setAssignToast(null), 2600);
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setSavingGroup(true);
    try {
      const created = await adminApi.createModifierGroup({
        name: newGroupName.trim(),
        selectionType: newSelectionType,
        sortOrder: groups.length + 1,
      });
      setNewGroupName('');
      setNewSelectionType('single');
      setShowNewGroup(false);
      setAddingInGroupId(created.id);
      await loadModifiers();
      onChanged?.();
    } finally {
      setSavingGroup(false);
    }
  };

  const handleAddPreset = async (preset: PresetTemplate) => {
    setAddingPresetId(preset.id);
    try {
      const created = await adminApi.createModifierGroup({
        name: preset.name,
        selectionType: preset.selectionType,
        sortOrder: groups.length + 1,
      });
      for (const opt of preset.options) {
        await adminApi.createModifierOption(created.id, {
          label: opt.label,
          shortLabel: opt.label.slice(0, 24),
          priceDeltaSen: opt.priceDeltaSen,
          isDefault: opt.isDefault,
        });
      }
      await loadModifiers();
      onChanged?.();
      showToast(`Added "${preset.name}" template with ${preset.options.length} choices`);
    } finally {
      setAddingPresetId(null);
    }
  };

  const handleRenameGroup = async (group: ModifierGroup, nextName: string) => {
    const trimmed = nextName.trim();
    if (!trimmed || trimmed === group.name) return;
    setGroups((prev) =>
      prev.map((g) => (g.id === group.id ? { ...g, name: trimmed } : g))
    );
    await adminApi.updateModifierGroup(group.id, { name: trimmed });
    onChanged?.();
  };

  const handleChangeSelectionType = async (
    group: ModifierGroup,
    selectionType: 'single' | 'multiple'
  ) => {
    const minSelect = selectionType === 'multiple' ? 0 : 1;
    const maxSelect = selectionType === 'multiple' ? 5 : 1;
    setGroups((prev) =>
      prev.map((g) =>
        g.id === group.id ? { ...g, selectionType, minSelect, maxSelect } : g
      )
    );
    await adminApi.updateModifierGroup(group.id, { selectionType, minSelect, maxSelect });
    onChanged?.();
  };

  const handleAssignToCategory = async (group: ModifierGroup, categoryId: string) => {
    if (!categoryId) return;
    const cat = categories.find((c) => c.id === categoryId);
    const res = await adminApi.assignModifierGroupToCategory(group.id, categoryId);
    showToast(
      `Applied "${group.name}" to ${res.assignedCount} items in ${cat?.label ?? 'category'}`
    );
    onChanged?.();
  };

  const handleDeleteGroup = async (group: ModifierGroup) => {
    if (!window.confirm(`Delete "${group.name}" and all its choices?`)) return;
    await adminApi.deleteModifierGroup(group.id);
    setGroups((prev) => prev.filter((g) => g.id !== group.id));
    onChanged?.();
  };

  const handleCreateOption = async (e: React.FormEvent, groupId: string) => {
    e.preventDefault();
    const priceDeltaSen = Math.round((parseFloat(newOptPrice) || 0) * 100);
    if (!newOptLabel.trim() || priceDeltaSen < 0) return;
    setSavingOpt(true);
    try {
      const label = newOptLabel.trim();
      await adminApi.createModifierOption(groupId, {
        label,
        shortLabel: label.slice(0, 24),
        priceDeltaSen,
      });
      setNewOptLabel('');
      setNewOptPrice('0.00');
      await loadModifiers();
      onChanged?.();
    } finally {
      setSavingOpt(false);
    }
  };

  const handleSetDefault = async (groupId: string, optionId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id !== groupId
          ? g
          : {
              ...g,
              options: g.options.map((o) => ({ ...o, isDefault: o.id === optionId })),
            }
      )
    );
    await adminApi.updateModifierOption(optionId, { isDefault: true });
    onChanged?.();
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-[13px] text-[#71717A]">
        Loading reusable add-ons...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header + 1-Click Starter Presets */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#18181B] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#18181B]" />
              Reusable Optional Add-ons
            </h2>
            <p className="text-[11.5px] text-[#71717A] mt-0.5">
              Shared extras like Gift Wrap or Greeting Cards — for Sizes, Colors, or Volumes, edit Variants directly inside each product.
            </p>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setShowNewGroup((v) => !v)}
              className="h-9 px-3.5 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Option Set
            </button>
          )}
        </div>

        {/* 1-Click Starter Presets */}
        {canEdit && (
          <div className="pt-2.5 border-t border-[#F4F4F5] flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#71717A] flex items-center gap-1 mr-1">
              <Sparkles className="w-3 h-3 text-[#18181B]" />
              Quick start:
            </span>
            {ADDON_PRESETS.map((preset) => {
              const busy = addingPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={busy || addingPresetId !== null}
                  onClick={() => handleAddPreset(preset)}
                  className="h-7 px-2.5 rounded-lg border border-[#D4D4D8] bg-[#FAFAFA] hover:border-[#18181B] hover:bg-[#ECFDF5]/60 hover:text-[#18181B] text-[11.5px] font-medium text-[#3D4540] flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Plus className="w-3 h-3" />
                  )}
                  <span>{preset.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {showNewGroup && canEdit && (
          <form
            onSubmit={handleCreateGroup}
            className="pt-3 border-t border-[#F4F4F5] flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              required
              autoFocus
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="Name (e.g. Gift Wrap, Engraving, Packaging)"
              className="flex-1 min-w-[200px] h-9 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px] focus:outline-none focus:border-[#18181B]"
            />
            <select
              value={newSelectionType}
              onChange={(e) =>
                setNewSelectionType(e.target.value as 'single' | 'multiple')
              }
              className="h-9 px-3 rounded-xl border border-[#D4D4D8] text-[12px] bg-white"
            >
              <option value="single">Pick 1 (Required)</option>
              <option value="multiple">Optional Extras (Pick any)</option>
            </select>
            <button
              type="submit"
              disabled={savingGroup}
              className="h-9 px-3.5 rounded-xl bg-[#18181B] text-white text-[12px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              {savingGroup && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create
            </button>
            <button
              type="button"
              onClick={() => setShowNewGroup(false)}
              className="h-9 px-3 rounded-xl border border-[#E4E4E7] text-[12px] text-[#52525B] cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}
      </div>

      {assignToast && (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#18181B] text-[12px] font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{assignToast}</span>
        </div>
      )}

      {groups.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-[#D4D4D8] py-12 px-4 text-center">
          <p className="font-display text-[14px] font-bold text-[#18181B]">
            No reusable options yet
          </p>
          <p className="text-[12px] text-[#71717A] mt-1">
            Tap any <strong>Quick start</strong> preset above or click <strong>New Option Set</strong> to begin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {groups.map((group) => {
            const isSingle = group.selectionType === 'single';
            return (
              <div
                key={group.id}
                className="bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden flex flex-col"
              >
                {/* Group Header */}
                <div className="px-4 py-2.5 bg-[#FAFAFA] border-b border-[#E4E4E7] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {canEdit ? (
                      <input
                        type="text"
                        defaultValue={group.name}
                        key={`${group.id}-${group.name}`}
                        onBlur={(e) => handleRenameGroup(group, e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                        aria-label={`Rename ${group.name}`}
                        className="font-display text-[14.5px] font-bold text-[#18181B] bg-transparent rounded-md px-1.5 py-0.5 -ml-1.5 border border-transparent hover:border-[#D4D4D8] focus:border-[#18181B] focus:bg-white focus:outline-none max-w-[170px]"
                      />
                    ) : (
                      <h3 className="font-display text-[14.5px] font-bold text-[#18181B]">
                        {group.name}
                      </h3>
                    )}

                    {canEdit ? (
                      <select
                        value={group.selectionType}
                        onChange={(e) =>
                          handleChangeSelectionType(
                            group,
                            e.target.value as 'single' | 'multiple'
                          )
                        }
                        className="h-7 px-2 rounded-lg border border-[#D4D4D8] bg-white text-[11px] font-semibold text-[#52525B]"
                      >
                        <option value="single">Pick 1 (Required)</option>
                        <option value="multiple">Optional Extras</option>
                      </select>
                    ) : (
                      <span className="text-[11px] px-2 py-0.5 rounded bg-[#EAECE8] text-[#52525B] font-semibold">
                        {isSingle ? 'Pick 1 (Required)' : 'Optional Extras'}
                      </span>
                    )}
                  </div>

                  {canEdit && (
                    <div className="flex flex-wrap items-center gap-1">
                      {categories.length > 0 && (
                        <select
                          defaultValue=""
                          aria-label={`Apply ${group.name} to a category`}
                          onChange={(e) => {
                            const catId = e.target.value;
                            e.target.value = '';
                            handleAssignToCategory(group, catId);
                          }}
                          className="h-7 px-2 rounded-lg border border-[#D4D4D8] bg-white text-[11px] font-medium text-[#52525B] cursor-pointer"
                        >
                          <option value="" disabled>
                            Apply to category...
                          </option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAddingInGroupId(addingInGroupId === group.id ? null : group.id);
                          setNewOptLabel('');
                          setNewOptPrice('0.00');
                        }}
                        className="h-7 px-2.5 rounded-lg bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#18181B] text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Choice
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${group.name}`}
                        onClick={() => handleDeleteGroup(group)}
                        className="h-7 w-7 rounded-lg hover:bg-rose-50 text-[#71717A] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Inline Quick-Add Choice Row */}
                {addingInGroupId === group.id && canEdit && (
                  <form
                    onSubmit={(e) => handleCreateOption(e, group.id)}
                    className="px-4 py-2.5 bg-[#ECFDF5]/45 border-b border-[#D4D4D8] flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      required
                      autoFocus
                      value={newOptLabel}
                      onChange={(e) => setNewOptLabel(e.target.value)}
                      placeholder="Choice name (e.g. Gift Box, Ribbon)"
                      className="flex-1 min-w-[140px] h-8 px-2.5 rounded-lg border border-[#D4D4D8] bg-white text-[12px] focus:outline-none focus:border-[#18181B]"
                    />
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-semibold text-[#52525B]">+{currency}</span>
                      <input
                        type="number"
                        step="0.10"
                        min="0"
                        value={newOptPrice}
                        onChange={(e) => setNewOptPrice(e.target.value)}
                        className="w-[70px] h-8 px-2 rounded-lg border border-[#D4D4D8] bg-white text-[12px] tabular-nums text-right"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingOpt}
                      className="h-8 px-3 rounded-lg bg-[#18181B] text-white text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      {savingOpt && <Loader2 className="w-3 h-3 animate-spin" />}
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingInGroupId(null)}
                      className="h-8 w-8 rounded-lg border border-[#D4D4D8] bg-white text-[#52525B] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                )}

                {/* Column Labels */}
                {group.options.length > 0 && (
                  <div className="px-4 py-1.5 bg-[#FAFAFA] border-b border-[#F4F4F5] flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#A1A1AA]">
                    <span className="flex-1">Choice</span>
                    <span className="w-[96px] text-right">Extra Price</span>
                    <span className={isSingle ? 'w-[116px] text-right' : 'w-[50px]'}>
                      {isSingle ? 'Default' : ''}
                    </span>
                  </div>
                )}

                {/* Choice Rows */}
                {group.options.length === 0 ? (
                  <div className="px-4 py-6 text-center text-[12px] text-[#71717A]">
                    No choices yet. Click <strong>+ Add Choice</strong> above.
                  </div>
                ) : (
                  <div className="divide-y divide-[#F4F4F5]">
                    {group.options.map((opt) => (
                      <InlineOptionRow
                        key={opt.id}
                        option={opt}
                        currency={currency}
                        canEdit={canEdit}
                        showDefault={isSingle}
                        onUpdated={(updated) => {
                          setGroups((prev) =>
                            prev.map((g) =>
                              g.id !== group.id
                                ? g
                                : {
                                    ...g,
                                    options: g.options.map((o) =>
                                      o.id === updated.id ? updated : o
                                    ),
                                  }
                            )
                          );
                          onChanged?.();
                        }}
                        onSetDefault={(optId) => handleSetDefault(group.id, optId)}
                        onDeleted={(optId) => {
                          setGroups((prev) =>
                            prev.map((g) =>
                              g.id !== group.id
                                ? g
                                : {
                                    ...g,
                                    options: g.options.filter((o) => o.id !== optId),
                                  }
                            )
                          );
                          onChanged?.();
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
