export interface LightTheme {
  id: string;
  name: string;
  themeColor: string;
}

export type BackgroundThemeId = 'white' | 'cream' | 'stone' | 'sage' | 'blush';

export interface BackgroundTheme {
  id: BackgroundThemeId;
  name: string;
  swatch: string;
  hint: string;
}

export const LIGHT_THEMES: LightTheme[] = [
  { id: 'obsidian', name: 'Obsidian & Emerald', themeColor: '#18181B' },
  { id: 'matcha', name: 'Forest Green', themeColor: '#14533C' },
  { id: 'cobalt', name: 'Cobalt Blue', themeColor: '#1E40AF' },
  { id: 'terracotta', name: 'Warm Terracotta', themeColor: '#9A3412' },
  { id: 'sakura', name: 'Rose Petal', themeColor: '#9D174D' },
  { id: 'honey', name: 'Warm Amber', themeColor: '#92400E' },
  { id: 'taro', name: 'Royal Plum', themeColor: '#5B21B6' },
  { id: 'ocean', name: 'Ocean Teal', themeColor: '#0F5C63' },
  { id: 'minimal-white', name: 'Minimalist White', themeColor: '#FFFFFF' },
];

export const BACKGROUND_THEMES: BackgroundTheme[] = [
  { id: 'white', name: 'Pure White', swatch: '#FFFFFF', hint: 'Crisp gallery look' },
  { id: 'cream', name: 'Warm Cream', swatch: '#FAF7F2', hint: 'Cozy artisanal feel' },
  { id: 'stone', name: 'Soft Stone', swatch: '#F5F6F8', hint: 'Clean modern contrast' },
  { id: 'sage', name: 'Soft Sage', swatch: '#F4F7F4', hint: 'Calm natural tint' },
  { id: 'blush', name: 'Soft Blush', swatch: '#FBF5F7', hint: 'Gentle warm tint' },
];
