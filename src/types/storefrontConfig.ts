import type React from 'react';

export type PaletteId =
  | 'obsidian'
  | 'matcha'
  | 'cobalt'
  | 'terracotta'
  | 'sakura'
  | 'honey'
  | 'taro'
  | 'ocean'
  | 'minimal-white'
  | 'custom';

export type SurfaceMode = 'white' | 'cream' | 'stone' | 'sage' | 'blush' | 'charcoal';
export type RadiusStyle = 'sharp' | 'rounded' | 'soft';
export type FontPairing = 'modern' | 'editorial' | 'minimal' | 'luxury' | 'street' | 'classic';

export type HeaderStyle = 'classic' | 'centered' | 'floating' | 'branded' | 'announcement';

export type HeroLayout =
  | 'editorial'
  | 'split'
  | 'profile'
  | 'minimal'
  | 'centered'
  | 'collage'
  | 'spotlight'
  | 'magazine';
export type HeroHeight = 'compact' | 'medium' | 'tall';

export type CardLayout =
  | 'grid'
  | 'lookbook'
  | 'list'
  | 'editorial'
  | 'compact'
  | 'polaroid';
export type CardImageRatio = 'square' | 'portrait' | 'landscape';
export type CardSurface = 'minimal' | 'bordered' | 'elevated';
export type CardQuickAddStyle = 'icon' | 'button' | 'none';

export type PopupStyle = 'modal' | 'drawer' | 'compact';
export type PopupImagePosition = 'left' | 'top';

export interface StorefrontConfig {
  version: 1;
  theme: {
    paletteId: PaletteId;
    customPrimaryHex: string;
    surfaceMode: SurfaceMode;
    radius: RadiusStyle;
    fontPairing: FontPairing;
  };
  header: {
    style: HeaderStyle;
    showNavLinks: boolean;
    showWhatsApp: boolean;
    announcementText: string;
  };
  hero: {
    layout: HeroLayout;
    height: HeroHeight;
    showCover: boolean;
    showBio: boolean;
    showSocialLinks: boolean;
    showLocation: boolean;
    showLiveNotice: boolean;
    ctaLabel: string;
  };
  productCard: {
    layout: CardLayout;
    columnsDesktop: 3 | 4;
    columnsMobile: 1 | 2;
    imageRatio: CardImageRatio;
    surface: CardSurface;
    textAlign: 'left' | 'center';
    showCategoryTag: boolean;
    showDescription: boolean;
    quickAddStyle: CardQuickAddStyle;
    hoverImageSwap: boolean;
    inlineQtyStepper: boolean;
  };
  popup: {
    style: PopupStyle;
    imagePosition: PopupImagePosition;
    showShare: boolean;
    showStory: boolean;
    showNotes: boolean;
  };
}

export const DEFAULT_STOREFRONT_CONFIG: StorefrontConfig = {
  version: 1,
  theme: {
    paletteId: 'obsidian',
    customPrimaryHex: '#18181B',
    surfaceMode: 'white',
    radius: 'rounded',
    fontPairing: 'editorial',
  },
  header: {
    style: 'classic',
    showNavLinks: true,
    showWhatsApp: true,
    announcementText: '',
  },
  hero: {
    layout: 'split',
    height: 'medium',
    showCover: true,
    showBio: true,
    showSocialLinks: true,
    showLocation: true,
    showLiveNotice: true,
    ctaLabel: 'Explore Collection',
  },
  productCard: {
    layout: 'grid',
    columnsDesktop: 3,
    columnsMobile: 2,
    imageRatio: 'portrait',
    surface: 'minimal',
    textAlign: 'left',
    showCategoryTag: true,
    showDescription: false,
    quickAddStyle: 'icon',
    hoverImageSwap: true,
    inlineQtyStepper: true,
  },
  popup: {
    style: 'drawer',
    imagePosition: 'left',
    showShare: true,
    showStory: true,
    showNotes: true,
  },
};

