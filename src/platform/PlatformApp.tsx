import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import { LIGHT_THEMES } from '../data/themes';
import { previewFetch } from '../lib/previewMockApi';

interface PlatformAdmin {
  id: string;
  email: string;
  name: string;
}

interface PlatformStore {
  id: string;
  slug: string;
  name: string;
  themeId: string;
  currency: string;
  isOpen: boolean;
  productCount: number;
  orderCount: number;
  hasOwner: boolean;
  createdAt: string;
}

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await previewFetch(path, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export default function PlatformApp() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [admin, setAdmin] = useState<PlatformAdmin | null>(null);

  // Auth form state
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Stores state
  const [stores, setStores] = useState<PlatformStore[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Create form state
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [currency, setCurrency] = useState('RM');
  const [themeId, setThemeId] = useState('obsidian');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  async function loadStores() {
    setLoadingStores(true);
    setError(null);
    try {
      const data = await apiJson<{ stores: PlatformStore[] }>('/api/platform/stores');
      setStores(data.stores);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load stores');
    } finally {
      setLoadingStores(false);
    }
  }

  useEffect(() => {
    apiJson<{ needsSetup: boolean; admin: PlatformAdmin | null }>('/api/platform/auth/status')
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        setAdmin(res.admin);
        if (res.admin) {
          loadStores();
        }
      })
      .catch((err) => {
        setAuthError(err instanceof Error ? err.message : 'Could not check auth status');
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const endpoint = needsSetup ? '/api/platform/auth/setup' : '/api/platform/auth/login';
      const payload = needsSetup
        ? { name: authName.trim(), email: authEmail.trim(), password: authPassword }
        : { email: authEmail.trim(), password: authPassword };
      const res = await apiJson<{ admin: PlatformAdmin }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setNeedsSetup(false);
      setAdmin(res.admin);
      setAuthPassword('');
      await loadStores();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    await apiJson('/api/platform/auth/logout', { method: 'POST' }).catch(() => {});
    setAdmin(null);
    setStores([]);
  }

  async function handleCreateStore(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const data = await apiJson<{ store: PlatformStore }>('/api/platform/stores', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim(),
          currency: currency.trim() || 'RM',
          themeId,
        }),
      });
      setStores((prev) => [data.store, ...prev]);
      setName('');
      setSlug('');
      setSlugTouched(false);
      setCurrency('RM');
      setThemeId('obsidian');
      setShowCreate(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create store');
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleOpen(store: PlatformStore) {
    try {
      await apiJson(`/api/platform/stores/${encodeURIComponent(store.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ isOpen: !store.isOpen }),
      });
      setStores((prev) =>
        prev.map((s) => (s.id === store.id ? { ...s, isOpen: !s.isOpen } : s))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update store');
    }
  }

  async function handleDeleteStore(store: PlatformStore) {
    const confirmed = window.confirm(
      `Delete "${store.name}" (/s/${store.slug})?\n\nThis permanently removes all products, orders, and staff for this store.`
    );
    if (!confirmed) return;
    try {
      await apiJson(`/api/platform/stores/${encodeURIComponent(store.id)}`, {
        method: 'DELETE',
      });
      setStores((prev) => prev.filter((s) => s.id !== store.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete store');
    }
  }

  function copyStoreUrl(storeSlug: string) {
    const url = `${window.location.origin}/s/${storeSlug}`;
    navigator.clipboard.writeText(url).catch(() => {});
    setCopiedSlug(storeSlug);
    setTimeout(() => setCopiedSlug(null), 1800);
  }

  if (checkingAuth) {
    return (
      <div className="min-h-dvh bg-[#FAF7F2] text-[#18181B] flex items-center justify-center p-4">
        <div className="text-sm text-zinc-500">Loading platform...</div>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-dvh bg-[#FAF7F2] text-[#18181B] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-black/10 rounded-2xl shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-[#18181B] text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight">
                Blee<span className="text-emerald-600">.my</span> Platform
              </h1>
              <p className="text-xs text-zinc-500">
                {needsSetup
                  ? 'Create your super-admin account'
                  : 'Sign in to manage tenant stores'}
              </p>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {needsSetup && (
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Your Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="e.g. Arfa"
                    autoComplete="name"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@domain.com"
                  autoComplete="email"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder={needsSetup ? 'At least 6 characters' : 'Enter your password'}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  minLength={needsSetup ? 6 : 1}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  required
                />
              </div>
            </div>

            {authError && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#18181B] text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 transition cursor-pointer"
            >
              {authSubmitting
                ? needsSetup
                  ? 'Creating account...'
                  : 'Signing in...'
                : needsSetup
                  ? 'Create Platform Admin'
                  : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#18181B]">
      {/* Topbar */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-black/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#18181B] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="truncate">
              <span className="font-display font-bold text-base tracking-tight">
                Blee<span className="text-emerald-600">.my</span>
              </span>
              <span className="ml-2 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                Platform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline text-xs text-zinc-500 mr-1">{admin.email}</span>
            <button
              type="button"
              onClick={loadStores}
              disabled={loadingStores}
              className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 cursor-pointer"
              title="Refresh stores"
            >
              <RefreshCw className={`w-4 h-4 ${loadingStores ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-[#18181B] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-zinc-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Store</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 cursor-pointer"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {error && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        {/* Create Store Card */}
        {showCreate && (
          <form
            onSubmit={handleCreateStore}
            className="bg-white border border-black/10 rounded-2xl p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base">Provision New Store</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-xs text-zinc-500 hover:text-zinc-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Store Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    const next = e.target.value;
                    setName(next);
                    if (!slugTouched) setSlug(toSlug(next));
                  }}
                  placeholder="e.g. Kopi KL"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Store Slug (URL path)
                </label>
                <div className="flex items-center rounded-xl border border-zinc-200 overflow-hidden focus-within:ring-2 focus-within:ring-zinc-900">
                  <span className="px-2.5 py-2 bg-zinc-50 text-xs text-zinc-500 border-r border-zinc-200">
                    /s/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(toSlug(e.target.value));
                    }}
                    placeholder="kopi-kl"
                    className="w-full px-2.5 py-2 text-sm focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Currency</label>
                <input
                  type="text"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  placeholder="RM"
                  maxLength={8}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Storefront Theme
                </label>
                <select
                  value={themeId}
                  onChange={(e) => setThemeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  {LIGHT_THEMES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {createError && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {createError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="submit"
                disabled={creating || !name.trim() || !slug.trim()}
                className="px-4 py-2 rounded-xl bg-[#18181B] text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
              >
                {creating ? 'Creating...' : 'Create Store'}
              </button>
            </div>
          </form>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white border border-black/10 rounded-2xl p-4">
            <div className="text-xs text-zinc-500">Total Stores</div>
            <div className="font-display text-2xl font-bold mt-0.5">{stores.length}</div>
          </div>
          <div className="bg-white border border-black/10 rounded-2xl p-4">
            <div className="text-xs text-zinc-500">Total Products</div>
            <div className="font-display text-2xl font-bold mt-0.5">
              {stores.reduce((sum, s) => sum + s.productCount, 0)}
            </div>
          </div>
          <div className="bg-white border border-black/10 rounded-2xl p-4">
            <div className="text-xs text-zinc-500">Total Orders</div>
            <div className="font-display text-2xl font-bold mt-0.5">
              {stores.reduce((sum, s) => sum + s.orderCount, 0)}
            </div>
          </div>
        </div>

        {/* Store Cards */}
        <div className="space-y-3">
          {stores.length === 0 && !loadingStores ? (
            <div className="bg-white border border-dashed border-zinc-300 rounded-2xl p-10 text-center text-sm text-zinc-500">
              No stores yet. Click <strong>New Store</strong> to create your first tenant storefront.
            </div>
          ) : (
            stores.map((store) => {
              const theme = LIGHT_THEMES.find((t) => t.id === store.themeId);
              return (
                <div
                  key={store.id}
                  className="bg-white border border-black/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: theme?.themeColor ?? '#18181B' }}
                      />
                      <h3 className="font-display font-bold text-base truncate">{store.name}</h3>
                      <span className="text-xs font-mono text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-md">
                        /s/{store.slug}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          store.isOpen
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-zinc-100 text-zinc-600 border border-zinc-200'
                        }`}
                      >
                        {store.isOpen ? 'Open' : 'Closed'}
                      </span>
                      {!store.hasOwner && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          Needs Owner Setup
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-zinc-500 flex items-center gap-3 flex-wrap">
                      <span>{store.productCount} products</span>
                      <span>·</span>
                      <span>{store.orderCount} orders</span>
                      <span>·</span>
                      <span>{store.currency}</span>
                      <span>·</span>
                      <span>Created {new Date(store.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() => copyStoreUrl(store.slug)}
                      className="px-2.5 py-1.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedSlug === store.slug ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <a
                      href={`/s/${store.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 flex items-center gap-1.5"
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>Storefront</span>
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>

                    <a
                      href={`/s/${store.slug}/admin`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-[#18181B] text-white text-xs font-semibold hover:bg-zinc-800 flex items-center gap-1.5"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span>Admin</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleToggleOpen(store)}
                      className="px-2.5 py-1.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      {store.isOpen ? 'Close' : 'Open'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteStore(store)}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Delete store"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
