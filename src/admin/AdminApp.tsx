import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calculator,
  ClipboardList,
  ExternalLink,
  LogOut,
  Menu,
  Settings,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { getStorefrontHref } from '../lib/tenantContext';
import type { StoreInfo } from '../types/menu';
import { adminApi, type AdminUser } from './adminApi';
import { AnalyticsTab } from './components/AnalyticsTab';
import { AuthGate } from './components/AuthGate';
import { MenuTab } from './components/MenuTab';
import { OrdersTab } from './components/OrdersTab';
import { PosTab } from './components/PosTab';
import { SettingsTab } from './components/SettingsTab';
import { StaffTab } from './components/StaffTab';

type TabId = 'pos' | 'orders' | 'analytics' | 'menu' | 'settings' | 'staff';

export default function AdminApp() {
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [store, setStore] = useState<StoreInfo | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('pos');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeOrderCount, setActiveOrderCount] = useState(0);
  const [needsAttentionCount, setNeedsAttentionCount] = useState(0);
  const [togglingOpen, setTogglingOpen] = useState(false);

  useEffect(() => {
    Promise.all([adminApi.getAuthStatus(), adminApi.getStoreInfo().catch(() => null)])
      .then(([auth, storeData]) => {
        setNeedsSetup(auth.needsSetup);
        setUser(auth.user);
        setStore(storeData);
        if (storeData?.defaultAdminTab === 'orders' || storeData?.defaultAdminTab === 'pos') {
          setActiveTab(storeData.defaultAdminTab);
        }
        setInitError(null);
      })
      .catch((err) => {
        setInitError(
          err instanceof Error
            ? `Cannot reach Worker API (${err.message}). Make sure npm run dev:saas or npm run dev:worker is running on port 8788.`
            : 'Cannot reach Worker API on port 8788.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const refreshLiveOrderBadge = useCallback(async () => {
    try {
      const list = await adminApi.getOrders();
      const active = list.filter((o) => o.status !== 'completed' && o.status !== 'cancelled');
      const attention = active.filter(
        (o) => o.status === 'pending' || o.paymentStatus === 'pending_verification'
      );
      setActiveOrderCount(active.length);
      setNeedsAttentionCount(attention.length);
    } catch {
      // Keep last known count if network momentarily fails
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    refreshLiveOrderBadge();
    const timer = window.setInterval(refreshLiveOrderBadge, 15000);
    const onChanged = () => refreshLiveOrderBadge();
    window.addEventListener('bleemy:orders-changed', onChanged);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('bleemy:orders-changed', onChanged);
    };
  }, [user, refreshLiveOrderBadge]);

  const handleToggleStoreOpen = async () => {
    if (!store || togglingOpen) return;
    const nextOpen = !store.isOpen;
    setTogglingOpen(true);
    setStore((prev) => (prev ? { ...prev, isOpen: nextOpen } : prev));
    try {
      await adminApi.updateSettings({ isOpen: nextOpen });
    } catch {
      setStore((prev) => (prev ? { ...prev, isOpen: !nextOpen } : prev));
    } finally {
      setTogglingOpen(false);
    }
  };

  const handleLogout = async () => {
    setDrawerOpen(false);
    await adminApi.logout();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#F4F4F5] flex items-center justify-center text-[13px] text-[#71717A]">
        Loading dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        needsSetup={needsSetup}
        initialError={initError}
        onAuthenticated={(u) => {
          setNeedsSetup(false);
          setInitError(null);
          setUser(u);
          if (!store) {
            adminApi
              .getStoreInfo()
              .then((s) => setStore(s))
              .catch(() => {});
          }
        }}
      />
    );
  }

  const canManage = user.role === 'owner' || user.role === 'manager';
  const currency = store?.currency ?? 'RM';

  const backOfficeItems: Array<{ id: TabId; label: string; icon: React.ReactNode; show: boolean }> =
    [
      { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" />, show: canManage },
      { id: 'menu', label: 'Catalog', icon: <ShoppingBag className="w-4 h-4" />, show: true },
      { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" />, show: canManage },
      { id: 'staff', label: 'Staff', icon: <Users className="w-4 h-4" />, show: canManage },
    ];

  const selectTab = (id: TabId) => {
    setActiveTab(id);
    setDrawerOpen(false);
  };

  const isFullWorkspace = activeTab === 'pos' || activeTab === 'orders';

  return (
    <div
      className={`${
        isFullWorkspace ? 'h-dvh overflow-hidden flex flex-col' : 'min-h-dvh'
      } bg-[#F4F4F5] font-sans antialiased text-[#18181B]`}
    >
      {/* Slim Top Header: Hamburger Drawer + Primary [ POS | Orders ] Switcher */}
      <header className="sticky top-0 z-30 shrink-0 bg-white border-b border-[#E4E4E7]">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-[52px] flex items-center justify-between gap-2">
          {/* Left: Hamburger + Store Name + 1-Tap Quick Open/Closed */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Open menu drawer"
              onClick={() => setDrawerOpen(true)}
              className="w-8 h-8 rounded-lg hover:bg-[#F4F4F5] flex items-center justify-center text-[#18181B] shrink-0 cursor-pointer"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>
            <span className="font-display text-[15.5px] sm:text-[16.5px] font-extrabold tracking-tight text-[#18181B] truncate">
              {store?.name || 'Blee.my'}
            </span>
            {store && (
              <button
                type="button"
                disabled={!canManage || togglingOpen}
                onClick={handleToggleStoreOpen}
                title={
                  canManage
                    ? store.isOpen
                      ? 'Store is Open — click to pause orders'
                      : 'Store is Closed — click to accept orders'
                    : store.isOpen
                    ? 'Store is Open'
                    : 'Store is Closed'
                }
                aria-label={store.isOpen ? 'Store open, toggle closed' : 'Store closed, toggle open'}
                className={`h-6.5 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                  canManage ? 'cursor-pointer' : 'cursor-default'
                } ${
                  store.isOpen
                    ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-800 hover:bg-emerald-50'
                    : 'bg-[#F4F4F5] border-[#E4E4E7] text-[#52525B] hover:bg-[#E4E4E7]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    store.isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-[#A1A1AA]'
                  }`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{store.isOpen ? 'Open' : 'Closed'}</span>
              </button>
            )}
          </div>

          {/* Center/Right: 1-Tap Primary [ POS | Orders ] Segmented Switcher */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F4F4F5] shrink-0">
            {(store?.defaultAdminTab === 'orders'
              ? (['orders', 'pos'] as const)
              : (['pos', 'orders'] as const)
            ).map((tab) =>
              tab === 'pos' ? (
                <button
                  key="pos"
                  type="button"
                  onClick={() => selectTab('pos')}
                  className={`h-7.5 px-3 rounded-md text-[12px] font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'pos'
                      ? 'bg-[#18181B] text-white shadow-xs'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>POS</span>
                </button>
              ) : (
                <button
                  key="orders"
                  type="button"
                  onClick={() => selectTab('orders')}
                  className={`h-7.5 px-3 rounded-md text-[12px] font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'orders'
                      ? 'bg-[#18181B] text-white shadow-xs'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Orders</span>
                  {activeOrderCount > 0 && (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold tabular-nums ${
                        activeTab === 'orders' ? 'text-white/85' : 'text-[#18181B]'
                      }`}
                    >
                      {needsAttentionCount > 0 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"
                          aria-hidden="true"
                        />
                      )}
                      <span>{activeOrderCount}</span>
                    </span>
                  )}
                </button>
              )
            )}
          </div>

          {/* Desktop Quick Back-Office Links (hidden on mobile/tablet — lives in drawer) */}
          <div className="hidden lg:flex items-center gap-1">
            {backOfficeItems
              .filter((n) => n.show)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`h-7.5 px-2.5 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === item.id
                      ? 'bg-[#ECFDF5] text-[#18181B]'
                      : 'text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
          </div>
        </div>
      </header>

      {/* Main Content — Full-height workspace constrained to max-w-6xl on desktop */}
      <main
        className={
          isFullWorkspace
            ? 'flex-1 min-h-0 w-full max-w-6xl mx-auto overflow-hidden min-[1152px]:border-x min-[1152px]:border-[#E4E4E7]'
            : 'max-w-6xl mx-auto px-3.5 sm:px-4 py-4 sm:py-6'
        }
      >
        {activeTab === 'pos' && <PosTab currency={currency} storeName={store?.name} store={store} />}
        {activeTab === 'orders' && (
          <OrdersTab
            currency={currency}
            lalamoveEnabled={Boolean(store?.lalamoveEnabled)}
            partialPaymentEnabled={Boolean(store?.partialPaymentEnabled)}
          />
        )}
        {activeTab === 'analytics' && canManage && <AnalyticsTab currency={currency} />}
        {activeTab === 'menu' && <MenuTab currency={currency} canEdit={canManage} />}
        {activeTab === 'settings' && canManage && store && (
          <SettingsTab store={store} onUpdated={setStore} />
        )}
        {activeTab === 'staff' && canManage && <StaffTab currentUserRole={user.role} />}
      </main>

      {/* Slide-Out Back-Office Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#18181B]/40 backdrop-blur-[2px] flex"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-[270px] max-w-[82vw] bg-white h-full shadow-2xl flex flex-col justify-between"
          >
            <div>
              {/* Drawer Header */}
              <div className="px-4 py-4 border-b border-[#E4E4E7] flex items-center justify-between">
                <div className="min-w-0">
                  <p className="font-display text-[17px] font-extrabold text-[#18181B] truncate">
                    {store?.name || 'Blee.my'}
                  </p>
                  <p className="text-[11.5px] text-[#71717A] truncate">
                    {user.name} · <span className="uppercase font-semibold">{user.role}</span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close drawer"
                  onClick={() => setDrawerOpen(false)}
                  className="w-8 h-8 rounded-full hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Primary Operations */}
              <div className="p-3 space-y-1">
                <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                  Front Counter
                </p>
                <button
                  type="button"
                  onClick={() => selectTab('pos')}
                  className={`w-full h-10 px-3 rounded-xl text-[13px] font-semibold flex items-center gap-2.5 cursor-pointer ${
                    activeTab === 'pos'
                      ? 'bg-[#ECFDF5] text-[#18181B]'
                      : 'text-[#18181B] hover:bg-[#F4F4F5]'
                  }`}
                >
                  <Calculator className="w-4 h-4" />
                  POS Register
                </button>
                <button
                  type="button"
                  onClick={() => selectTab('orders')}
                  className={`w-full h-10 px-3 rounded-xl text-[13px] font-semibold flex items-center justify-between gap-2.5 cursor-pointer ${
                    activeTab === 'orders'
                      ? 'bg-[#ECFDF5] text-[#18181B]'
                      : 'text-[#18181B] hover:bg-[#F4F4F5]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <ClipboardList className="w-4 h-4" />
                    Orders Queue
                  </span>
                  {activeOrderCount > 0 && (
                    <span className="text-[11.5px] font-bold text-[#52525B] tabular-nums">
                      {activeOrderCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Back Office */}
              <div className="px-3 pb-3 space-y-1">
                <p className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                  Back Office
                </p>
                {backOfficeItems
                  .filter((n) => n.show)
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`w-full h-10 px-3 rounded-xl text-[13px] font-semibold flex items-center gap-2.5 cursor-pointer ${
                        activeTab === item.id
                          ? 'bg-[#ECFDF5] text-[#18181B]'
                          : 'text-[#18181B] hover:bg-[#F4F4F5]'
                      }`}
                    >
                      {item.icon}
                      {item.label}
                    </button>
                  ))}
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-3 border-t border-[#E4E4E7] space-y-1.5 pb-[max(14px,env(safe-area-inset-bottom))]">
              <a
                href={getStorefrontHref()}
                target="_blank"
                rel="noreferrer"
                className="w-full h-10 px-3 rounded-xl border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[12.5px] font-semibold text-[#18181B] flex items-center justify-between"
              >
                <span>Open Storefront</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#71717A]" />
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full h-10 px-3 rounded-xl hover:bg-rose-50 text-rose-600 text-[12.5px] font-semibold flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