export interface StorefrontPreset {
  id: string;
  name: string;
  tagline: string;
  swatches: [string, string, string];
  config: StorefrontConfig;
}

export const STOREFRONT_PRESETS: StorefrontPreset[] = [
  {
    id: 'atelier-editorial',
    name: 'Atelier Editorial',
    tagline: 'Classic bar · Split showcase · Portrait grid · Side drawer',
    swatches: ['#FFFFFF', '#18181B', '#E4E4E7'],
    config: DEFAULT_STOREFRONT_CONFIG,
  },
  {
    id: 'minimal-gallery',
    name: 'Minimal Gallery',
    tagline: 'Centered masthead · Crisp sharp lines · 4-col editorial split',
    swatches: ['#FFFFFF', '#111111', '#EEEEEE'],
    config: {
      version: 1,
      theme: {
        paletteId: 'minimal-white',
        customPrimaryHex: '#111111',
        surfaceMode: 'white',
        radius: 'sharp',
        fontPairing: 'minimal',
      },
      header: {
        style: 'centered',
        showNavLinks: true,
        showWhatsApp: true,
        announcementText: '',
      },
      hero: {
        layout: 'minimal',
        height: 'compact',
        showCover: false,
        showBio: true,
        showSocialLinks: true,
        showLocation: true,
        showLiveNotice: true,
        ctaLabel: 'Browse All',
      },
      productCard: {
        layout: 'editorial',
        columnsDesktop: 4,
    columnsMobile: 2,
        imageRatio: 'square',
        surface: 'minimal',
        textAlign: 'left',
        showCategoryTag: false,
        showDescription: false,
        quickAddStyle: 'icon',
        hoverImageSwap: true,
        inlineQtyStepper: true,
      },
      popup: {
        style: 'modal',
        imagePosition: 'left',
        showShare: true,
        showStory: true,
        showNotes: true,
      },
    },
  },
  {
    id: 'social-bio-shop',
    name: 'Social Bio Shop',
    tagline: 'Floating glass bar · Profile hero · Matcha & stone cards',
    swatches: ['#F5F6F8', '#14533C', '#E7F2EC'],
    config: {
      version: 1,
      theme: {
        paletteId: 'matcha',
        customPrimaryHex: '#14533C',
        surfaceMode: 'stone',
        radius: 'soft',
        fontPairing: 'modern',
      },
      header: {
        style: 'floating',
        showNavLinks: true,
        showWhatsApp: true,
        announcementText: '',
      },
      hero: {
        layout: 'profile',
        height: 'medium',
        showCover: true,
        showBio: true,
        showSocialLinks: true,
        showLocation: true,
        showLiveNotice: true,
        ctaLabel: 'Shop Now',
      },
      productCard: {
        layout: 'grid',
        columnsDesktop: 3,
    columnsMobile: 2,
        imageRatio: 'square',
        surface: 'elevated',
        textAlign: 'left',
        showCategoryTag: true,
        showDescription: false,
        quickAddStyle: 'icon',
        hoverImageSwap: true,
        inlineQtyStepper: true,
      },
      popup: {
        style: 'compact',
        imagePosition: 'left',
        showShare: true,
        showStory: true,
        showNotes: true,
      },
    },
  },
  {
    id: 'lookbook-campaign',
    name: 'Lookbook Studio',
    tagline: 'Announcement bar · Full banner · Centered portrait lookbook',
    swatches: ['#FAF7F2', '#1E40AF', '#E6EFFB'],
    config: {
      version: 1,
      theme: {
        paletteId: 'cobalt',
        customPrimaryHex: '#1E40AF',
        surfaceMode: 'cream',
        radius: 'rounded',
        fontPairing: 'editorial',
      },
      header: {
        style: 'announcement',
        showNavLinks: true,
        showWhatsApp: true,
        announcementText: '',
      },
      hero: {
        layout: 'editorial',
        height: 'tall',
        showCover: true,
        showBio: true,
        showSocialLinks: true,
        showLocation: true,
        showLiveNotice: false,
        ctaLabel: 'Shop New Arrivals',
      },
      productCard: {
        layout: 'lookbook',
        columnsDesktop: 3,
    columnsMobile: 2,
        imageRatio: 'portrait',
        surface: 'minimal',
        textAlign: 'center',
        showCategoryTag: true,
        showDescription: false,
        quickAddStyle: 'icon',
        hoverImageSwap: true,
        inlineQtyStepper: true,
      },
      popup: {
        style: 'modal',
        imagePosition: 'left',
        showShare: true,
        showStory: true,
        showNotes: true,
      },
    },
  },
  {
    id: 'nocturne-dark',
    name: 'Nocturne Luxury',
    tagline: 'Dark centered masthead · Champagne gold · Editorial split',
    swatches: ['#111214', '#D6B88D', '#27292E'],
    config: {
      version: 1,
      theme: {
        paletteId: 'custom',
        customPrimaryHex: '#D6B88D',
        surfaceMode: 'charcoal',
        radius: 'sharp',
        fontPairing: 'luxury',
      },
      header: {
        style: 'centered',
        showNavLinks: true,
        showWhatsApp: true,
        announcementText: '',
      },
      hero: {
        layout: 'editorial',
        height: 'medium',
        showCover: true,
        showBio: true,
        showSocialLinks: true,
        showLocation: true,
        showLiveNotice: true,
        ctaLabel: 'Discover Pieces',
      },
      productCard: {
        layout: 'editorial',
        columnsDesktop: 3,
    columnsMobile: 2,
        imageRatio: 'portrait',
        surface: 'bordered',
        textAlign: 'left',
        showCategoryTag: true,
        showDescription: false,
        quickAddStyle: 'icon',
        hoverImageSwap: true,
        inlineQtyStepper: true,
      },
      popup: {
        style: 'drawer',
        imagePosition: 'left',
        showShare: true,
        showStory: true,
        showNotes: true,
      },
    },
  },
  {
    id: 'sunlit-maison',
    name: 'Sunlit Maison',
    tagline: 'Centered boutique · Terracotta & cream · Framed gallery cards',
    swatches: ['#FAF7F2', '#9A3412', '#F2ECE3'],
    config: {
      version: 1,
      theme: {
        paletteId: 'terracotta',
        customPrimaryHex: '#9A3412',
        surfaceMode: 'cream',
        radius: 'rounded',
        fontPairing: 'classic',
      },
      header: {
        style: 'centered',
        showNavLinks: true,
        showWhatsApp: true,
        announcementText: '',
      },
      hero: {
        layout: 'centered',
        height: 'medium',
        showCover: true,
        showBio: true,
        showSocialLinks: true,
        showLocation: true,
        showLiveNotice: true,
        ctaLabel: 'Explore the Edit',
      },
      productCard: {
        layout: 'polaroid',
        columnsDesktop: 3,
    columnsMobile: 2,
        imageRatio: 'portrait',
        surface: 'elevated',
        textAlign: 'center',
        showCategoryTag: true,
        showDescription: false,
        quickAddStyle: 'icon',
        hoverImageSwap: true,
        inlineQtyStepper: true,
      },
      popup: {
        style: 'drawer',
        imagePosition: 'left',
        showShare: true,
        showStory: true,
        showNotes: true,
      },
    },
  },
  {
    id: 'bloom-atelier',
    name: 'Bloom Atelier',
    tagline: 'Floating glass bar · Bento 3-tile hero · Blush lookbook',
    swatches: ['#FBF5F7', '#9D174D', '#F4E9ED'],
    config: {
      version: 1,
      theme: {
        paletteId: 'sakura',
        customPrimaryHex: '#9D174D',
        surfaceMode: 'blush',
        radius: 'soft',
        fontPairing: 'editorial',
      },
      header: {
        style: 'floating',
        showNavLinks: true,
        showWhatsApp: true,
        announcementText: '',
      },
      hero: {
        layout: 'collage',
        height: 'medium',
        showCover: true,
        showBio: true,
        showSocialLinks: true,
        showLocation: true,
        showLiveNotice: false,
        ctaLabel: 'Shop the Collection',
      },
      productCard: {
        layout: 'lookbook',
        columnsDesktop: 3,
    columnsMobile: 2,
        imageRatio: 'portrait',
        surface: 'elevated',
        textAlign: 'center',
        showCategoryTag: true,
        showDescription: false,
        quickAddStyle: 'icon',
        hoverImageSwap: true,
        inlineQtyStepper: true,
      },
      popup: {
        style: 'modal',
        imagePosition: 'left',
        showShare: true,
        showStory: true,
        showNotes: true,
      },
    },
  },
  {
    id: 'drop-house',
    name: 'Drop House',
    tagline: 'Announcement bar · Featured drop hero · Sharp 4-col grid',
    swatches: ['#F5F6F8', '#18181B', '#E1E5EC'],
    config: {
      version: 1,
      theme: {
        paletteId: 'obsidian',
        customPrimaryHex: '#18181B',
        surfaceMode: 'stone',
        radius: 'sharp',
        fontPairing: 'street',
      },
      header: {
        style: 'announcement',
        showNavLinks: true,
        showWhatsApp: true,
        announcementText: 'New season drop live now · Same-day dispatch available',
      },
      hero: {
        layout: 'spotlight',
        height: 'medium',
        showCover: true,
        showBio: true,
        showSocialLinks: true,
        showLocation: true,
        showLiveNotice: false,
        ctaLabel: 'Shop the Drop',
      },
      productCard: {
        layout: 'grid',
        columnsDesktop: 4,
    columnsMobile: 2,
        imageRatio: 'square',
        surface: 'bordered',
        textAlign: 'left',
        showCategoryTag: true,
        showDescription: false,
        quickAddStyle: 'button',
        hoverImageSwap: true,
        inlineQtyStepper: true,
      },
      popup: {
        style: 'drawer',
        imagePosition: 'left',
        showShare: true,
        showStory: true,
        showNotes: true,
      },
    },
  },
  {
    id: 'botanical-press',
    name: 'Botanical Press',
    tagline: 'Branded ocean bar · Magazine poster hero · Detailed list rows',
    swatches: ['#F4F7F4', '#0F5C63', '#DDE6DD'],
    config: {
      version: 1,
      theme: {
        paletteId: 'ocean',
        customPrimaryHex: '#0F5C63',
        surfaceMode: 'sage',
        radius: 'rounded',
        fontPairing: 'editorial',
      },
      header: {
        style: 'branded',
        showNavLinks: true,
        showWhatsApp: true,
        announcementText: '',
      },
      hero: {
        layout: 'magazine',
        height: 'medium',
        showCover: true,
        showBio: true,
        showSocialLinks: true,
        showLocation: true,
        showLiveNotice: true,
        ctaLabel: 'Browse Catalog',
      },
      productCard: {
        layout: 'list',
        columnsDesktop: 3,
    columnsMobile: 2,
        imageRatio: 'square',
        surface: 'bordered',
        textAlign: 'left',
        showCategoryTag: true,
        showDescription: true,
        quickAddStyle: 'button',
        hoverImageSwap: true,
        inlineQtyStepper: true,
      },
      popup: {
        style: 'modal',
        imagePosition: 'left',
        showShare: true,
        showStory: true,
        showNotes: true,
      },
    },
  },
  {
    id: 'express-pantry',
    name: 'Express Pantry',
    tagline: 'Compact spotlight · Fast-order menu tiles · Quick-view sheet',
    swatches: ['#FFFFFF', '#92400E', '#FEF3C7'],
    config: {
      version: 1,
      theme: {
        paletteId: 'honey',
        customPrimaryHex: '#92400E',
        surfaceMode: 'white',
        radius: 'rounded',
        fontPairing: 'modern',
      },
      header: {
        style: 'classic',
        showNavLinks: true,
        showWhatsApp: true,
        announcementText: '',
      },
      hero: {
        layout: 'spotlight',
        height: 'compact',
        showCover: true,
        showBio: true,
        showSocialLinks: true,
        showLocation: true,
        showLiveNotice: true,
        ctaLabel: 'Order Now',
      },
      productCard: {
        layout: 'compact',
        columnsDesktop: 3,
    columnsMobile: 2,
        imageRatio: 'square',
        surface: 'elevated',
        textAlign: 'left',
        showCategoryTag: false,
        showDescription: true,
        quickAddStyle: 'icon',
        hoverImageSwap: true,
        inlineQtyStepper: true,
      },
      popup: {
        style: 'compact',
        imagePosition: 'left',
        showShare: true,
        showStory: false,
        showNotes: true,
      },
    },
  },
];

