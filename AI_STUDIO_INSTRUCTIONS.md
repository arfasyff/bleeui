# Blee.my UI Redesign — Context & Instructions for Google AI Studio

This folder is a self-contained export of the **Customer Storefront** and **Seller Admin Dashboard** interfaces from **Blee.my** (a mobile-first online store builder for retail, fashion, gifts, and local brands in Malaysia/SEA, priced in MYR/RM).

The Cloudflare Worker backend (`worker/`), D1 database migrations, and deployment scripts have been intentionally omitted so you can focus purely on **UI/UX redesign**.

---

## 1. Tech Stack & Styling
- **Framework:** React 19 + TypeScript (Vite)
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss";` in `src/index.css`)
- **Icons:** `lucide-react` (keep using `lucide-react`; do not add heavy UI libraries unless asked)
- **Typography:** `Bricolage Grotesque` (display/headings) and `Plus Jakarta Sans` (body), loaded via Google Fonts in `index.html`
- **Multi-Theme System:** Storefront supports 9 seller-selectable themes defined via CSS custom properties (`--theme-page`, `--theme-rail`, `--theme-card`, `--theme-primary`, `--theme-ink`, `--theme-muted`, `--theme-border`, etc.) in `src/index.css` and `src/data/themes.ts` (`[data-theme="obsidian" | "matcha" | "cobalt" | "terracotta" | "sakura" | "honey" | "taro" | "ocean" | "minimal-white"]`).

---

## 2. File Map

### Shared Foundation
- `index.html` — Fonts, viewport, PWA metadata
- `src/index.css` — Tailwind v4 setup, theme CSS variables, animations
- `src/data/themes.ts` — List of 9 storefront themes
- `src/types/menu.ts` — Core TypeScript interfaces (`StoreInfo`, `MenuCategory`, `MenuItem`, `CartItem`, `ModifierGroup`, variants, fulfillment, etc.)
- `src/data/menuData.ts` — Built-in sample catalog data (great for live previews)

### Surface A: Customer Storefront (`src/App.tsx`)
- `src/App.tsx` — Main storefront page (header, category nav, best-sellers, product grid/list, floating cart bar, footer)
- `src/components/StoreHero.tsx` — Store hero banner, logo, tagline, social links
- `src/components/PromoGallery.tsx` — Promotional gallery/carousel
- `src/components/modals/ProductSheet.tsx` — Product detail bottom sheet / modal (image gallery, story, variants, modifier groups, add-to-cart)
- `src/components/modals/CartDrawer.tsx` — Slide-over cart & checkout flow (fulfillment options: pickup / self-delivery / shipping / Lalamove, WhatsApp order summary, customer details)
- `src/components/illustrations/MenuIllustrations.tsx` — SVG category icons & product fallback illustrations
- `src/components/PWAInstallButton.tsx` & `src/components/OfflineIndicator.tsx` — PWA install prompt & offline banner
- `src/lib/renderStory.tsx` — Renders formatted product story blocks

### Surface B: Seller Admin Dashboard (`src/admin/AdminApp.tsx`)
- `src/admin/AdminApp.tsx` — Main admin shell (sidebar/drawer navigation + topbar + tab switcher)
- `src/admin/components/AuthGate.tsx` — Admin login & initial setup screen
- `src/admin/components/PosTab.tsx` — Point-of-Sale quick order entry
- `src/admin/components/OrdersTab.tsx` — Order management, status updates, filtering
- `src/admin/components/MenuTab.tsx` — Catalog & category management
- `src/admin/components/ProductCard.tsx` — Admin product card
- `src/admin/components/ProductEditorDrawer.tsx` — Slide-over product editor (variants, pricing, cost, weight, images, story, modifiers)
- `src/admin/components/ProductLivePreview.tsx` — Live mobile preview of a product while editing
- `src/admin/components/ModifiersPanel.tsx` — Modifier/add-on groups editor
- `src/admin/components/AnalyticsTab.tsx` — Revenue, profit, and order analytics
- `src/admin/components/SettingsTab.tsx` — Store profile, theme picker, hero settings, shipping/fulfillment, social links
- `src/admin/components/StaffTab.tsx` — Staff accounts & roles

### Read-Only Logic / API Contracts (Do NOT break signatures)
- `src/lib/api.ts`, `src/admin/adminApi.ts` — Backend API clients
- `src/lib/shipping.ts`, `src/lib/whatsapp.ts`, `src/lib/tenantContext.ts` — Business logic helpers
- `src/hooks/useOnlineStatus.ts`, `src/hooks/usePWAInstall.ts` — Browser hooks

---

## 3. Redesign Rules & Constraints
1. **Preserve all functionality and data flows:** Keep all props, state, handlers, form fields, and TypeScript types in `src/types/menu.ts`, `src/lib/api.ts`, and `src/admin/adminApi.ts` compatible so redesigned components can be copied directly back into the production repo.
2. **Respect the Storefront theme system:** Use the existing CSS variables (`var(--theme-page)`, `var(--theme-primary)`, `var(--theme-card)`, `var(--theme-ink)`, `var(--theme-muted)`, `var(--theme-border)`, etc.) in Storefront components so all 9 seller themes continue to work seamlessly. You may refine the palette tokens in `src/index.css` if needed.
3. **Mobile-first Storefront, Responsive Admin:**
   - Storefront is primarily used on **mobile phones** (often opened from Instagram/TikTok/WhatsApp bio links), while scaling cleanly to desktop.
   - Admin Dashboard is used on **desktop, tablet, and mobile** (especially POS & Orders on phones/tablets).
4. **No backend available in preview:** If you build an interactive preview in AI Studio, add a lightweight toggle at the top to switch between **Storefront** and **Admin Dashboard**, and mock `fetchStorefront()` / `adminApi` calls using `src/data/menuData.ts` + realistic sample orders/analytics—without modifying the original exported function signatures.
5. **Keep outputs modular:** Return updated component code file-by-file with exact relative paths (e.g., `src/App.tsx`, `src/components/StoreHero.tsx`, `src/admin/AdminApp.tsx`) so changes can be merged back cleanly.
