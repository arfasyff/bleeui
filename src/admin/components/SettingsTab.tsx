import React, { useEffect, useRef, useState } from 'react';
import {
  Bike,
  Check,
  Database,
  Image as ImageIcon,
  Layout,
  Link2,
  Loader2,
  MapPin,
  Package,
  QrCode,
  Search,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { BACKGROUND_THEMES, LIGHT_THEMES } from '../../data/themes';
import { geocodeAddressApi } from '../../lib/api';
import { getStorefrontHref } from '../../lib/tenantContext';
import type { BackgroundThemeId, StoreInfo } from '../../types/menu';
import { adminApi } from '../adminApi';

interface SettingsTabProps {
  store: StoreInfo;
  onUpdated: (next: StoreInfo) => void;
}

type SettingsSection = 'general' | 'storefront' | 'fulfillment' | 'payments' | 'data';

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]/30 ${
      checked ? 'bg-[#18181B]' : 'bg-[#D4D4D8]'
    }`}
  >
    <span
      className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
        checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
      }`}
    />
  </button>
);

export const SettingsTab: React.FC<SettingsTabProps> = ({ store, onUpdated }) => {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');

  // General settings
  const [name, setName] = useState(store.name);
  const [themeId, setThemeId] = useState(store.themeId);
  const [bgTheme, setBgTheme] = useState<BackgroundThemeId>(store.bgTheme ?? 'white');
  const [isOpen, setIsOpen] = useState(store.isOpen);
  const [showBestSelling, setShowBestSelling] = useState(store.showBestSelling ?? true);
  const [defaultAdminTab, setDefaultAdminTab] = useState<'pos' | 'orders'>(
    store.defaultAdminTab ?? 'pos'
  );
  const [savingGeneral, setSavingGeneral] = useState(false);
  const [savedGeneral, setSavedGeneral] = useState(false);

  // Payment settings (DuitNow & Partial Payments)
  const [duitnowLabel, setDuitnowLabel] = useState(store.duitnowLabel ?? '');
  const [partialPaymentEnabled, setPartialPaymentEnabled] = useState(
    Boolean(store.partialPaymentEnabled)
  );
  const [qrUrl, setQrUrl] = useState<string | null>(store.duitnowQrUrl);
  const [savingPayments, setSavingPayments] = useState(false);
  const [savedPayments, setSavedPayments] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Storefront profile hero settings
  const [heroSubtitle, setHeroSubtitle] = useState(store.heroSubtitle ?? '');
  const [liveNotice, setLiveNotice] = useState(store.liveNotice ?? '');
  const [heroImageUrl, setHeroImageUrl] = useState<string | null>(store.heroImageUrl ?? null);
  const [instagramUrl, setInstagramUrl] = useState(store.instagramUrl ?? '');
  const [threadsUrl, setThreadsUrl] = useState(store.threadsUrl ?? '');
  const [tiktokUrl, setTiktokUrl] = useState(store.tiktokUrl ?? '');
  const [customUrl, setCustomUrl] = useState(store.customUrl ?? '');
  const [uploadingHero, setUploadingHero] = useState(false);
  const [savingHero, setSavingHero] = useState(false);
  const [savedHero, setSavedHero] = useState(false);
  const heroFileRef = useRef<HTMLInputElement | null>(null);

  // Fulfillment settings: Self-Pickup, Postage & Local Delivery
  const [pickupEnabled, setPickupEnabled] = useState(store.pickupEnabled ?? true);
  const [pickupInstructions, setPickupInstructions] = useState(store.pickupInstructions ?? '');
  const [pickupAddress, setPickupAddress] = useState(store.pickupAddress ?? '');
  const [pickupLat, setPickupLat] = useState(store.pickupLat ?? '');
  const [pickupLng, setPickupLng] = useState(store.pickupLng ?? '');
  const [pickupPhone, setPickupPhone] = useState(store.pickupPhone ?? '');

  const [postageEnabled, setPostageEnabled] = useState(Boolean(store.postageEnabled));
  const [postageWestStr, setPostageWestStr] = useState(
    ((store.postageWestSen ?? 800) / 100).toFixed(2)
  );
  const [postageEastStr, setPostageEastStr] = useState(
    ((store.postageEastSen ?? 1500) / 100).toFixed(2)
  );
  const [postageWestPerKgStr, setPostageWestPerKgStr] = useState(
    ((store.postageWestPerKgSen ?? 0) / 100).toFixed(2)
  );
  const [postageEastPerKgStr, setPostageEastPerKgStr] = useState(
    ((store.postageEastPerKgSen ?? 0) / 100).toFixed(2)
  );
  const [showWeightRates, setShowWeightRates] = useState(
    Boolean((store.postageWestPerKgSen ?? 0) > 0 || (store.postageEastPerKgSen ?? 0) > 0)
  );
  const [freePostageStr, setFreePostageStr] = useState(
    store.freePostageMinSen ? (store.freePostageMinSen / 100).toFixed(2) : ''
  );

  const [deliveryEnabled, setDeliveryEnabled] = useState(Boolean(store.deliveryEnabled));
  const [deliveryMode, setDeliveryMode] = useState<'self' | 'runner_manual' | 'lalamove'>(
    store.deliveryMode ?? (store.lalamoveEnabled ? 'lalamove' : 'self')
  );
  const [deliveryAreaNote, setDeliveryAreaNote] = useState(store.deliveryAreaNote ?? '');
  const [selfDeliveryFeeStr, setSelfDeliveryFeeStr] = useState(
    ((store.selfDeliveryFeeSen ?? 0) / 100).toFixed(2)
  );
  const [lalamoveEnv, setLalamoveEnv] = useState<'sandbox' | 'production'>('sandbox');
  const [lalamoveServiceType, setLalamoveServiceType] = useState('MOTORCYCLE');
  const [lalamoveApiKey, setLalamoveApiKey] = useState('');
  const [lalamoveApiSecret, setLalamoveApiSecret] = useState('');
  const [hasLalamoveSecret, setHasLalamoveSecret] = useState(false);

  const [geocoding, setGeocoding] = useState(false);
  const [savingFulfillment, setSavingFulfillment] = useState(false);
  const [savedFulfillment, setSavedFulfillment] = useState(false);

  // Demo data state
  const [demoCounts, setDemoCounts] = useState<{ demoOrders: number; demoProducts: number }>({
    demoOrders: 0,
    demoProducts: 0,
  });
  const [demoBusy, setDemoBusy] = useState<'seed' | 'clear' | null>(null);
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const [demoMessage, setDemoMessage] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((s) => {
        setBgTheme(s.bgTheme ?? 'white');
        setShowBestSelling(s.showBestSelling ?? true);
        setPickupEnabled(s.pickupEnabled ?? true);
        setHeroSubtitle(s.heroSubtitle ?? '');
        setLiveNotice(s.liveNotice ?? '');
        setHeroImageUrl(s.heroImageUrl ?? null);
        setInstagramUrl(s.instagramUrl ?? '');
        setThreadsUrl(s.threadsUrl ?? '');
        setTiktokUrl(s.tiktokUrl ?? '');
        setCustomUrl(s.customUrl ?? '');
        setPickupInstructions(s.pickupInstructions ?? '');
        setDeliveryEnabled(s.deliveryEnabled);
        setDeliveryMode(s.deliveryMode ?? (s.lalamoveEnabled ? 'lalamove' : 'self'));
        setDeliveryAreaNote(s.deliveryAreaNote ?? '');
        setSelfDeliveryFeeStr(((s.selfDeliveryFeeSen ?? 0) / 100).toFixed(2));
        setPostageEnabled(Boolean(s.postageEnabled));
        setPostageWestStr(((s.postageWestSen ?? 800) / 100).toFixed(2));
        setPostageEastStr(((s.postageEastSen ?? 1500) / 100).toFixed(2));
        setPostageWestPerKgStr(((s.postageWestPerKgSen ?? 0) / 100).toFixed(2));
        setPostageEastPerKgStr(((s.postageEastPerKgSen ?? 0) / 100).toFixed(2));
        setShowWeightRates((s.postageWestPerKgSen ?? 0) > 0 || (s.postageEastPerKgSen ?? 0) > 0);
        setFreePostageStr(s.freePostageMinSen ? (s.freePostageMinSen / 100).toFixed(2) : '');
        setPickupAddress(s.pickupAddress ?? '');
        setPickupLat(s.pickupLat ?? '');
        setPickupLng(s.pickupLng ?? '');
        setPickupPhone(s.pickupPhone ?? '');
        setLalamoveEnv(s.lalamoveEnv);
        setLalamoveServiceType(s.lalamoveServiceType || 'MOTORCYCLE');
        setLalamoveApiKey(s.lalamoveApiKey ?? '');
        setHasLalamoveSecret(s.hasLalamoveSecret);
      })
      .catch(() => {});
    adminApi
      .getDemoStatus()
      .then((counts) => setDemoCounts(counts))
      .catch(() => {});
  }, []);

  const handleLookupPickup = async () => {
    if (pickupAddress.trim().length < 3) return;
    setGeocoding(true);
    try {
      const results = await geocodeAddressApi(pickupAddress.trim());
      if (results[0]) {
        setPickupAddress(results[0].address);
        setPickupLat(results[0].lat);
        setPickupLng(results[0].lng);
      }
    } finally {
      setGeocoding(false);
    }
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGeneral(true);
    setSavedGeneral(false);
    try {
      await adminApi.updateSettings({
        name,
        themeId,
        bgTheme,
        isOpen,
        showBestSelling,
        defaultAdminTab,
      });
      onUpdated({
        ...store,
        name,
        themeId,
        bgTheme,
        isOpen,
        showBestSelling,
        defaultAdminTab,
      });
      setSavedGeneral(true);
      window.setTimeout(() => setSavedGeneral(false), 2000);
    } finally {
      setSavingGeneral(false);
    }
  };

  const handleSavePayments = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPayments(true);
    setSavedPayments(false);
    try {
      const trimmedLabel = duitnowLabel.trim() || null;
      await adminApi.updateSettings({
        duitnowLabel: trimmedLabel,
        partialPaymentEnabled,
      });
      onUpdated({
        ...store,
        duitnowLabel: trimmedLabel,
        partialPaymentEnabled,
        duitnowQrUrl: qrUrl,
      });
      setSavedPayments(true);
      window.setTimeout(() => setSavedPayments(false), 2000);
    } finally {
      setSavingPayments(false);
    }
  };

  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHero(true);
    setSavedHero(false);
    try {
      const nextSub = heroSubtitle.trim() || null;
      const nextNotice = liveNotice.trim() || null;
      const nextIg = instagramUrl.trim() || null;
      const nextThreads = threadsUrl.trim() || null;
      const nextTiktok = tiktokUrl.trim() || null;
      const nextCustom = customUrl.trim() || null;
      await adminApi.updateSettings({
        heroStyle: 'classic',
        heroSubtitle: nextSub,
        liveNotice: nextNotice,
        instagramUrl: nextIg,
        threadsUrl: nextThreads,
        tiktokUrl: nextTiktok,
        customUrl: nextCustom,
      });
      onUpdated({
        ...store,
        heroStyle: 'classic',
        heroSubtitle: nextSub,
        liveNotice: nextNotice,
        heroImageUrl,
        instagramUrl: nextIg,
        threadsUrl: nextThreads,
        tiktokUrl: nextTiktok,
        customUrl: nextCustom,
      });
      setSavedHero(true);
      window.setTimeout(() => setSavedHero(false), 2000);
    } finally {
      setSavingHero(false);
    }
  };

  const handleSaveFulfillment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFulfillment(true);
    setSavedFulfillment(false);
    try {
      const postageWestSen = Math.max(0, Math.round((parseFloat(postageWestStr) || 0) * 100));
      const postageEastSen = Math.max(0, Math.round((parseFloat(postageEastStr) || 0) * 100));
      const postageWestPerKgSen = Math.max(
        0,
        Math.round((parseFloat(postageWestPerKgStr) || 0) * 100)
      );
      const postageEastPerKgSen = Math.max(
        0,
        Math.round((parseFloat(postageEastPerKgStr) || 0) * 100)
      );
      const trimmedFree = freePostageStr.trim();
      const freePostageMinSen =
        trimmedFree !== '' && parseFloat(trimmedFree) > 0
          ? Math.round(parseFloat(trimmedFree) * 100)
          : null;
      const selfDeliveryFeeSen = Math.max(
        0,
        Math.round((parseFloat(selfDeliveryFeeStr) || 0) * 100)
      );
      const lalamoveEnabled = deliveryMode === 'lalamove';

      const cleanAddress = pickupAddress.trim() || null;
      const cleanLat = pickupLat.trim() || null;
      const cleanLng = pickupLng.trim() || null;
      const cleanPhone = pickupPhone.trim() || null;
      const cleanInstructions = pickupInstructions.trim() || null;
      const cleanAreaNote = deliveryAreaNote.trim() || null;

      await adminApi.updateSettings({
        pickupEnabled,
        pickupAddress: cleanAddress,
        pickupLat: cleanLat,
        pickupLng: cleanLng,
        pickupPhone: cleanPhone,
        pickupInstructions: cleanInstructions,
        postageEnabled,
        postageWestSen,
        postageEastSen,
        postageWestPerKgSen,
        postageEastPerKgSen,
        freePostageMinSen,
        deliveryEnabled,
        deliveryMode,
        deliveryAreaNote: cleanAreaNote,
        selfDeliveryFeeSen,
        lalamoveEnabled,
        lalamoveEnv,
        lalamoveServiceType,
        lalamoveApiKey: lalamoveApiKey.trim() || null,
        ...(lalamoveApiSecret.trim() ? { lalamoveApiSecret: lalamoveApiSecret.trim() } : {}),
      });

      if (lalamoveApiSecret.trim()) {
        setHasLalamoveSecret(true);
        setLalamoveApiSecret('');
      }

      onUpdated({
        ...store,
        pickupEnabled,
        pickupAddress: cleanAddress,
        pickupLat: cleanLat,
        pickupLng: cleanLng,
        pickupPhone: cleanPhone,
        pickupInstructions: cleanInstructions,
        postageEnabled,
        postageWestSen,
        postageEastSen,
        postageWestPerKgSen,
        postageEastPerKgSen,
        freePostageMinSen,
        deliveryEnabled,
        deliveryMode,
        deliveryAreaNote: cleanAreaNote,
        selfDeliveryFeeSen,
        lalamoveEnabled,
      });

      setSavedFulfillment(true);
      window.setTimeout(() => setSavedFulfillment(false), 2000);
    } finally {
      setSavingFulfillment(false);
    }
  };

  const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      const res = await adminApi.uploadHeroImage(file);
      const cacheBusted = `${res.heroImageUrl}?t=${Date.now()}`;
      setHeroImageUrl(cacheBusted);
      onUpdated({ ...store, heroImageUrl: res.heroImageUrl });
    } finally {
      setUploadingHero(false);
      e.target.value = '';
    }
  };

  const handleRemoveHeroImage = async () => {
    setUploadingHero(true);
    try {
      await adminApi.updateSettings({ heroImageUrl: null });
      setHeroImageUrl(null);
      onUpdated({ ...store, heroImageUrl: null });
    } finally {
      setUploadingHero(false);
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingQr(true);
    try {
      const res = await adminApi.uploadDuitnowQr(file);
      const cacheBusted = `${res.duitnowQrUrl}?t=${Date.now()}`;
      setQrUrl(cacheBusted);
      onUpdated({ ...store, duitnowQrUrl: res.duitnowQrUrl });
    } finally {
      setUploadingQr(false);
      e.target.value = '';
    }
  };

  const handleSeedDemo = async () => {
    setDemoBusy('seed');
    setDemoMessage(null);
    setConfirmClearDemo(false);
    try {
      const res = await adminApi.seedDemoData();
      const counts = await adminApi.getDemoStatus().catch(() => ({
        demoOrders: res.seededOrders,
        demoProducts: res.seededProducts,
      }));
      setDemoCounts(counts);
      setDemoMessage(
        `Seeded ${res.seededOrders} demo orders${
          res.seededProducts > 0 ? ` and ${res.seededProducts} demo products` : ''
        }. Check Orders & Analytics.`
      );
    } catch (err) {
      setDemoMessage(err instanceof Error ? err.message : 'Failed to seed demo data');
    } finally {
      setDemoBusy(null);
    }
  };

  const handleClearDemo = async () => {
    if (!confirmClearDemo) {
      setConfirmClearDemo(true);
      window.setTimeout(() => setConfirmClearDemo(false), 4000);
      return;
    }
    setDemoBusy('clear');
    setDemoMessage(null);
    setConfirmClearDemo(false);
    try {
      const res = await adminApi.clearDemoData();
      setDemoCounts({ demoOrders: 0, demoProducts: 0 });
      setDemoMessage(
        `Cleared ${res.clearedOrders} demo orders${
          res.clearedProducts > 0 ? ` and ${res.clearedProducts} demo products` : ''
        }. Real data is untouched.`
      );
    } catch (err) {
      setDemoMessage(err instanceof Error ? err.message : 'Failed to clear demo data');
    } finally {
      setDemoBusy(null);
    }
  };

  const activeFulfillmentCount =
    (pickupEnabled ? 1 : 0) + (postageEnabled ? 1 : 0) + (deliveryEnabled ? 1 : 0);

  const navItems: Array<{
    id: SettingsSection;
    label: string;
    meta?: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'general',
      label: 'General',
      meta: isOpen ? 'Open' : 'Closed',
      icon: <Store className="w-4 h-4" />,
    },
    {
      id: 'storefront',
      label: 'Storefront',
      icon: <Layout className="w-4 h-4" />,
    },
    {
      id: 'fulfillment',
      label: 'Fulfillment',
      meta: `${activeFulfillmentCount}/3`,
      icon: <Package className="w-4 h-4" />,
    },
    {
      id: 'payments',
      label: 'Payments',
      meta: qrUrl ? 'QR set' : undefined,
      icon: <QrCode className="w-4 h-4" />,
    },
    {
      id: 'data',
      label: 'Demo Data',
      icon: <Database className="w-4 h-4" />,
    },
  ];

  const inputCls =
    'w-full h-9 px-3 rounded-lg border border-[#D4D4D8] bg-white text-[12.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#18181B] transition-colors';

  return (
    <div className="space-y-4">
      {/* Compact Page Heading */}
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <h1 className="font-display text-[18px] font-bold tracking-tight text-[#18181B]">
            Settings
          </h1>
          <p className="text-[12px] text-[#71717A] mt-0.5">
            Manage store profile, checkout fulfillment, and payment methods.
          </p>
        </div>
      </div>

      {/* Mobile Horizontal Section Nav */}
      <nav
        aria-label="Settings sections"
        className="flex md:hidden items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 -mx-0.5 px-0.5"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`h-8 px-3 rounded-lg text-[12px] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#18181B] text-white font-semibold'
                  : 'bg-white border border-[#E4E4E7] text-[#52525B] font-medium hover:text-[#18181B]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Settings Split: Left Sticky Nav + Right Active Panel */}
      <div className="grid grid-cols-1 md:grid-cols-[210px_1fr] lg:grid-cols-[224px_1fr] gap-5 items-start">
        {/* Desktop Vertical Navigation Rail */}
        <aside className="hidden md:block sticky top-[68px]">
          <nav aria-label="Settings sections" className="space-y-0.5">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full h-9 px-3 rounded-lg text-[12.5px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white border border-[#E4E4E7] text-[#18181B] font-semibold shadow-2xs'
                      : 'border border-transparent text-[#52525B] font-medium hover:bg-white/70 hover:text-[#18181B]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={isActive ? 'text-[#18181B]' : 'text-[#71717A]'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.meta && (
                    <span className="text-[11px] font-medium text-[#A1A1AA] tabular-nums shrink-0">
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Active Panel */}
        <div className="min-w-0">
          {/* 1. GENERAL */}
          {activeSection === 'general' && (
            <form
              onSubmit={handleSaveGeneral}
              className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#E4E4E7]">
                <h2 className="font-display text-[15px] font-bold text-[#18181B]">
                  General Store Settings
                </h2>
                <p className="text-[12px] text-[#71717A] mt-0.5">
                  Store identity, live order acceptance, and visual storefront theme.
                </p>
              </div>

              <div className="divide-y divide-[#F4F4F5]">
                {/* Store Name */}
                <div className="p-5 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-2 sm:gap-4 items-center">
                  <div>
                    <label
                      htmlFor="store-name-input"
                      className="block text-[12.5px] font-semibold text-[#18181B]"
                    >
                      Store Name
                    </label>
                    <p className="text-[11.5px] text-[#71717A]">Shown on storefront &amp; receipts.</p>
                  </div>
                  <input
                    id="store-name-input"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`${inputCls} max-w-md`}
                  />
                </div>

                {/* Default Dashboard View */}
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-[#18181B]">
                      Default Dashboard View
                    </p>
                    <p className="text-[11.5px] text-[#71717A]">
                      Choose whether Orders or POS opens first when visiting the dashboard.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F4F4F5] shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setDefaultAdminTab('orders')}
                      className={`h-8 px-3 rounded-md text-[12px] font-semibold transition-all cursor-pointer ${
                        defaultAdminTab === 'orders'
                          ? 'bg-[#18181B] text-white shadow-xs'
                          : 'text-[#52525B] hover:text-[#18181B]'
                      }`}
                    >
                      Orders First
                    </button>
                    <button
                      type="button"
                      onClick={() => setDefaultAdminTab('pos')}
                      className={`h-8 px-3 rounded-md text-[12px] font-semibold transition-all cursor-pointer ${
                        defaultAdminTab === 'pos'
                          ? 'bg-[#18181B] text-white shadow-xs'
                          : 'text-[#52525B] hover:text-[#18181B]'
                      }`}
                    >
                      POS First
                    </button>
                  </div>
                </div>

                {/* Accepting Orders */}
                <div className="p-5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[12.5px] font-semibold text-[#18181B]">Accepting Orders</p>
                      <span
                        className={`text-[11px] font-semibold ${
                          isOpen ? 'text-emerald-700' : 'text-[#71717A]'
                        }`}
                      >
                        · {isOpen ? 'Open' : 'Closed'}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#71717A] mt-0.5">
                      Turn off to pause online checkout when your shop is closed.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={isOpen}
                    onChange={() => setIsOpen((v) => !v)}
                    label="Toggle accepting orders"
                  />
                </div>

                {/* Best Selling Section */}
                <div className="p-5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-[#18181B]">
                      Best Selling Section
                    </p>
                    <p className="text-[11.5px] text-[#71717A] mt-0.5">
                      Auto-highlight top-ordered products at the top of your storefront.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={showBestSelling}
                    onChange={() => setShowBestSelling((v) => !v)}
                    label="Toggle best selling section"
                  />
                </div>

                {/* Storefront Theme */}
                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#18181B]">Storefront Theme</p>
                    <p className="text-[11.5px] text-[#71717A] mt-0.5">
                      Choose the color palette applied to your customer-facing storefront.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {LIGHT_THEMES.map((t) => {
                      const selected = themeId === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setThemeId(t.id)}
                          className={`h-9 px-3 rounded-lg border text-[12px] flex items-center justify-between gap-2 cursor-pointer transition-all ${
                            selected
                              ? 'border-[#18181B] bg-[#FAFAFA] text-[#18181B] font-semibold ring-1 ring-[#18181B]'
                              : 'border-[#E4E4E7] bg-white text-[#52525B] font-medium hover:border-[#A1A1AA] hover:text-[#18181B]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: t.themeColor }}
                            />
                            <span className="truncate">{t.name}</span>
                          </span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#18181B] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Background Canvas Style */}
                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#18181B]">Background Canvas</p>
                    <p className="text-[11.5px] text-[#71717A] mt-0.5">
                      Soft neutral page backdrop while product cards and checkout stay crisp white.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BACKGROUND_THEMES.map((bg) => {
                      const selected = bgTheme === bg.id;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => setBgTheme(bg.id)}
                          className={`px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                            selected
                              ? 'border-[#18181B] bg-[#FAFAFA] text-[#18181B] ring-1 ring-[#18181B]'
                              : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#A1A1AA] hover:text-[#18181B]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-6 h-6 rounded-md border border-black/15 flex items-center justify-center shrink-0"
                              style={{ backgroundColor: bg.swatch }}
                            >
                              <span className="w-2.5 h-2.5 rounded-[3px] bg-white border border-black/10" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[12px] font-semibold leading-tight truncate">
                                {bg.name}
                              </span>
                              <span className="block text-[10.5px] text-[#71717A] leading-tight truncate mt-0.5">
                                {bg.hint}
                              </span>
                            </span>
                          </span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#18181B] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 bg-[#FAFAFA] border-t border-[#E4E4E7] flex items-center justify-between gap-3">
                <span className="text-[11.5px] text-[#71717A]">
                  {savedGeneral ? 'Changes saved to your live storefront.' : 'Changes apply immediately.'}
                </span>
                <button
                  type="submit"
                  disabled={savingGeneral}
                  className="h-8.5 px-4 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                >
                  {savingGeneral ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : savedGeneral ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : null}
                  <span>{savedGeneral ? 'Saved' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 2. STOREFRONT */}
          {activeSection === 'storefront' && (
            <form
              onSubmit={handleSaveHero}
              className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#E4E4E7] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-[15px] font-bold text-[#18181B]">
                    Storefront Profile &amp; Links
                  </h2>
                  <p className="text-[12px] text-[#71717A] mt-0.5">
                    Customize your hero cover banner, store tagline, and social profiles.
                  </p>
                </div>
                <a
                  href={`${getStorefrontHref()}?customize=1`}
                  className="h-8.5 px-3.5 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Layout className="w-3.5 h-3.5" />
                  <span>Open Visual Customizer</span>
                </a>
              </div>

              <div className="divide-y divide-[#F4F4F5]">
                {/* Live Store Notice (Today's Update) */}
                <div className="p-5 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <label
                        htmlFor="live-notice-input"
                        className="text-[12.5px] font-semibold text-[#18181B]"
                      >
                        Live Store Notice (Today&apos;s Update)
                      </label>
                      <p className="text-[11.5px] text-[#71717A] mt-0.5">
                        Pinned directly below your store profile so visitors know you&apos;re active today.
                      </p>
                    </div>
                    {liveNotice && (
                      <button
                        type="button"
                        onClick={() => setLiveNotice('')}
                        className="text-[11px] font-medium text-[#71717A] hover:text-[#18181B] cursor-pointer shrink-0"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    id="live-notice-input"
                    type="text"
                    maxLength={120}
                    value={liveNotice}
                    onChange={(e) => setLiveNotice(e.target.value)}
                    placeholder="e.g. Same-day dispatch before 3pm · Fresh batch ready at 4pm"
                    className={inputCls}
                  />
                </div>

                {/* Cover Image Banner */}
                <div className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[12.5px] font-semibold text-[#18181B]">Cover Banner (Optional)</p>
                      <p className="text-[11.5px] text-[#71717A]">
                        Recommended 1200×400 landscape photo. Looks great with or without a cover.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={heroFileRef}
                        type="file"
                        accept="image/*"
                        onChange={handleHeroImageUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingHero}
                        onClick={() => heroFileRef.current?.click()}
                        className="h-8 px-3 rounded-lg border border-[#D4D4D8] bg-white hover:bg-[#F4F4F5] text-[#18181B] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {uploadingHero ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{heroImageUrl ? 'Replace' : 'Upload Cover'}</span>
                      </button>
                      {heroImageUrl && (
                        <button
                          type="button"
                          disabled={uploadingHero}
                          onClick={handleRemoveHeroImage}
                          className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11.5px] font-semibold cursor-pointer disabled:opacity-60"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="w-full aspect-[3/1] max-h-[170px] rounded-xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] overflow-hidden flex items-center justify-center">
                    {heroImageUrl ? (
                      <img
                        src={heroImageUrl}
                        alt="Hero cover preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center text-[#A1A1AA]">
                        <ImageIcon className="w-6 h-6 mx-auto mb-1" />
                        <p className="text-[11.5px]">No cover banner uploaded</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bio / Tagline */}
                <div className="p-5 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="store-bio-input"
                      className="text-[12.5px] font-semibold text-[#18181B]"
                    >
                      Store Bio / Tagline
                    </label>
                    <span className="text-[11px] text-[#A1A1AA] tabular-nums">
                      {heroSubtitle.length}/160
                    </span>
                  </div>
                  <textarea
                    id="store-bio-input"
                    rows={2}
                    maxLength={160}
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    placeholder="e.g. Handmade linen apparel & thoughtful gifts · Ships nationwide daily."
                    className="w-full px-3 py-2 rounded-lg border border-[#D4D4D8] bg-white text-[12.5px] text-[#18181B] placeholder:text-[#A1A1AA] resize-none focus:outline-none focus:border-[#18181B]"
                  />
                </div>

                {/* Social & Custom Shortlinks */}
                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#18181B] flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-[#71717A]" />
                      Social &amp; Custom Links
                    </p>
                    <p className="text-[11.5px] text-[#71717A] mt-0.5">
                      Optional · enter @username or full URL.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                        Instagram
                      </label>
                      <input
                        type="text"
                        maxLength={200}
                        value={instagramUrl}
                        onChange={(e) => setInstagramUrl(e.target.value)}
                        placeholder="@yourshop"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                        Threads
                      </label>
                      <input
                        type="text"
                        maxLength={200}
                        value={threadsUrl}
                        onChange={(e) => setThreadsUrl(e.target.value)}
                        placeholder="@yourshop"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                        TikTok
                      </label>
                      <input
                        type="text"
                        maxLength={200}
                        value={tiktokUrl}
                        onChange={(e) => setTiktokUrl(e.target.value)}
                        placeholder="@yourshop"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                        Custom URL
                      </label>
                      <input
                        type="text"
                        maxLength={240}
                        value={customUrl}
                        onChange={(e) => setCustomUrl(e.target.value)}
                        placeholder="shopee.com.my/yourshop"
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 bg-[#FAFAFA] border-t border-[#E4E4E7] flex items-center justify-between gap-3">
                <span className="text-[11.5px] text-[#71717A]">
                  {savedHero ? 'Storefront profile updated.' : 'Shown at the top of your storefront.'}
                </span>
                <button
                  type="submit"
                  disabled={savingHero}
                  className="h-8.5 px-4 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                >
                  {savingHero ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : savedHero ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : null}
                  <span>{savedHero ? 'Saved' : 'Save Profile'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 3. FULFILLMENT (Self-Pickup + Postage + Local Delivery unified) */}
          {activeSection === 'fulfillment' && (
            <form
              onSubmit={handleSaveFulfillment}
              className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#E4E4E7] flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[15px] font-bold text-[#18181B]">
                    Fulfillment Methods
                  </h2>
                  <p className="text-[12px] text-[#71717A] mt-0.5">
                    Enable and configure how buyers receive orders at checkout.
                  </p>
                </div>
                <span className="text-[11.5px] font-medium text-[#71717A] tabular-nums shrink-0">
                  {activeFulfillmentCount} of 3 active
                </span>
              </div>

              <div className="divide-y divide-[#E4E4E7]">
                {/* A. Self-Pickup */}
                <div className="p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Store className="w-4 h-4 text-[#52525B] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#18181B]">Self-Pickup</p>
                        <p className="text-[11.5px] text-[#71717A]">
                          Let customers collect orders from your address. Turn off if online-only.
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={pickupEnabled}
                      onChange={() => setPickupEnabled((v) => !v)}
                      label="Toggle self-pickup"
                    />
                  </div>

                  {pickupEnabled && (
                    <div className="pl-0 sm:pl-6.5 space-y-3 pt-1">
                      <div>
                        <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                          Pickup Address (shown to buyer at checkout)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={pickupAddress}
                            onChange={(e) => setPickupAddress(e.target.value)}
                            placeholder="No 12, Jalan Bukit Bintang, 55100 Kuala Lumpur"
                            className={`${inputCls} flex-1`}
                          />
                          <button
                            type="button"
                            disabled={geocoding}
                            onClick={handleLookupPickup}
                            title="Pin on map for Google Maps link"
                            className="h-9 px-3 rounded-lg border border-[#D4D4D8] bg-[#FAFAFA] hover:bg-[#F4F4F5] text-[#18181B] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                          >
                            {geocoding ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Search className="w-3.5 h-3.5" />
                            )}
                            <span>Pin</span>
                          </button>
                        </div>
                        {pickupLat && pickupLng && (
                          <p className="text-[11px] text-emerald-700 mt-1 tabular-nums">
                            Map pin saved ({pickupLat}, {pickupLng}) — buyers get a 1-tap Google Maps link.
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                            Pickup Hours / Instructions (optional)
                          </label>
                          <input
                            type="text"
                            maxLength={240}
                            value={pickupInstructions}
                            onChange={(e) => setPickupInstructions(e.target.value)}
                            placeholder="e.g. Mon–Sat 10am–6pm · WhatsApp before coming"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                            Store WhatsApp / Phone
                          </label>
                          <input
                            type="tel"
                            value={pickupPhone}
                            onChange={(e) => setPickupPhone(e.target.value)}
                            placeholder="+60123456789"
                            className={inputCls}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* B. Shipping / Postage */}
                <div className="p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Package className="w-4 h-4 text-[#52525B] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#18181B]">
                          Shipping / Postage (Courier)
                        </p>
                        <p className="text-[11.5px] text-[#71717A]">
                          Nationwide courier rates. West/East MY is auto-detected from buyer&apos;s state.
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={postageEnabled}
                      onChange={() => setPostageEnabled((v) => !v)}
                      label="Toggle postage shipping"
                    />
                  </div>

                  {postageEnabled && (
                    <div className="pl-0 sm:pl-6.5 space-y-3 pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                            West MY ({store.currency})
                          </label>
                          <input
                            type="number"
                            step="0.50"
                            min="0"
                            value={postageWestStr}
                            onChange={(e) => setPostageWestStr(e.target.value)}
                            className={`${inputCls} tabular-nums`}
                          />
                        </div>
                        <div>
                          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                            East MY ({store.currency})
                          </label>
                          <input
                            type="number"
                            step="0.50"
                            min="0"
                            value={postageEastStr}
                            onChange={(e) => setPostageEastStr(e.target.value)}
                            className={`${inputCls} tabular-nums`}
                          />
                        </div>
                        <div>
                          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                            Free Shipping Above ({store.currency})
                          </label>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            value={freePostageStr}
                            onChange={(e) => setFreePostageStr(e.target.value)}
                            placeholder="Optional"
                            className={`${inputCls} tabular-nums`}
                          />
                        </div>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => setShowWeightRates((v) => !v)}
                          className="text-[11.5px] font-semibold text-[#18181B] hover:underline cursor-pointer"
                        >
                          {showWeightRates
                            ? 'Hide weight-based extra rates'
                            : '+ Add weight-based extra rate per kg'}
                        </button>
                        {showWeightRates && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2.5 p-3 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7]">
                            <div>
                              <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                                West MY extra / kg ({store.currency})
                              </label>
                              <input
                                type="number"
                                step="0.50"
                                min="0"
                                value={postageWestPerKgStr}
                                onChange={(e) => setPostageWestPerKgStr(e.target.value)}
                                className={`${inputCls} tabular-nums`}
                              />
                            </div>
                            <div>
                              <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                                East MY extra / kg ({store.currency})
                              </label>
                              <input
                                type="number"
                                step="0.50"
                                min="0"
                                value={postageEastPerKgStr}
                                onChange={(e) => setPostageEastPerKgStr(e.target.value)}
                                className={`${inputCls} tabular-nums`}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* C. Local Delivery */}
                <div className="p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Bike className="w-4 h-4 text-[#52525B] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#18181B]">Local Delivery</p>
                        <p className="text-[11.5px] text-[#71717A]">
                          Same-day or local area delivery — self-delivered or via runner.
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={deliveryEnabled}
                      onChange={() => setDeliveryEnabled((v) => !v)}
                      label="Toggle local delivery"
                    />
                  </div>

                  {deliveryEnabled && (
                    <div className="pl-0 sm:pl-6.5 space-y-3.5 pt-1">
                      <div>
                        <label className="block text-[11.5px] font-medium text-[#52525B] mb-1.5">
                          Delivery Method
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {(
                            [
                              {
                                id: 'self',
                                title: 'I Deliver Myself',
                                desc: 'Flat fee or free local delivery',
                              },
                              {
                                id: 'runner_manual',
                                title: 'Book Runner Manually',
                                desc: 'GrabExpress / Lalamove via WhatsApp',
                              },
                              {
                                id: 'lalamove',
                                title: 'Lalamove Auto-Quote',
                                desc: 'Live rider fee via Partner API',
                              },
                            ] as const
                          ).map((opt) => {
                            const selected = deliveryMode === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setDeliveryMode(opt.id)}
                                className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                                  selected
                                    ? 'border-[#18181B] bg-[#FAFAFA] ring-1 ring-[#18181B]'
                                    : 'border-[#E4E4E7] bg-white hover:border-[#A1A1AA]'
                                }`}
                              >
                                <span className="block text-[12px] font-bold text-[#18181B]">
                                  {opt.title}
                                </span>
                                <span className="block text-[11px] text-[#71717A] mt-0.5">
                                  {opt.desc}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {deliveryMode === 'self' && (
                          <div>
                            <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                              Delivery Flat Fee ({store.currency})
                            </label>
                            <input
                              type="number"
                              step="0.50"
                              min="0"
                              value={selfDeliveryFeeStr}
                              onChange={(e) => setSelfDeliveryFeeStr(e.target.value)}
                              placeholder="5.00 (0 for free)"
                              className={`${inputCls} tabular-nums`}
                            />
                          </div>
                        )}

                        <div className={deliveryMode === 'self' ? '' : 'sm:col-span-2'}>
                          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">
                            Coverage Area Note (optional)
                          </label>
                          <input
                            type="text"
                            maxLength={160}
                            value={deliveryAreaNote}
                            onChange={(e) => setDeliveryAreaNote(e.target.value)}
                            placeholder="e.g. Shah Alam, Subang & PJ only"
                            className={inputCls}
                          />
                        </div>
                      </div>

                      {deliveryMode === 'runner_manual' && (
                        <p className="text-[11.5px] text-[#52525B] bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2">
                          Buyers enter their delivery address at checkout and are informed that you will arrange a runner (GrabExpress / Lalamove) and confirm the rider fee via WhatsApp.
                        </p>
                      )}

                      {deliveryMode === 'lalamove' && (
                        <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] space-y-3">
                          <span className="text-[12px] font-semibold text-[#18181B] flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#52525B]" />
                            Lalamove Partner API Credentials
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                                Environment
                              </label>
                              <select
                                value={lalamoveEnv}
                                onChange={(e) =>
                                  setLalamoveEnv(e.target.value as 'sandbox' | 'production')
                                }
                                className={inputCls}
                              >
                                <option value="sandbox">Sandbox (Testing)</option>
                                <option value="production">Production (Live)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                                Vehicle Type
                              </label>
                              <select
                                value={lalamoveServiceType}
                                onChange={(e) => setLalamoveServiceType(e.target.value)}
                                className={inputCls}
                              >
                                <option value="MOTORCYCLE">Motorcycle</option>
                                <option value="CAR">Car</option>
                                <option value="VAN">Van</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                                API Key
                              </label>
                              <input
                                type="text"
                                value={lalamoveApiKey}
                                onChange={(e) => setLalamoveApiKey(e.target.value)}
                                placeholder="pk_test_..."
                                className={`${inputCls} font-mono text-[12px]`}
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                                API Secret{' '}
                                {hasLalamoveSecret && (
                                  <span className="text-emerald-700 font-semibold">(saved)</span>
                                )}
                              </label>
                              <input
                                type="password"
                                value={lalamoveApiSecret}
                                onChange={(e) => setLalamoveApiSecret(e.target.value)}
                                placeholder={
                                  hasLalamoveSecret ? '•••••••• (unchanged)' : 'sk_test_...'
                                }
                                className={`${inputCls} font-mono text-[12px]`}
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-[#71717A] font-mono break-all">
                            Webhook: {window.location.origin}/api/webhooks/lalamove
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 py-3 bg-[#FAFAFA] border-t border-[#E4E4E7] flex items-center justify-between gap-3">
                <span className="text-[11.5px] text-[#71717A]">
                  {savedFulfillment
                    ? 'All fulfillment settings saved.'
                    : 'Saves Pickup, Postage, and Delivery together.'}
                </span>
                <button
                  type="submit"
                  disabled={savingFulfillment}
                  className="h-8.5 px-4 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                >
                  {savingFulfillment ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : savedFulfillment ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : null}
                  <span>{savedFulfillment ? 'Saved' : 'Save Fulfillment'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 4. PAYMENTS (DuitNow Label + QR unified) */}
          {activeSection === 'payments' && (
            <form
              onSubmit={handleSavePayments}
              className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#E4E4E7]">
                <h2 className="font-display text-[15px] font-bold text-[#18181B]">
                  DuitNow QR Payments
                </h2>
                <p className="text-[12px] text-[#71717A] mt-0.5">
                  Shown to customers who select DuitNow QR at checkout. Stored securely in Cloudflare R2.
                </p>
              </div>

              <div className="p-5 grid grid-cols-1 sm:grid-cols-[1fr_230px] gap-5 items-start">
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="duitnow-label-input"
                      className="block text-[12.5px] font-semibold text-[#18181B] mb-1"
                    >
                      Account Label
                    </label>
                    <input
                      id="duitnow-label-input"
                      type="text"
                      value={duitnowLabel}
                      onChange={(e) => setDuitnowLabel(e.target.value)}
                      placeholder="e.g. Blee.my Store Sdn Bhd"
                      className={inputCls}
                    />
                    <p className="text-[11.5px] text-[#71717A] mt-1.5">
                      Displayed under your QR code so buyers can confirm the recipient name before transferring.
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] p-3 text-[11.5px] text-[#52525B] space-y-1">
                    <p className="font-semibold text-[#18181B]">How DuitNow verification works</p>
                    <p>
                      Buyers scan your QR, upload their payment slip at checkout, and the receipt appears inside your Orders ticket for 1-tap verification.
                    </p>
                  </div>

                  {/* Optional Partial Payments / Deposits Toggle */}
                  <div className="rounded-xl border border-[#E4E4E7] p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-[#18181B]">
                        Allow Partial Payments / Deposits
                      </p>
                      <p className="text-[11.5px] text-[#71717A] mt-0.5">
                        Enable recording deposits and balance due on manual/POS orders and receipt verification.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={partialPaymentEnabled}
                      onChange={() => setPartialPaymentEnabled((v) => !v)}
                      label="Allow partial payments and deposits"
                    />
                  </div>
                </div>

                {/* QR Upload & Preview Box */}
                <div className="space-y-2.5">
                  <div className="aspect-square w-full rounded-xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] flex items-center justify-center p-3">
                    {qrUrl ? (
                      <img
                        src={qrUrl}
                        alt="Store DuitNow QR"
                        className="max-h-full max-w-full object-contain rounded-lg bg-white p-1.5 border border-[#E4E4E7]"
                      />
                    ) : (
                      <div className="text-center text-[#A1A1AA]">
                        <QrCode className="w-8 h-8 mx-auto mb-1.5 opacity-60" />
                        <p className="text-[11.5px]">No QR uploaded</p>
                      </div>
                    )}
                  </div>

                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleQrUpload}
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={uploadingQr}
                    onClick={() => fileRef.current?.click()}
                    className="w-full h-8.5 rounded-lg border border-[#D4D4D8] bg-white hover:bg-[#F4F4F5] text-[#18181B] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {uploadingQr ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {uploadingQr ? 'Uploading...' : qrUrl ? 'Replace QR' : 'Upload DuitNow QR'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="px-5 py-3 bg-[#FAFAFA] border-t border-[#E4E4E7] flex items-center justify-between gap-3">
                <span className="text-[11.5px] text-[#71717A]">
                  {savedPayments ? 'Payment settings saved.' : 'QR uploads save automatically.'}
                </span>
                <button
                  type="submit"
                  disabled={savingPayments}
                  className="h-8.5 px-4 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                >
                  {savingPayments ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : savedPayments ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : null}
                  <span>{savedPayments ? 'Saved' : 'Save Payments'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 5. DEMO DATA */}
          {activeSection === 'data' && (
            <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4E4E7] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[15px] font-bold text-[#18181B]">Demo Data</h2>
                  <p className="text-[12px] text-[#71717A] mt-0.5">
                    Populate 14 days of realistic sample orders to preview Orders and Analytics.
                  </p>
                </div>
                <span className="text-[11.5px] font-semibold text-[#52525B] tabular-nums">
                  {demoCounts.demoOrders > 0 || demoCounts.demoProducts > 0
                    ? `${demoCounts.demoOrders} demo orders${
                        demoCounts.demoProducts > 0
                          ? ` · ${demoCounts.demoProducts} demo products`
                          : ''
                      }`
                    : 'No demo data'}
                </span>
              </div>

              <div className="p-5 space-y-3">
                <p className="text-[12px] text-[#52525B] leading-relaxed">
                  Includes sample Postage, Delivery, Self-Pickup, and POS orders with profit margins. Clearing demo data only removes tagged demo records and never touches your real store orders or products.
                </p>

                {demoMessage && (
                  <p className="text-[12px] font-medium text-[#18181B] bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2">
                    {demoMessage}
                  </p>
                )}
              </div>

              <div className="px-5 py-3 bg-[#FAFAFA] border-t border-[#E4E4E7] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={
                    demoBusy !== null ||
                    (demoCounts.demoOrders === 0 && demoCounts.demoProducts === 0)
                  }
                  onClick={handleClearDemo}
                  className={`h-8.5 px-3.5 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                    confirmClearDemo
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
                  }`}
                >
                  {demoBusy === 'clear' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {demoBusy === 'clear'
                      ? 'Clearing...'
                      : confirmClearDemo
                      ? 'Click Again to Clear'
                      : 'Clear Demo Data'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={demoBusy !== null}
                  onClick={handleSeedDemo}
                  className="h-8.5 px-4 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {demoBusy === 'seed' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Database className="w-3.5 h-3.5" />
                  )}
                  <span>{demoBusy === 'seed' ? 'Seeding...' : 'Seed Demo Data'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
