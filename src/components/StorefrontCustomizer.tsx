import React, { useState } from 'react';
import {
  Check,
  Eye,
  LayoutGrid,
  LayoutTemplate,
  Monitor,
  Palette,
  PanelRight,
  PanelTop,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { LIGHT_THEMES } from '../data/themes';
import {
  DEFAULT_STOREFRONT_CONFIG,
  FONT_TOKENS,
  PALETTE_PRIMARY_HEX,
  STOREFRONT_PRESETS,
  SURFACE_OPTIONS,
  getEffectivePrimaryHex,
  type CardImageRatio,
  type CardLayout,
  type CardQuickAddStyle,
  type CardSurface,
  type FontPairing,
  type HeaderStyle,
  type HeroHeight,
  type HeroLayout,
  type PaletteId,
  type PopupImagePosition,
  type PopupStyle,
  type RadiusStyle,
  type StorefrontConfig,
} from '../types/storefrontConfig';

type CustomizerTab = 'presets' | 'theme' | 'header' | 'hero' | 'cards' | 'popup';

interface StorefrontCustomizerProps {
  config: StorefrontConfig;
  previewViewport: 'desktop' | 'mobile';
  saving?: boolean;
  saved?: boolean;
  hasUnsavedChanges?: boolean;
  onChange: (next: StorefrontConfig) => void;
  onPreviewViewportChange: (vp: 'desktop' | 'mobile') => void;
  onPreviewProductPopup: () => void;
  onSave: () => void;
  onReset: () => void;
  onClose: () => void;
}

const SwitchRow: React.FC<{
  label: string;
  hint?: string;
  checked: boolean;
  onToggle: () => void;
}> = ({ label, hint, checked, onToggle }) => (
  <div className="flex items-center justify-between gap-3 py-2">
    <div className="min-w-0">
      <p className="text-[12.5px] font-medium text-[#18181B] leading-tight">{label}</p>
      {hint && <p className="text-[11px] text-[#71717A] mt-0.5 leading-snug">{hint}</p>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-[#18181B]' : 'bg-[#D4D4D8]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-[21px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  </div>
);

function SegmentedRow<T extends string>({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: T;
  options: Array<{ id: T; label: string }>;
  onSelect: (id: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="block text-[12px] font-semibold text-[#18181B]">{label}</span>
      <div
        className={`grid gap-1 p-1 rounded-lg bg-[#F4F4F5] ${
          options.length === 2
            ? 'grid-cols-2'
            : options.length === 3
            ? 'grid-cols-3'
            : 'grid-cols-2'
        }`}
      >
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelect(opt.id)}
              className={`h-8 px-2 rounded-md text-[11.5px] font-semibold transition-all whitespace-nowrap truncate cursor-pointer ${
                active
                  ? 'bg-white text-[#18181B] shadow-2xs'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const StorefrontCustomizer: React.FC<StorefrontCustomizerProps> = ({
  config,
  previewViewport,
  saving = false,
  saved = false,
  hasUnsavedChanges = false,
  onChange,
  onPreviewViewportChange,
  onPreviewProductPopup,
  onSave,
  onReset,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CustomizerTab>('presets');

  const updateTheme = (patch: Partial<StorefrontConfig['theme']>) =>
    onChange({ ...config, theme: { ...config.theme, ...patch } });

  const updateHeader = (patch: Partial<StorefrontConfig['header']>) =>
    onChange({ ...config, header: { ...config.header, ...patch } });

  const updateHero = (patch: Partial<StorefrontConfig['hero']>) =>
    onChange({ ...config, hero: { ...config.hero, ...patch } });

  const updateCards = (patch: Partial<StorefrontConfig['productCard']>) =>
    onChange({ ...config, productCard: { ...config.productCard, ...patch } });

  const updatePopup = (patch: Partial<StorefrontConfig['popup']>) =>
    onChange({ ...config, popup: { ...config.popup, ...patch } });

  const tabs: Array<{ id: CustomizerTab; label: string; icon: React.ReactNode }> = [
    { id: 'presets', label: 'Presets', icon: <Sparkles className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'theme', label: 'Theme', icon: <Palette className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'header', label: 'Header', icon: <PanelTop className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'hero', label: 'Hero', icon: <LayoutTemplate className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'cards', label: 'Cards', icon: <LayoutGrid className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'popup', label: 'Popup', icon: <PanelRight className="w-3.5 h-3.5 shrink-0" /> },
  ];

  const effectivePrimaryHex = getEffectivePrimaryHex(config);

  return (
    <aside
      aria-label="Storefront visual customizer"
      className="fixed inset-y-0 left-0 z-40 w-[340px] max-w-[92vw] lg:static lg:z-auto lg:w-[350px] lg:shrink-0 bg-white text-[#18181B] border-r border-[#E4E4E7] flex flex-col shadow-2xl lg:shadow-none animate-drawer-right"
    >
      {/* Top Studio Header */}
      <div className="h-14 px-4 border-b border-[#E4E4E7] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="font-display text-[14.5px] font-bold tracking-tight text-[#18181B] truncate">
            Customize Storefront
          </h2>
          <p className="text-[11px] text-[#71717A] leading-none mt-0.5">
            Live preview · changes apply instantly
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Desktop / Mobile Viewport Toggle (Desktop screens only) */}
          <div className="hidden lg:flex items-center p-0.5 rounded-lg bg-[#F4F4F5] mr-1">
            <button
              type="button"
              aria-label="Desktop preview"
              title="Desktop preview"
              onClick={() => onPreviewViewportChange('desktop')}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                previewViewport === 'desktop'
                  ? 'bg-white text-[#18181B] shadow-2xs'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Mobile preview"
              title="Mobile preview"
              onClick={() => onPreviewViewportChange('mobile')}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                previewViewport === 'mobile'
                  ? 'bg-white text-[#18181B] shadow-2xs'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            aria-label="Close customizer"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-[#F4F4F5] text-[#71717A] hover:text-[#18181B] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Section Tabs (Clean 3x2 grid for 6 sections) */}
      <div className="px-3 py-2 border-b border-[#E4E4E7] bg-[#FAFAFA] shrink-0">
        <div className="grid grid-cols-3 gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-8.5 px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#52525B] hover:bg-[#EFEFF1] hover:text-[#18181B]'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Control Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* 1. STARTER PRESETS */}
        {activeTab === 'presets' && (
          <div className="space-y-3">
            <div>
              <h3 className="text-[12.5px] font-bold text-[#18181B]">
                Starter Templates ({STOREFRONT_PRESETS.length})
              </h3>
              <p className="text-[11.5px] text-[#71717A] mt-0.5">
                Pick a complete storefront look, then fine-tune any section.
              </p>
            </div>

            <div className="space-y-2">
              {STOREFRONT_PRESETS.map((preset) => {
                const isMatch =
                  JSON.stringify(config) === JSON.stringify(preset.config);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChange(preset.config)}
                    className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isMatch
                        ? 'border-[#18181B] bg-[#FAFAFA] ring-1 ring-[#18181B]'
                        : 'border-[#E4E4E7] bg-white hover:border-[#A1A1AA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[#18181B]">
                        {preset.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {preset.swatches.map((hex, i) => (
                          <span
                            key={`${preset.id}-${i}`}
                            className="w-3.5 h-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-[#71717A] mt-1 leading-snug">
                      {preset.tagline}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. COLORS & TYPOGRAPHY */}
        {activeTab === 'theme' && (
          <div className="space-y-5">
            {/* Accent Color Swatches */}
            <div className="space-y-2">
              <span className="block text-[12px] font-semibold text-[#18181B]">
                Accent Color Palette
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {LIGHT_THEMES.map((t) => {
                  const active = config.theme.paletteId === t.id;
                  const hex =
                    PALETTE_PRIMARY_HEX[t.id as Exclude<PaletteId, 'custom'>] ?? t.themeColor;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        updateTheme({
                          paletteId: t.id as PaletteId,
                          customPrimaryHex: hex,
                        })
                      }
                      className={`h-9 px-2 rounded-lg border text-[11px] flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'border-[#18181B] bg-[#FAFAFA] font-semibold text-[#18181B] ring-1 ring-[#18181B]'
                          : 'border-[#E4E4E7] text-[#52525B] hover:border-[#A1A1AA]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="truncate">{t.name.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Brand Hex Picker */}
              <div className="pt-2 flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
                <div className="min-w-0">
                  <span className="block text-[11.5px] font-semibold text-[#18181B]">
                    Custom Brand Color
                  </span>
                  <span className="block text-[10.5px] text-[#71717A]">
                    Auto-adjusts text contrast
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="color"
                    aria-label="Pick custom primary brand color"
                    value={effectivePrimaryHex}
                    onChange={(e) =>
                      updateTheme({
                        paletteId: 'custom',
                        customPrimaryHex: e.target.value,
                      })
                    }
                    className="w-8 h-8 rounded-lg border border-[#D4D4D8] cursor-pointer bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    aria-label="Custom brand hex code"
                    value={effectivePrimaryHex.toUpperCase()}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^#?[0-9a-fA-F]{0,6}$/.test(val)) {
                        updateTheme({
                          paletteId: 'custom',
                          customPrimaryHex: val.startsWith('#') ? val : `#${val}`,
                        });
                      }
                    }}
                    className="w-[74px] h-8 px-2 rounded-lg border border-[#D4D4D8] bg-white font-mono text-[11.5px] text-[#18181B] uppercase"
                  />
                </div>
              </div>
            </div>

            {/* Canvas Surface */}
            <div className="space-y-2">
              <span className="block text-[12px] font-semibold text-[#18181B]">
                Background Surface
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {SURFACE_OPTIONS.map((surface) => {
                  const active = config.theme.surfaceMode === surface.id;
                  return (
                    <button
                      key={surface.id}
                      type="button"
                      onClick={() => updateTheme({ surfaceMode: surface.id })}
                      className={`h-9 px-2.5 rounded-lg border text-[11.5px] flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        active
                          ? 'border-[#18181B] bg-[#FAFAFA] font-semibold text-[#18181B] ring-1 ring-[#18181B]'
                          : 'border-[#E4E4E7] text-[#52525B] hover:border-[#A1A1AA]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-4 h-4 rounded border border-black/15 shrink-0"
                          style={{ backgroundColor: surface.swatch }}
                        />
                        <span className="truncate">{surface.name}</span>
                      </span>
                      {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <SegmentedRow<RadiusStyle>
              label="Corner Roundness"
              value={config.theme.radius}
              options={[
                { id: 'sharp', label: 'Sharp' },
                { id: 'rounded', label: 'Rounded' },
                { id: 'soft', label: 'Soft Pill' },
              ]}
              onSelect={(radius) => updateTheme({ radius })}
            />

            <div className="space-y-2">
              <span className="block text-[12px] font-semibold text-[#18181B]">
                Typography Style (6 Pairings)
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'editorial', label: 'Editorial', fontName: 'Playfair Display' },
                    { id: 'modern', label: 'Modern', fontName: 'Bricolage' },
                    { id: 'minimal', label: 'Minimal', fontName: 'Outfit' },
                    { id: 'luxury', label: 'Luxury Serif', fontName: 'Cormorant' },
                    { id: 'street', label: 'Bold Display', fontName: 'Syne' },
                    { id: 'classic', label: 'Warm Artisan', fontName: 'Fraunces' },
                  ] as Array<{ id: FontPairing; label: string; fontName: string }>
                ).map((opt) => {
                  const active = config.theme.fontPairing === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateTheme({ fontPairing: opt.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#18181B] bg-[#FAFAFA] ring-1 ring-[#18181B]'
                          : 'border-[#E4E4E7] bg-white hover:border-[#A1A1AA]'
                      }`}
                    >
                      <span
                        className="block text-[16px] font-bold text-[#18181B] leading-tight truncate"
                        style={{ fontFamily: FONT_TOKENS[opt.id].display }}
                      >
                        {opt.label}
                      </span>
                      <span className="block text-[10.5px] text-[#71717A] mt-0.5 truncate">
                        {opt.fontName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 3. HEADER DESIGN */}
        {activeTab === 'header' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <span className="block text-[12px] font-semibold text-[#18181B]">
                Header Design (5 Styles)
              </span>
              <div className="space-y-2">
                {(
                  [
                    {
                      id: 'classic',
                      label: 'Classic Bar',
                      desc: 'Brand left · links center · WhatsApp & Track right',
                    },
                    {
                      id: 'centered',
                      label: 'Centered Editorial',
                      desc: 'Boutique centered wordmark · minimal actions',
                    },
                    {
                      id: 'floating',
                      label: 'Floating Glass',
                      desc: 'Inset elevated header card with monogram badge',
                    },
                    {
                      id: 'branded',
                      label: 'Branded Accent',
                      desc: 'Full brand-color header with auto-contrast text',
                    },
                    {
                      id: 'announcement',
                      label: 'Announcement + Bar',
                      desc: 'Promo & postage strip stacked above clean nav bar',
                    },
                  ] as Array<{ id: HeaderStyle; label: string; desc: string }>
                ).map((opt) => {
                  const active = config.header.style === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateHeader({ style: opt.id })}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                        active
                          ? 'border-[#18181B] bg-[#FAFAFA] ring-1 ring-[#18181B]'
                          : 'border-[#E4E4E7] bg-white hover:border-[#A1A1AA]'
                      }`}
                    >
                      {/* Mini Wireframe Preview */}
                      <div className="rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] p-1.5 overflow-hidden">
                        {opt.id === 'announcement' && (
                          <div className="h-2 w-full rounded-[3px] bg-[#18181B] mb-1 flex items-center justify-center">
                            <span className="w-16 h-0.5 rounded-full bg-white/75" />
                          </div>
                        )}
                        <div
                          className={`h-6 px-2 rounded-[5px] flex items-center justify-between gap-2 ${
                            opt.id === 'branded'
                              ? 'bg-[#18181B] text-white'
                              : opt.id === 'floating'
                              ? 'bg-white border border-[#D4D4D8] shadow-xs mx-1'
                              : 'bg-white border border-[#E4E4E7]'
                          }`}
                        >
                          {opt.id === 'centered' ? (
                            <>
                              <span className="flex items-center gap-1">
                                <span className="w-4 h-1 rounded-full bg-[#D4D4D8]" />
                                <span className="w-4 h-1 rounded-full bg-[#D4D4D8]" />
                              </span>
                              <span className="w-12 h-1.5 rounded-full bg-[#18181B]" />
                              <span className="flex items-center gap-1">
                                <span className="w-2.5 h-2.5 rounded-[3px] bg-[#16A34A]/70" />
                                <span className="w-7 h-2.5 rounded-[3px] bg-[#E4E4E7]" />
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="flex items-center gap-1">
                                {opt.id === 'floating' && (
                                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#18181B]" />
                                )}
                                <span
                                  className={`w-10 h-1.5 rounded-full ${
                                    opt.id === 'branded' ? 'bg-white' : 'bg-[#18181B]'
                                  }`}
                                />
                              </span>
                              <span className="flex items-center gap-1.5">
                                <span
                                  className={`w-5 h-1 rounded-full ${
                                    opt.id === 'branded' ? 'bg-white/45' : 'bg-[#D4D4D8]'
                                  }`}
                                />
                                <span
                                  className={`w-5 h-1 rounded-full ${
                                    opt.id === 'branded' ? 'bg-white/45' : 'bg-[#D4D4D8]'
                                  }`}
                                />
                              </span>
                              <span className="flex items-center gap-1">
                                <span
                                  className={`w-3 h-3 rounded-[3px] ${
                                    opt.id === 'branded' ? 'bg-white/25' : 'bg-[#16A34A]/75'
                                  }`}
                                />
                                <span
                                  className={`w-8 h-3 rounded-[3px] ${
                                    opt.id === 'branded' ? 'bg-white/25' : 'bg-[#E4E4E7]'
                                  }`}
                                />
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[12px] font-semibold text-[#18181B]">
                            {opt.label}
                          </span>
                          <span className="block text-[10.5px] text-[#71717A] mt-0.5 leading-snug">
                            {opt.desc}
                          </span>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 text-[#18181B] shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {config.header.style === 'announcement' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="header-announcement-input"
                  className="block text-[12px] font-semibold text-[#18181B]"
                >
                  Announcement Strip Text
                </label>
                <input
                  id="header-announcement-input"
                  type="text"
                  maxLength={90}
                  value={config.header.announcementText}
                  onChange={(e) => updateHeader({ announcementText: e.target.value })}
                  placeholder="Leave blank to auto-show notice or postage offer"
                  className="w-full h-9 px-3 rounded-lg border border-[#D4D4D8] text-[12.5px] text-[#18181B] focus:outline-none focus:border-[#18181B]"
                />
              </div>
            )}

            <div className="pt-2 border-t border-[#F4F4F5] divide-y divide-[#F4F4F5]">
              <SwitchRow
                label="Show WhatsApp Button"
                hint="Placed beside Track Order in header"
                checked={config.header.showWhatsApp}
                onToggle={() =>
                  updateHeader({ showWhatsApp: !config.header.showWhatsApp })
                }
              />
              <SwitchRow
                label="Desktop Category Links"
                hint="Auto-hides once sticky rail docks"
                checked={config.header.showNavLinks}
                onToggle={() =>
                  updateHeader({ showNavLinks: !config.header.showNavLinks })
                }
              />
            </div>
          </div>
        )}

        {/* 4. HERO SECTION */}
        {activeTab === 'hero' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <span className="block text-[12px] font-semibold text-[#18181B]">
                Hero Layout (8 Styles)
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'split', label: 'Split Showcase', desc: 'Story left, media right' },
                    { id: 'editorial', label: 'Full Banner', desc: 'Overlay text on cover' },
                    { id: 'profile', label: 'Social Profile', desc: 'Cover + store avatar' },
                    { id: 'minimal', label: 'Minimal Header', desc: 'Text only, fast catalog' },
                    { id: 'centered', label: 'Centered Boutique', desc: 'Centered copy over cover' },
                    { id: 'collage', label: 'Lookbook Bento', desc: 'Bento 3-tile split of cover' },
                    { id: 'spotlight', label: 'Featured Drop', desc: 'Hero copy + clickable item' },
                    { id: 'magazine', label: 'Magazine Poster', desc: 'Cover + floating story card' },
                  ] as Array<{ id: HeroLayout; label: string; desc: string }>
                ).map((opt) => {
                  const active = config.hero.layout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateHero({ layout: opt.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#18181B] bg-[#FAFAFA] ring-1 ring-[#18181B]'
                          : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                      }`}
                    >
                      <span className="block text-[12px] font-semibold text-[#18181B]">
                        {opt.label}
                      </span>
                      <span className="block text-[10.5px] text-[#71717A] mt-0.5 leading-snug">
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <SegmentedRow<HeroHeight>
              label="Hero Height"
              value={config.hero.height}
              options={[
                { id: 'compact', label: 'Compact' },
                { id: 'medium', label: 'Medium' },
                { id: 'tall', label: 'Tall' },
              ]}
              onSelect={(height) => updateHero({ height })}
            />

            {config.hero.layout !== 'profile' && config.hero.layout !== 'minimal' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="hero-cta-input"
                  className="block text-[12px] font-semibold text-[#18181B]"
                >
                  Primary Button Text
                </label>
                <input
                  id="hero-cta-input"
                  type="text"
                  maxLength={36}
                  value={config.hero.ctaLabel}
                  onChange={(e) => updateHero({ ctaLabel: e.target.value })}
                  placeholder="Explore Collection"
                  className="w-full h-9 px-3 rounded-lg border border-[#D4D4D8] text-[12.5px] text-[#18181B] focus:outline-none focus:border-[#18181B]"
                />
              </div>
            )}

            <div className="pt-2 border-t border-[#F4F4F5] divide-y divide-[#F4F4F5]">
              {config.hero.layout !== 'minimal' && (
                <SwitchRow
                  label="Show Cover Image"
                  checked={config.hero.showCover}
                  onToggle={() => updateHero({ showCover: !config.hero.showCover })}
                />
              )}
              <SwitchRow
                label="Show Store Bio"
                checked={config.hero.showBio}
                onToggle={() => updateHero({ showBio: !config.hero.showBio })}
              />
              <SwitchRow
                label="Show Social Links"
                checked={config.hero.showSocialLinks}
                onToggle={() => updateHero({ showSocialLinks: !config.hero.showSocialLinks })}
              />
              <SwitchRow
                label="Show Location"
                checked={config.hero.showLocation}
                onToggle={() => updateHero({ showLocation: !config.hero.showLocation })}
              />
              <SwitchRow
                label="Show Notice Strip"
                checked={config.hero.showLiveNotice}
                onToggle={() => updateHero({ showLiveNotice: !config.hero.showLiveNotice })}
              />
            </div>
          </div>
        )}

        {/* 5. PRODUCT CARDS */}
        {activeTab === 'cards' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <span className="block text-[12px] font-semibold text-[#18181B]">
                Card Design (6 Styles)
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'grid', label: 'Classic Grid', desc: 'Clean image & details below' },
                    { id: 'lookbook', label: 'Lookbook', desc: 'Spacious editorial rhythm' },
                    { id: 'list', label: 'Horizontal List', desc: 'Wide rows with description' },
                    { id: 'editorial', label: 'Editorial Split', desc: 'Hairline · title & price split' },
                    { id: 'compact', label: 'Compact Menu', desc: 'Dense fast-order tiles' },
                    { id: 'polaroid', label: 'Framed Gallery', desc: 'Matted border + caption' },
                  ] as Array<{ id: CardLayout; label: string; desc: string }>
                ).map((opt) => {
                  const active = config.productCard.layout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateCards({ layout: opt.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#18181B] bg-[#FAFAFA] ring-1 ring-[#18181B]'
                          : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                      }`}
                    >
                      <span className="block text-[12px] font-semibold text-[#18181B]">
                        {opt.label}
                      </span>
                      <span className="block text-[10.5px] text-[#71717A] mt-0.5 leading-snug">
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {config.productCard.layout !== 'list' && config.productCard.layout !== 'compact' && (
              <>
                <SegmentedRow<'3' | '4'>
                  label="Desktop Columns"
                  value={String(config.productCard.columnsDesktop) as '3' | '4'}
                  options={[
                    { id: '3', label: '3 Columns' },
                    { id: '4', label: '4 Columns' },
                  ]}
                  onSelect={(cols) =>
                    updateCards({ columnsDesktop: cols === '4' ? 4 : 3 })
                  }
                />

                <SegmentedRow<'1' | '2'>
                  label="Mobile Columns"
                  value={String(config.productCard.columnsMobile) as '1' | '2'}
                  options={[
                    { id: '1', label: '1 Column' },
                    { id: '2', label: '2 Columns' },
                  ]}
                  onSelect={(cols) =>
                    updateCards({ columnsMobile: cols === '1' ? 1 : 2 })
                  }
                />

                <SegmentedRow<CardImageRatio>
                  label="Image Ratio"
                  value={config.productCard.imageRatio}
                  options={[
                    { id: 'square', label: '1:1 Square' },
                    { id: 'portrait', label: '4:5 Portrait' },
                    { id: 'landscape', label: '4:3 Wide' },
                  ]}
                  onSelect={(imageRatio) => updateCards({ imageRatio })}
                />
              </>
            )}

            {config.productCard.layout !== 'polaroid' && (
              <SegmentedRow<CardSurface>
                label="Card Frame"
                value={config.productCard.surface}
                options={[
                  { id: 'minimal', label: 'Minimal' },
                  { id: 'bordered', label: 'Bordered' },
                  { id: 'elevated', label: 'Elevated' },
                ]}
                onSelect={(surface) => updateCards({ surface })}
              />
            )}

            {(config.productCard.layout === 'grid' ||
              config.productCard.layout === 'lookbook') && (
              <SegmentedRow<'left' | 'center'>
                label="Text Alignment"
                value={config.productCard.textAlign}
                options={[
                  { id: 'left', label: 'Left Aligned' },
                  { id: 'center', label: 'Centered' },
                ]}
                onSelect={(textAlign) => updateCards({ textAlign })}
              />
            )}

            <SegmentedRow<CardQuickAddStyle>
              label="Quick Add Control"
              value={config.productCard.quickAddStyle}
              options={[
                { id: 'icon', label: '+ Icon' },
                { id: 'button', label: 'Full Button' },
                { id: 'none', label: 'Tap Only' },
              ]}
              onSelect={(quickAddStyle) => updateCards({ quickAddStyle })}
            />

            <div className="pt-2 border-t border-[#F4F4F5] divide-y divide-[#F4F4F5]">
              <SwitchRow
                label="Hover 2nd-Image Swap"
                hint="Preview extra gallery photo on hover"
                checked={config.productCard.hoverImageSwap}
                onToggle={() =>
                  updateCards({ hoverImageSwap: !config.productCard.hoverImageSwap })
                }
              />
              <SwitchRow
                label="Inline Qty Stepper (− 1 +)"
                hint="Adjust quantity directly on the card"
                checked={config.productCard.inlineQtyStepper}
                onToggle={() =>
                  updateCards({ inlineQtyStepper: !config.productCard.inlineQtyStepper })
                }
              />
              <SwitchRow
                label="Show Category Label"
                checked={config.productCard.showCategoryTag}
                onToggle={() =>
                  updateCards({ showCategoryTag: !config.productCard.showCategoryTag })
                }
              />
              <SwitchRow
                label="Show Short Description"
                checked={config.productCard.showDescription}
                onToggle={() =>
                  updateCards({ showDescription: !config.productCard.showDescription })
                }
              />
            </div>
          </div>
        )}

        {/* 5. PRODUCT POPUP */}
        {activeTab === 'popup' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <span className="block text-[12px] font-semibold text-[#18181B]">
                Product Popup Style
              </span>
              <div className="space-y-1.5">
                {(
                  [
                    {
                      id: 'drawer',
                      label: 'Side Drawer',
                      desc: 'Slides in from the right on desktop, sheet on mobile',
                    },
                    {
                      id: 'modal',
                      label: 'Centered Modal',
                      desc: 'Spacious dialog with gallery and product details',
                    },
                    {
                      id: 'compact',
                      label: 'Compact Quick-View',
                      desc: 'Lightweight single-column card for fast ordering',
                    },
                  ] as Array<{ id: PopupStyle; label: string; desc: string }>
                ).map((opt) => {
                  const active = config.popup.style === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updatePopup(
                          opt.id === 'modal' && config.popup.style !== 'modal'
                            ? { style: opt.id, imagePosition: 'left' }
                            : { style: opt.id }
                        )
                      }
                      className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#18181B] bg-[#FAFAFA] ring-1 ring-[#18181B]'
                          : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                      }`}
                    >
                      <span className="block text-[12px] font-semibold text-[#18181B]">
                        {opt.label}
                      </span>
                      <span className="block text-[11px] text-[#71717A] mt-0.5 leading-snug">
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {config.popup.style === 'modal' && (
              <SegmentedRow<PopupImagePosition>
                label="Desktop Gallery Position"
                value={config.popup.imagePosition}
                options={[
                  { id: 'left', label: 'Left Split' },
                  { id: 'top', label: 'Top Banner' },
                ]}
                onSelect={(imagePosition) => updatePopup({ imagePosition })}
              />
            )}

            <div className="pt-2 border-t border-[#F4F4F5] divide-y divide-[#F4F4F5]">
              <SwitchRow
                label="Show Share Link Button"
                checked={config.popup.showShare}
                onToggle={() => updatePopup({ showShare: !config.popup.showShare })}
              />
              <SwitchRow
                label="Show Product Story"
                checked={config.popup.showStory}
                onToggle={() => updatePopup({ showStory: !config.popup.showStory })}
              />
              <SwitchRow
                label="Show Special Request Note"
                checked={config.popup.showNotes}
                onToggle={() => updatePopup({ showNotes: !config.popup.showNotes })}
              />
            </div>

            <button
              type="button"
              onClick={onPreviewProductPopup}
              className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] hover:bg-[#F4F4F5] text-[#18181B] text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Product Popup</span>
            </button>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-3.5 border-t border-[#E4E4E7] bg-[#FAFAFA] flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onChange(DEFAULT_STOREFRONT_CONFIG);
            onReset();
          }}
          title="Reset to default style"
          className="h-10 px-3 rounded-xl border border-[#D4D4D8] bg-white hover:bg-[#F4F4F5] text-[#52525B] hover:text-[#18181B] text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="flex-1 h-10 px-4 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
        >
          {saved ? <Check className="w-4 h-4 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
          <span>
            {saving
              ? 'Saving...'
              : saved
              ? 'Saved'
              : hasUnsavedChanges
              ? 'Save Style'
              : 'Save Style'}
          </span>
        </button>
      </div>
    </aside>
  );
};
