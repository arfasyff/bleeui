export interface LightTheme {
  id: string;
  name: string;
  themeColor: string;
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