export const PALETTE_PRIMARY_HEX: Record<Exclude<PaletteId, 'custom'>, string> = {
  obsidian: '#18181B',
  matcha: '#14533C',
  cobalt: '#1E40AF',
  terracotta: '#9A3412',
  sakura: '#9D174D',
  honey: '#92400E',
  taro: '#5B21B6',
  ocean: '#0F5C63',
  'minimal-white': '#111111',
};

export const SURFACE_OPTIONS: Array<{
  id: SurfaceMode;
  name: string;
  swatch: string;
  isDark?: boolean;
}> = [
  { id: 'white', name: 'Pure White', swatch: '#FFFFFF' },
  { id: 'cream', name: 'Warm Paper', swatch: '#FAF7F2' },
  { id: 'stone', name: 'Soft Stone', swatch: '#F5F6F8' },
  { id: 'sage', name: 'Soft Sage', swatch: '#F4F7F4' },
  { id: 'blush', name: 'Soft Blush', swatch: '#FBF5F7' },
  { id: 'charcoal', name: 'Charcoal Dark', swatch: '#111214', isDark: true },
];

export function mergeStorefrontConfig(
  partial?: Partial<StorefrontConfig> | null,
  fallback?: { themeId?: string; bgTheme?: string; heroStyle?: string }
): StorefrontConfig {
  const base = DEFAULT_STOREFRONT_CONFIG;
  const fallbackPalette =
    fallback?.themeId && fallback.themeId in PALETTE_PRIMARY_HEX
      ? (fallback.themeId as PaletteId)
      : base.theme.paletteId;
  const fallbackSurface =
    fallback?.bgTheme &&
    ['white', 'cream', 'stone', 'sage', 'blush', 'charcoal'].includes(fallback.bgTheme)
      ? (fallback.bgTheme as SurfaceMode)
      : base.theme.surfaceMode;

  if (!partial) {
    return {
      ...base,
      theme: {
        ...base.theme,
        paletteId: fallbackPalette,
        surfaceMode: fallbackSurface,
      },
    };
  }

  const validCardLayouts: CardLayout[] = [
    'grid',
    'lookbook',
    'list',
    'editorial',
    'compact',
    'polaroid',
  ];
  const mergedCardLayout =
    partial.productCard?.layout && validCardLayouts.includes(partial.productCard.layout)
      ? partial.productCard.layout
      : base.productCard.layout;

  return {
    version: 1,
    theme: {
      ...base.theme,
      paletteId: fallbackPalette,
      surfaceMode: fallbackSurface,
      ...(partial.theme ?? {}),
    },
    header: {
      ...base.header,
      ...(partial.header ?? {}),
    },
    hero: {
      ...base.hero,
      ...(partial.hero ?? {}),
    },
    productCard: {
      ...base.productCard,
      ...(partial.productCard ?? {}),
      layout: mergedCardLayout,
    },
    popup: {
      ...base.popup,
      ...(partial.popup ?? {}),
    },
  };
}

