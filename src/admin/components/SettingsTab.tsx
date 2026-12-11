import React, { useEffect, useRef, useState } from 'react';
import { Bike, Check, Database, Image as ImageIcon, Layout, Link2, Loader2, MapPin, Package, QrCode, Search, Store, Trash2, Upload } from 'lucide-react';
import { LIGHT_THEMES } from '../../data/themes';
import { geocodeAddressApi } from '../../lib/api';
import type { StoreInfo } from '../../types/menu';
import { adminApi } from '../adminApi';

interface SettingsTabProps {
  store: StoreInfo;
  onUpdated: (next: StoreInfo) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({ store, onUpdated }) => {
  const [name, setName] = useState(store.name);
  const [themeId, setThemeId] = useState(store.themeId);
  const [isOpen, setIsOpen] = useState(store.isOpen);
  const [showBestSelling, setShowBestSelling] = useState(store.showBestSelling ?? true);
  const [duitnowLabel, setDuitnowLabel] = useState(store.duitnowLabel ?? '');
  const [qrUrl, setQrUrl] = useState<string | null>(store.duitnowQrUrl);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Storefront Profile Hero settings (cover image + tagline + social links)
  const [heroSubtitle, setHeroSubtitle] = useState(store.heroSubtitle ?? '');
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
  const [savingPickup, setSavingPickup] = useState(false);
  const [savedPickup, setSavedPickup] = useState(false);

  const [deliveryEnabled, setDeliveryEnabled] = useState(Boolean(store.deliveryEnabled));
  const [deliveryMode, setDeliveryMode] = useState<'self' | 'runner_manual' | 'lalamove'>(
    store.deliveryMode ?? (store.lalamoveEnabled ? 'lalamove' : 'self')
  );
  const [deliveryAreaNote, setDeliveryAreaNote] = useState(store.deliveryAreaNote ?? '');
  const [selfDeliveryFeeStr, setSelfDeliveryFeeStr] = useState(
    ((store.selfDeliveryFeeSen ?? 0) / 100).toFixed(2)
  );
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
  const [savingPostage, setSavingPostage] = useState(false);
  const [savedPostage, setSavedPostage] = useState(false);
  const [pickupAddress, setPickupAddress] = useState(store.pickupAddress ?? '');
  const [pickupLat, setPickupLat] = useState(store.pickupLat ?? '');
  const [pickupLng, setPickupLng] = useState(store.pickupLng ?? '');
  const [pickupPhone, setPickupPhone] = useState(store.pickupPhone ?? '');
  const [lalamoveEnv, setLalamoveEnv] = useState<'sandbox' | 'production'>('sandbox');
  const [lalamoveServiceType, setLalamoveServiceType] = useState('MOTORCYCLE');
  const [lalamoveApiKey, setLalamoveApiKey] = useState('');
  const [lalamoveApiSecret, setLalamoveApiSecret] = useState('');
  const [hasLalamoveSecret, setHasLalamoveSecret] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [savingDelivery, setSavingDelivery] = useState(false);
  const [savedDelivery, setSavedDelivery] = useState(false);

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
        setShowBestSelling(s.showBestSelling ?? true);
        setPickupEnabled(s.pickupEnabled ?? true);
        setHeroSubtitle(s.heroSubtitle ?? '');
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

  const handleSavePostage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPostage(true);
    setSavedPostage(false);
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

      await adminApi.updateSettings({
        postageEnabled,
        postageWestSen,
        postageEastSen,
        postageWestPerKgSen,
        postageEastPerKgSen,
        freePostageMinSen,
      });
      onUpdated({
        ...store,
        postageEnabled,
        postageWestSen,
        postageEastSen,
        postageWestPerKgSen,
        postageEastPerKgSen,
        freePostageMinSen,
      });
      setSavedPostage(true);
      window.setTimeout(() => setSavedPostage(false), 2000);
    } finally {
      setSavingPostage(false);
    }
  };

  const handleSavePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPickup(true);
    setSavedPickup(false);
    try {
      await adminApi.updateSettings({
        pickupEnabled,
        pickupAddress: pickupAddress.trim() || null,
        pickupLat: pickupLat.trim() || null,
        pickupLng: pickupLng.trim() || null,
        pickupPhone: pickupPhone.trim() || null,
        pickupInstructions: pickupInstructions.trim() || null,
      });
      onUpdated({
        ...store,
        pickupEnabled,
        pickupAddress: pickupAddress.trim() || null,
        pickupLat: pickupLat.trim() || null,
        pickupLng: pickupLng.trim() || null,
        pickupPhone: pickupPhone.trim() || null,
        pickupInstructions: pickupInstructions.trim() || null,
      });
      setSavedPickup(true);
      window.setTimeout(() => setSavedPickup(false), 2000);
    } finally {
      setSavingPickup(false);
    }
  };

  const handleSaveDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDelivery(true);
    setSavedDelivery(false);
    try {
      const selfDeliveryFeeSen = Math.max(
        0,
        Math.round((parseFloat(selfDeliveryFeeStr) || 0) * 100)
      );
      const lalamoveEnabled = deliveryMode === 'lalamove';
      await adminApi.updateSettings({
        deliveryEnabled,
        deliveryMode,
        deliveryAreaNote: deliveryAreaNote.trim() || null,
        selfDeliveryFeeSen,
        pickupAddress: pickupAddress.trim() || null,
        pickupLat: pickupLat.trim() || null,
        pickupLng: pickupLng.trim() || null,
        pickupPhone: pickupPhone.trim() || null,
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
        deliveryEnabled,
        deliveryMode,
        deliveryAreaNote: deliveryAreaNote.trim() || null,
        selfDeliveryFeeSen,
        lalamoveEnabled,
      });
      setSavedDelivery(true);
      window.setTimeout(() => setSavedDelivery(false), 2000);
    } finally {
      setSavingDelivery(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await adminApi.updateSettings({
        name,
        themeId,
        isOpen,
        showBestSelling,
        duitnowLabel: duitnowLabel.trim() || null,
      });
      onUpdated({
        ...store,
        name,
        themeId,
        isOpen,
        showBestSelling,
        duitnowLabel: duitnowLabel.trim() || null,
        duitnowQrUrl: qrUrl,
      });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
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
        }. Check Orders & Analytics!`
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
        }. Your real data is untouched.`
      );
    } catch (err) {
      setDemoMessage(err instanceof Error ? err.message : 'Failed to clear demo data');
    } finally {
      setDemoBusy(null);
    }
  };

  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHero(true);
    setSavedHero(false);
    try {
      const nextSub = heroSubtitle.trim() || null;
      const nextIg = instagramUrl.trim() || null;
      const nextThreads = threadsUrl.trim() || null;
      const nextTiktok = tiktokUrl.trim() || null;
      const nextCustom = customUrl.trim() || null;
      await adminApi.updateSettings({
        heroStyle: 'classic',
        heroSubtitle: nextSub,
        instagramUrl: nextIg,
        threadsUrl: nextThreads,
        tiktokUrl: nextTiktok,
        customUrl: nextCustom,
      });
      onUpdated({
        ...store,
        heroStyle: 'classic',
        heroSubtitle: nextSub,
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-[#E4E4E7] p-5 space-y-4"
      >
        <h2 className="font-display text-[16px] font-bold text-[#18181B]">Store Settings</h2>

        <div>
          <label className="block text-[12px] font-medium text-[#52525B] mb-1">Store Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[13px]"
          />
        </div>

        <div className="flex items-center justify-between py-2 border-y border-[#F4F4F5]">
          <div>
            <p className="text-[13px] font-semibold text-[#18181B]">Accepting Orders</p>
            <p className="text-[11.5px] text-[#71717A]">
              Pause ordering when store is closed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className={`h-8 px-3.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
              isOpen ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-700'
            }`}
          >
            {isOpen ? 'Open' : 'Closed'}
          </button>
        </div>

        <div className="flex items-center justify-between py-2 border-b border-[#F4F4F5]">
          <div>
            <p className="text-[13px] font-semibold text-[#18181B]">Best Selling Section</p>
            <p className="text-[11.5px] text-[#71717A]">
              Auto-highlight top-ordered products at the top of your store &amp; nav rail.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBestSelling((v) => !v)}
            className={`h-8 px-3.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors shrink-0 ${
              showBestSelling ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-700'
            }`}
          >
            {showBestSelling ? 'On' : 'Off'}
          </button>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-[#52525B] mb-2">
            Storefront Theme
          </label>
          <div className="grid grid-cols-2 gap-2">
            {LIGHT_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`h-10 px-3 rounded-xl border text-[12px] font-medium flex items-center gap-2 cursor-pointer transition-all ${
                  themeId === t.id
                    ? 'border-[#18181B] bg-[#ECFDF5] text-[#18181B] font-semibold'
                    : 'border-[#E4E4E7] text-[#52525B] hover:bg-[#F4F4F5]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: t.themeColor }}
                />
                <span className="truncate">{t.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-[#52525B] mb-1">
            DuitNow Account Label
          </label>
          <input
            type="text"
            value={duitnowLabel}
            onChange={(e) => setDuitnowLabel(e.target.value)}
            placeholder="e.g. Blee.my Store Sdn Bhd"
            className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[13px]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-10 px-5 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[13px] font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : saved ? (
            <Check className="w-4 h-4" />
          ) : null}
          <span>{saved ? 'Saved!' : 'Save Changes'}</span>
        </button>
      </form>

      {/* DuitNow QR Upload Card */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 flex flex-col justify-between">
        <div>
          <h2 className="font-display text-[16px] font-bold text-[#18181B] flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#18181B]" />
            DuitNow QR Code
          </h2>
          <p className="text-[12px] text-[#71717A] mt-1">
            Shown to customers who choose DuitNow QR at checkout. Stored securely in Cloudflare R2.
          </p>

          <div className="mt-4 flex items-center justify-center rounded-2xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] min-h-[220px] p-4">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="Store DuitNow QR"
                className="max-h-[200px] object-contain rounded-lg bg-white p-1 border border-[#E4E4E7]"
              />
            ) : (
              <div className="text-center text-[#71717A]">
                <QrCode className="w-9 h-9 mx-auto mb-2 opacity-40" />
                <p className="text-[12px]">No DuitNow QR uploaded yet</p>
              </div>
            )}
          </div>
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
          className="mt-4 w-full h-10 rounded-xl border border-[#D4D4D8] bg-white hover:bg-[#F4F4F5] text-[#18181B] text-[12.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {uploadingQr ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>{uploadingQr ? 'Uploading...' : qrUrl ? 'Replace DuitNow QR' : 'Upload DuitNow QR'}</span>
        </button>
      </div>

      {/* 0. Storefront Profile Cover & Social Links Card */}
      <form
        onSubmit={handleSaveHero}
        className="lg:col-span-2 bg-white rounded-2xl border border-[#E4E4E7] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F4F4F5]">
          <div>
            <h2 className="font-display text-[16px] font-bold text-[#18181B] flex items-center gap-2">
              <Layout className="w-4 h-4 text-[#18181B]" />
              Storefront Profile &amp; Social Links
            </h2>
            <p className="text-[12px] text-[#71717A] mt-0.5">
              Customize your cover banner, bio, and social shortlinks shown on your storefront profile.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1">
              Store Bio / Tagline (optional)
            </label>
            <textarea
              rows={3}
              maxLength={160}
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              placeholder="e.g. Handmade linen apparel & thoughtful gifts · Ships nationwide daily."
              className="w-full p-3 rounded-xl border border-[#D4D4D8] text-[12.5px] resize-none focus:outline-none focus:border-[#18181B]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1">
              Cover Image (optional · recommended 1200×400)
            </label>
            <div className="rounded-xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] p-2.5 flex items-center gap-3">
              <div className="w-24 h-16 rounded-lg bg-white border border-[#E4E4E7] overflow-hidden flex items-center justify-center shrink-0">
                {heroImageUrl ? (
                  <img
                    src={heroImageUrl}
                    alt="Hero cover preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-5 h-5 text-[#A1A1AA]" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <input
                  ref={heroFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleHeroImageUpload}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-1.5">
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
                    <span>{heroImageUrl ? 'Replace Cover' : 'Upload Cover'}</span>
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
                <p className="text-[11px] text-[#71717A]">
                  Displayed as your top profile cover banner.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Social & Custom Shortlinks */}
        <div className="pt-2 border-t border-[#F4F4F5] space-y-2.5">
          <span className="text-[12px] font-semibold text-[#18181B] flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#059669]" />
            Social &amp; Custom Links (optional · enter @username or full URL)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                Instagram
              </label>
              <input
                type="text"
                maxLength={200}
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="@yourshop"
                className="w-full h-9 px-3 rounded-xl border border-[#D4D4D8] text-[12px] focus:outline-none focus:border-[#18181B]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                Threads
              </label>
              <input
                type="text"
                maxLength={200}
                value={threadsUrl}
                onChange={(e) => setThreadsUrl(e.target.value)}
                placeholder="@yourshop"
                className="w-full h-9 px-3 rounded-xl border border-[#D4D4D8] text-[12px] focus:outline-none focus:border-[#18181B]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                TikTok
              </label>
              <input
                type="text"
                maxLength={200}
                value={tiktokUrl}
                onChange={(e) => setTiktokUrl(e.target.value)}
                placeholder="@yourshop"
                className="w-full h-9 px-3 rounded-xl border border-[#D4D4D8] text-[12px] focus:outline-none focus:border-[#18181B]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                Custom URL
              </label>
              <input
                type="text"
                maxLength={240}
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="shopee.com.my/yourshop"
                className="w-full h-9 px-3 rounded-xl border border-[#D4D4D8] text-[12px] focus:outline-none focus:border-[#18181B]"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[#F4F4F5]">
          <button
            type="submit"
            disabled={savingHero}
            className="h-9 px-4 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {savingHero ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedHero ? (
              <Check className="w-3.5 h-3.5" />
            ) : null}
            <span>{savedHero ? 'Profile Saved' : 'Save Profile'}</span>
          </button>
        </div>
      </form>

      {/* 1. Self-Pickup Settings Card */}
      <form
        onSubmit={handleSavePickup}
        className="lg:col-span-2 bg-white rounded-2xl border border-[#E4E4E7] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[16px] font-bold text-[#18181B] flex items-center gap-2">
              <Store className="w-4 h-4 text-[#18181B]" />
              Self-Pickup
            </h2>
            <p className="text-[12px] text-[#71717A] mt-0.5">
              Let customers collect orders from your address. Turn off if you are online-only.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickupEnabled((v) => !v)}
            className={`h-8 px-3.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
              pickupEnabled ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-700'
            }`}
          >
            {pickupEnabled ? 'Pickup Enabled' : 'Pickup Off'}
          </button>
        </div>

        {pickupEnabled && (
          <div className="pt-3 border-t border-[#F4F4F5] space-y-3">
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">
                Pickup Address (shown to buyer at checkout)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="No 12, Jalan Bukit Bintang, 55100 Kuala Lumpur"
                  className="flex-1 h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px]"
                />
                <button
                  type="button"
                  disabled={geocoding}
                  onClick={handleLookupPickup}
                  title="Pin on map for Google Maps link"
                  className="h-10 px-3 rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] hover:bg-[#ECFDF5] text-[#18181B] text-[12px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {geocoding ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  Pin
                </button>
              </div>
              {pickupLat && pickupLng && (
                <p className="text-[11px] text-emerald-700 mt-1">
                  Map pin saved ({pickupLat}, {pickupLng}) — buyers get a 1-tap Google Maps link.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1">
                  Pickup Hours / Instructions (optional)
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={pickupInstructions}
                  onChange={(e) => setPickupInstructions(e.target.value)}
                  placeholder="e.g. Mon–Sat 10am–6pm · WhatsApp before coming"
                  className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1">
                  Store WhatsApp / Phone
                </label>
                <input
                  type="tel"
                  value={pickupPhone}
                  onChange={(e) => setPickupPhone(e.target.value)}
                  placeholder="+60123456789"
                  className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px]"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-[#F4F4F5]">
          <button
            type="submit"
            disabled={savingPickup}
            className="h-9 px-4 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {savingPickup ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedPickup ? (
              <Check className="w-3.5 h-3.5" />
            ) : null}
            <span>{savedPickup ? 'Pickup Saved' : 'Save Pickup'}</span>
          </button>
        </div>
      </form>

      {/* 2. Shipping / Postage Settings Card */}
      <form
        onSubmit={handleSavePostage}
        className="lg:col-span-2 bg-white rounded-2xl border border-[#E4E4E7] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[16px] font-bold text-[#18181B] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#18181B]" />
              Shipping / Postage (Courier)
            </h2>
            <p className="text-[12px] text-[#71717A] mt-0.5">
              Nationwide courier shipping. West/East MY is auto-detected from the buyer&apos;s state.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPostageEnabled((v) => !v)}
            className={`h-8 px-3.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
              postageEnabled ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-700'
            }`}
          >
            {postageEnabled ? 'Postage Enabled' : 'Postage Off'}
          </button>
        </div>

        {postageEnabled && (
          <div className="pt-3 border-t border-[#F4F4F5] space-y-3">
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
                  className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[13px] tabular-nums"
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
                  className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[13px] tabular-nums"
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
                  className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[13px] tabular-nums"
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
                  : '+ Add weight-based extra rate per kg (optional)'}
              </button>
              {showWeightRates && (
                <div className="grid grid-cols-2 gap-3 mt-2.5 p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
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
                      className="w-full h-9 px-3 rounded-xl border border-[#D4D4D8] bg-white text-[12.5px] tabular-nums"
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
                      className="w-full h-9 px-3 rounded-xl border border-[#D4D4D8] bg-white text-[12.5px] tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-[#F4F4F5]">
          <button
            type="submit"
            disabled={savingPostage}
            className="h-9 px-4 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {savingPostage ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedPostage ? (
              <Check className="w-3.5 h-3.5" />
            ) : null}
            <span>{savedPostage ? 'Postage Saved' : 'Save Postage'}</span>
          </button>
        </div>
      </form>

      {/* 3. Local Delivery Settings Card */}
      <form
        onSubmit={handleSaveDelivery}
        className="lg:col-span-2 bg-white rounded-2xl border border-[#E4E4E7] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[16px] font-bold text-[#18181B] flex items-center gap-2">
              <Bike className="w-4 h-4 text-[#18181B]" />
              Local Delivery
            </h2>
            <p className="text-[12px] text-[#71717A] mt-0.5">
              Same-day or local area delivery — either delivered by you or via a runner.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeliveryEnabled((v) => !v)}
            className={`h-8 px-3.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
              deliveryEnabled ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-700'
            }`}
          >
            {deliveryEnabled ? 'Delivery Enabled' : 'Delivery Off'}
          </button>
        </div>

        {deliveryEnabled && (
          <div className="pt-3 border-t border-[#F4F4F5] space-y-3.5">
            {/* Simple 3-Mode Delivery Selector */}
            <div>
              <label className="block text-[11.5px] font-medium text-[#52525B] mb-1.5">
                How do you deliver?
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
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeliveryMode(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      deliveryMode === opt.id
                        ? 'border-[#18181B] bg-[#ECFDF5]/60'
                        : 'border-[#E4E4E7] bg-white hover:border-[#C5D2CA]'
                    }`}
                  >
                    <span className="block text-[12.5px] font-bold text-[#18181B]">
                      {opt.title}
                    </span>
                    <span className="block text-[11px] text-[#52525B] mt-0.5">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Mode-Specific Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {deliveryMode === 'self' && (
                <div>
                  <label className="block text-[12px] font-medium text-[#52525B] mb-1">
                    Delivery Flat Fee ({store.currency})
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    value={selfDeliveryFeeStr}
                    onChange={(e) => setSelfDeliveryFeeStr(e.target.value)}
                    placeholder="5.00 (0 for free)"
                    className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px] tabular-nums"
                  />
                </div>
              )}

              <div className={deliveryMode === 'self' ? '' : 'sm:col-span-2'}>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1">
                  Coverage Area Note (optional)
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={deliveryAreaNote}
                  onChange={(e) => setDeliveryAreaNote(e.target.value)}
                  placeholder="e.g. Shah Alam, Subang & PJ only"
                  className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px]"
                />
              </div>
            </div>

            {deliveryMode === 'runner_manual' && (
              <p className="text-[12px] text-[#52525B] bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl px-3.5 py-2.5">
                Buyers enter their delivery address at checkout and see that a runner (GrabExpress / Lalamove) will be booked by you, with the rider fee confirmed via WhatsApp.
              </p>
            )}

            {deliveryMode === 'lalamove' && (
              <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] space-y-3">
                <span className="text-[12px] font-semibold text-[#18181B] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#18181B]" />
                  Lalamove Partner API Credentials
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                      Environment
                    </label>
                    <select
                      value={lalamoveEnv}
                      onChange={(e) => setLalamoveEnv(e.target.value as 'sandbox' | 'production')}
                      className="w-full h-9 px-2.5 rounded-xl border border-[#D4D4D8] bg-white text-[12px]"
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
                      className="w-full h-9 px-2.5 rounded-xl border border-[#D4D4D8] bg-white text-[12px]"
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
                      className="w-full h-9 px-2.5 rounded-xl border border-[#D4D4D8] bg-white text-[12px] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                      API Secret {hasLalamoveSecret && <span className="text-emerald-700">(saved)</span>}
                    </label>
                    <input
                      type="password"
                      value={lalamoveApiSecret}
                      onChange={(e) => setLalamoveApiSecret(e.target.value)}
                      placeholder={hasLalamoveSecret ? '•••••••• (unchanged)' : 'sk_test_...'}
                      className="w-full h-9 px-2.5 rounded-xl border border-[#D4D4D8] bg-white text-[12px] font-mono"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[#71717A] font-mono">
                  Webhook: {window.location.origin}/api/webhooks/lalamove
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-[#F4F4F5]">
          <button
            type="submit"
            disabled={savingDelivery}
            className="h-9 px-4 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {savingDelivery ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedDelivery ? (
              <Check className="w-3.5 h-3.5" />
            ) : null}
            <span>{savedDelivery ? 'Delivery Saved' : 'Save Delivery'}</span>
          </button>
        </div>
      </form>

      {/* 4. Demo Data Card (Seed & Safely Clear Back) */}
      <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E4E4E7] p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[16px] font-bold text-[#18181B] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#18181B]" />
              Demo Data
            </h2>
            <p className="text-[12px] text-[#71717A] mt-0.5">
              Populate 14 days of realistic sample orders (Postage, Delivery, Pickup, POS &amp; profit margins) to test Orders and Analytics. Clearing only removes demo records and never touches real data.
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[11.5px] font-semibold tabular-nums shrink-0 ${
              demoCounts.demoOrders > 0 || demoCounts.demoProducts > 0
                ? 'bg-[#ECFDF5] text-[#18181B]'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {demoCounts.demoOrders > 0 || demoCounts.demoProducts > 0
              ? `${demoCounts.demoOrders} demo orders${
                  demoCounts.demoProducts > 0 ? ` · ${demoCounts.demoProducts} demo products` : ''
                }`
              : 'No demo data'}
          </span>
        </div>

        {demoMessage && (
          <p className="text-[12px] font-medium text-[#18181B] bg-[#ECFDF5] border border-[#D4D4D8] rounded-xl px-3.5 py-2">
            {demoMessage}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#F4F4F5]">
          <button
            type="button"
            disabled={
              demoBusy !== null || (demoCounts.demoOrders === 0 && demoCounts.demoProducts === 0)
            }
            onClick={handleClearDemo}
            className={`h-9 px-3.5 rounded-xl text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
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
                ? 'Click Again to Clear Demo'
                : 'Clear Demo Data'}
            </span>
          </button>

          <button
            type="button"
            disabled={demoBusy !== null}
            onClick={handleSeedDemo}
            className="h-9 px-4 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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
    </div>
  );
};
