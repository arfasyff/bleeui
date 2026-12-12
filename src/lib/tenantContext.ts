/**
 * Extracts optional tenant slug from path-based SaaS URLs:
 *   /s/:slug       -> storefront for :slug
 *   /s/:slug/admin -> merchant dashboard for :slug
 * Returns null for root/subdomain/single-store URLs.
 */
export function getPathStoreSlug(pathname = window.location.pathname): string | null {
  const match = pathname.match(/^\/s\/([a-z0-9-]+)(?:\/|$)/i);
  return match ? match[1].toLowerCase() : null;
}

export function getTenantHeaders(): Record<string, string> {
  const slug = getPathStoreSlug();
  return slug ? { 'X-Store-Slug': slug } : {};
}

export function getStorefrontHref(): string {
  const slug = getPathStoreSlug();
  return slug ? `/s/${slug}` : '/';
}

export function getAdminHref(): string {
  const slug = getPathStoreSlug();
  return slug ? `/s/${slug}/admin` : '/admin';
}

export function isAdminPath(pathname = window.location.pathname): boolean {
  return pathname.startsWith('/admin') || /^\/s\/[a-z0-9-]+\/admin(?:\/|$)/i.test(pathname);
}

export function isPlatformPath(pathname = window.location.pathname): boolean {
  return pathname.startsWith('/platform');
}