function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned[0]}${cleaned[0]}${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`;
  }
  return '#18181B';
}

function hexToRgb(hex: string): [number, number, number] {
  const full = normalizeHex(hex).slice(1);
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, ratioB));
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/**
 * Returns WCAG-safe foreground color (#FFFFFF or #111111) for any background hex.
 */
export function getContrastInk(hex: string): '#FFFFFF' | '#111111' {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.42 ? '#111111' : '#FFFFFF';
}

export function getEffectivePrimaryHex(config: StorefrontConfig): string {
  if (config.theme.paletteId === 'custom') {
    return normalizeHex(config.theme.customPrimaryHex);
  }
  return PALETTE_PRIMARY_HEX[config.theme.paletteId] ?? '#18181B';
}

const SURFACE_TOKENS: Record<
  SurfaceMode,
  {
    page: string;
    rail: string;
    railHover: string;
    card: string;
    cardHover: string;
    border: string;
    borderStrong: string;
    divider: string;
    ink: string;
    muted: string;
    subtle: string;
    isDark: boolean;
  }
> = {
  white: {
    page: '#FFFFFF',
    rail: '#F7F7F8',
    railHover: '#EFEFF1',
    card: '#FFFFFF',
    cardHover: '#FAFAFA',
    border: '#E6E6E9',
    borderStrong: '#D4D4D8',
    divider: '#E4E4E7',
    ink: '#141416',
    muted: '#52525B',
    subtle: '#71717A',
    isDark: false,
  },
  cream: {
    page: '#FAF7F2',
    rail: '#F2ECE3',
    railHover: '#E9E1D5',
    card: '#FFFFFF',
    cardHover: '#FFFEFC',
    border: '#E7DFD3',
    borderStrong: '#D6CBB9',
    divider: '#E1D7C8',
    ink: '#1C1917',
    muted: '#57534E',
    subtle: '#78716C',
    isDark: false,
  },
  stone: {
    page: '#F5F6F8',
    rail: '#EBEEF2',
    railHover: '#E1E5EC',
    card: '#FFFFFF',
    cardHover: '#FCFDFF',
    border: '#E1E5EC',
    borderStrong: '#CBD3DF',
    divider: '#D8DEE8',
    ink: '#15181E',
    muted: '#4B5563',
    subtle: '#6B7280',
    isDark: false,
  },
  sage: {
    page: '#F4F7F4',
    rail: '#E9EFE9',
    railHover: '#DDE7DD',
    card: '#FFFFFF',
    cardHover: '#FCFEFC',
    border: '#DDE6DD',
    borderStrong: '#C8D7C8',
    divider: '#D3E0D3',
    ink: '#161E18',
    muted: '#4D5C51',
    subtle: '#6D7D71',
    isDark: false,
  },
  blush: {
    page: '#FBF5F7',
    rail: '#F4E9ED',
    railHover: '#ECDEE3',
    card: '#FFFFFF',
    cardHover: '#FFFCFD',
    border: '#EDE0E4',
    borderStrong: '#DFCBD2',
    divider: '#E6D6DC',
    ink: '#22161B',
    muted: '#65515A',
    subtle: '#867079',
    isDark: false,
  },
  charcoal: {
    page: '#111214',
    rail: '#1A1C20',
    railHover: '#23262C',
    card: '#181A1E',
    cardHover: '#1F2228',
    border: '#2A2D34',
    borderStrong: '#3B3F4A',
    divider: '#272A31',
    ink: '#F4F4F6',
    muted: '#B4B7C2',
    subtle: '#868A96',
    isDark: true,
  },
};

const RADIUS_TOKENS: Record<
  RadiusStyle,
  { card: string; btn: string; modal: string; chip: string }
> = {
  sharp: { card: '4px', btn: '4px', modal: '8px', chip: '4px' },
  rounded: { card: '12px', btn: '10px', modal: '16px', chip: '8px' },
  soft: { card: '20px', btn: '9999px', modal: '24px', chip: '9999px' },
};

export const FONT_TOKENS: Record<FontPairing, { display: string; body: string }> = {
  modern: {
    display: '"Bricolage Grotesque", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    body: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  editorial: {
    display: '"Playfair Display", Georgia, Cambria, "Times New Roman", serif',
    body: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  minimal: {
    display: '"Outfit", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    body: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  luxury: {
    display: '"Cormorant Garamond", Georgia, Cambria, "Times New Roman", serif',
    body: '"DM Sans", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  street: {
    display: '"Syne", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    body: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  classic: {
    display: '"Fraunces", Georgia, Cambria, "Times New Roman", serif',
    body: '"DM Sans", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
};

export function resolveStorefrontCssVars(config: StorefrontConfig): React.CSSProperties {
  const surface = SURFACE_TOKENS[config.theme.surfaceMode] ?? SURFACE_TOKENS.white;
  const radius = RADIUS_TOKENS[config.theme.radius] ?? RADIUS_TOKENS.rounded;
  const fonts = FONT_TOKENS[config.theme.fontPairing] ?? FONT_TOKENS.editorial;

  let primary = getEffectivePrimaryHex(config);
  // Ensure dark charcoal canvas doesn't end up with near-black primary buttons
  if (surface.isDark && getContrastInk(primary) === '#FFFFFF') {
    const [r, g, b] = hexToRgb(primary);
    if (r < 45 && g < 45 && b < 45) {
      primary = '#F4F4F6';
    }
  }

  const primaryInk = getContrastInk(primary);
  const primaryHover =
    primaryInk === '#111111' ? mixHex(primary, '#000000', 0.12) : mixHex(primary, '#000000', 0.18);
  const bannerEnd = mixHex(primary, surface.isDark ? '#000000' : '#18181B', 0.25);
  const tint = surface.isDark
    ? mixHex(surface.card, primary, 0.16)
    : mixHex('#FFFFFF', primary, 0.09);
  const tintHover = surface.isDark
    ? mixHex(surface.card, primary, 0.24)
    : mixHex('#FFFFFF', primary, 0.15);

  const [pr, pg, pb] = hexToRgb(primary);

  return {
    '--theme-page': surface.page,
    '--theme-rail': surface.rail,
    '--theme-rail-hover': surface.railHover,
    '--theme-card': surface.card,
    '--theme-card-hover': surface.cardHover,
    '--theme-tint': tint,
    '--theme-tint-hover': tintHover,
    '--theme-border': surface.border,
    '--theme-border-strong': surface.borderStrong,
    '--theme-divider': surface.divider,
    '--theme-primary': primary,
    '--theme-primary-hover': primaryHover,
    '--theme-primary-ink': primaryInk,
    '--theme-primary-soft': mixHex(primary, surface.page, 0.2),
    '--theme-banner-end': bannerEnd,
    '--theme-badge': primary,
    '--theme-ink': surface.ink,
    '--theme-muted': surface.muted,
    '--theme-subtle': surface.subtle,
    '--theme-shadow': surface.isDark
      ? 'rgba(0, 0, 0, 0.45)'
      : `rgba(${pr}, ${pg}, ${pb}, 0.24)`,
    '--radius-card': radius.card,
    '--radius-btn': radius.btn,
    '--radius-modal': radius.modal,
    '--radius-chip': radius.chip,
    '--font-store-display': fonts.display,
    '--font-store-body': fonts.body,
  } as React.CSSProperties;
}

export function isDarkSurface(config: StorefrontConfig): boolean {
  return config.theme.surfaceMode === 'charcoal';
}
