import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Bike,
  Check,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  QrCode,
  Search,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { VOUCHERS } from '../../data/menuData';
import { ProductIllustration } from '../illustrations/MenuIllustrations';
import {
  createOrderApi,
  geocodeAddressApi,
  getDeliveryQuoteApi,
  uploadPaymentProofApi,
  validateVoucherApi,
} from '../../lib/api';
import { calculatePostageSen, formatWeight } from '../../lib/shipping';
import { buildWhatsAppUrl, formatOrderReceiptText } from '../../lib/whatsapp';
import type { CartItem, MenuItem, PaymentMethod, PlacedOrder, StoreInfo, Voucher } from '../../types/menu';

interface CartDrawerProps {
  items: CartItem[];
  storeInfo: StoreInfo | null;
  itemsById?: Record<string, MenuItem>;
  appliedPromoCode: string | null;
  onUpdateQty: (uid: string, delta: number) => void;
  onApplyPromo: (code: string | null) => void;
  onClearBag: () => void;
  onClose: () => void;
}

const SAVED_DELIVERY_KEY = 'order_pwa_delivery_v1';

const MY_STATES: Array<{ name: string; zone: 'west' | 'east' }> = [
  { name: 'Selangor', zone: 'west' },
  { name: 'Kuala Lumpur', zone: 'west' },
  { name: 'Putrajaya', zone: 'west' },
  { name: 'Johor', zone: 'west' },
  { name: 'Penang', zone: 'west' },
  { name: 'Perak', zone: 'west' },
  { name: 'Negeri Sembilan', zone: 'west' },
  { name: 'Melaka', zone: 'west' },
  { name: 'Pahang', zone: 'west' },
  { name: 'Kedah', zone: 'west' },
  { name: 'Kelantan', zone: 'west' },
  { name: 'Terengganu', zone: 'west' },
  { name: 'Perlis', zone: 'west' },
  { name: 'Sabah', zone: 'east' },
  { name: 'Sarawak', zone: 'east' },
  { name: 'Labuan', zone: 'east' },
];

function getZoneForState(stateName: string): 'west' | 'east' {
  return MY_STATES.find((s) => s.name === stateName)?.zone ?? 'west';
}

function loadSavedDelivery(): {
  name: string;
  phone: string;
  address: string;
  postcode: string;
  city: string;
  state: string;
  notes: string;
} {
  try {
    const raw = localStorage.getItem(SAVED_DELIVERY_KEY);
    if (!raw) {
      return {
        name: '',
        phone: '',
        address: '',
        postcode: '',
        city: '',
        state: 'Selangor',
        notes: '',
      };
    }
    const parsed = JSON.parse(raw) as Partial<{
      name: string;
      phone: string;
      address: string;
      postcode: string;
      city: string;
      state: string;
      notes: string;
    }>;
    return {
      name: parsed.name || '',
      phone: parsed.phone || '',
      address: parsed.address || '',
      postcode: parsed.postcode || '',
      city: parsed.city || '',
      state: parsed.state || 'Selangor',
      notes: parsed.notes || '',
    };
  } catch {
    return {
      name: '',
      phone: '',
      address: '',
      postcode: '',
      city: '',
      state: 'Selangor',
      notes: '',
    };
  }
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  items,
  storeInfo,
  itemsById,
  appliedPromoCode,
  onUpdateQty,
  onApplyPromo,
  onClearBag,
  onClose,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout'>('bag');
  const [promoInput, setPromoInput] = useState(appliedPromoCode ?? '');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [validatedVoucher, setValidatedVoucher] = useState<Voucher | null>(null);
  const savedDelivery = useMemo(() => loadSavedDelivery(), []);

  const pickupEnabled = storeInfo?.pickupEnabled ?? true;
  const postageEnabled = Boolean(storeInfo?.postageEnabled);
  const deliveryEnabled = Boolean(storeInfo?.deliveryEnabled);
  const deliveryMode: 'self' | 'runner_manual' | 'lalamove' =
    storeInfo?.deliveryMode ?? (storeInfo?.lalamoveEnabled ? 'lalamove' : 'self');
  const enabledMethods: Array<'postage' | 'delivery' | 'pickup'> = [
    ...(postageEnabled ? (['postage'] as const) : []),
    ...(deliveryEnabled ? (['delivery'] as const) : []),
    ...(pickupEnabled ? (['pickup'] as const) : []),
  ];
  const activeMethods: Array<'postage' | 'delivery' | 'pickup'> =
    enabledMethods.length > 0 ? enabledMethods : ['pickup'];

  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery' | 'postage'>(
    () => activeMethods[0]
  );
  const [shippingState, setShippingState] = useState(savedDelivery.state);
  const [shippingPostcode, setShippingPostcode] = useState(savedDelivery.postcode);
  const [shippingCity, setShippingCity] = useState(savedDelivery.city);
  const postageZone: 'west' | 'east' = getZoneForState(shippingState);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('duitnow_qr');
  const [customerName, setCustomerName] = useState(savedDelivery.name);
  const [customerPhone, setCustomerPhone] = useState(savedDelivery.phone);
  const [tableOrPickup, setTableOrPickup] = useState('');

  // Delivery address state (works for both Self Delivery & Lalamove)
  const [addressQuery, setAddressQuery] = useState(savedDelivery.address);
  const [deliveryNotes, setDeliveryNotes] = useState(savedDelivery.notes);
  const [addressResults, setAddressResults] = useState<
    Array<{ address: string; lat: string; lng: string }>
  >([]);
  const [selectedAddress, setSelectedAddress] = useState<{
    address: string;
    lat: string;
    lng: string;
  } | null>(null);
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [deliveryQuote, setDeliveryQuote] = useState<{
    quotationId: string;
    pickupStopId: string;
    dropoffStopId: string;
    deliveryFeeSen: number;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [proofUploaded, setProofUploaded] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currency = storeInfo?.currency ?? 'RM';
  const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const subtotalSen = Math.round(subtotal * 100);

  const activeVoucher: Voucher | null = appliedPromoCode
    ? validatedVoucher?.code === appliedPromoCode
      ? validatedVoucher
      : VOUCHERS.find((v) => v.code === appliedPromoCode) ?? null
    : null;

  const discount =
    activeVoucher && subtotal >= activeVoucher.minSpend ? activeVoucher.discount : 0;
  const selfDeliveryFeeSen = storeInfo?.selfDeliveryFeeSen ?? 0;
  const totalWeightGrams = items.reduce(
    (sum, item) => sum + (item.weightGrams ?? 0) * item.qty,
    0
  );
  const postageWestSen = storeInfo?.postageWestSen ?? 800;
  const postageEastSen = storeInfo?.postageEastSen ?? 1500;
  const postageWestPerKgSen = storeInfo?.postageWestPerKgSen ?? 0;
  const postageEastPerKgSen = storeInfo?.postageEastPerKgSen ?? 0;
  const freePostageMinSen = storeInfo?.freePostageMinSen ?? null;

  const westPostageCalc = calculatePostageSen({
    totalWeightGrams,
    subtotalSen,
    baseSen: postageWestSen,
    perKgSen: postageWestPerKgSen,
    freePostageMinSen,
  });
  const eastPostageCalc = calculatePostageSen({
    totalWeightGrams,
    subtotalSen,
    baseSen: postageEastSen,
    perKgSen: postageEastPerKgSen,
    freePostageMinSen,
  });
  const activePostageCalc = postageZone === 'east' ? eastPostageCalc : westPostageCalc;
  const qualifiesFreePostage = activePostageCalc.isFree;
  const postageFeeSen = activePostageCalc.totalFeeSen;

  const isDelivery = fulfillmentType === 'delivery';
  const isPostage = fulfillmentType === 'postage';
  const isPickup = fulfillmentType === 'pickup';
  const needsShippingDetails = isDelivery || isPostage;
  const isLalamoveMode = isDelivery && deliveryMode === 'lalamove';
  const isManualRunnerMode = isDelivery && deliveryMode === 'runner_manual';

  const pickupMapsUrl = storeInfo?.pickupLat && storeInfo?.pickupLng
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${storeInfo.pickupLat},${storeInfo.pickupLng}`)}`
    : storeInfo?.pickupAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(storeInfo.pickupAddress)}`
    : null;

  const deliveryFee = isDelivery
    ? isLalamoveMode
      ? (deliveryQuote?.deliveryFeeSen ?? 0) / 100
      : isManualRunnerMode
      ? 0
      : selfDeliveryFeeSen / 100
    : isPostage
    ? postageFeeSen / 100
    : 0;
  const grandTotal = Math.max(0, subtotal - discount) + deliveryFee;

  const handleSearchAddress = async () => {
    if (addressQuery.trim().length < 3) return;
    setSearchingAddress(true);
    setQuoteError(null);
    try {
      const results = await geocodeAddressApi(addressQuery.trim());
      setAddressResults(results);
      if (results.length === 0) {
        setQuoteError('Address not found — try adding city or postcode');
      }
    } finally {
      setSearchingAddress(false);
    }
  };

  const handlePickAddress = async (loc: { address: string; lat: string; lng: string }) => {
    setSelectedAddress(loc);
    setAddressQuery(loc.address);
    setAddressResults([]);
    setQuoteError(null);
    setDeliveryQuote(null);

    if (!storeInfo?.lalamoveEnabled) return;
    setQuoting(true);
    try {
      const quote = await getDeliveryQuoteApi(loc);
      setDeliveryQuote(quote);
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Could not get Lalamove quote');
    } finally {
      setQuoting(false);
    }
  };

  const handleApplyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = promoInput.trim().toUpperCase();
    if (!normalized) {
      onApplyPromo(null);
      setValidatedVoucher(null);
      setPromoError(null);
      return;
    }

    try {
      const result = await validateVoucherApi(normalized, subtotalSen);
      if (!result.valid || !result.voucher) {
        setPromoError(result.error ?? 'Invalid promo code');
        return;
      }
      setPromoError(null);
      setValidatedVoucher(result.voucher);
      onApplyPromo(result.voucher.code);
    } catch {
      // Offline fallback to local vouchers
      const found = VOUCHERS.find((v) => v.code === normalized);
      if (!found) {
        setPromoError('Invalid code · try WELCOME10');
        return;
      }
      if (subtotal < found.minSpend) {
        setPromoError(`Min spend ${currency} ${found.minSpend.toFixed(2)} for ${found.code}`);
        return;
      }
      setPromoError(null);
      setValidatedVoucher(found);
      onApplyPromo(found.code);
    }
  };

  const handlePlaceOrder = async () => {
    if (isDelivery) {
      if (!customerPhone.trim()) {
        setSubmitError('WhatsApp / phone number is required for delivery.');
        return;
      }
      if (!selectedAddress && !addressQuery.trim()) {
        setSubmitError('Please enter your delivery address.');
        return;
      }
      if (isLalamoveMode && !deliveryQuote) {
        setSubmitError('Please tap Find and select your address to calculate the rider fee.');
        return;
      }
    }
    if (isPostage) {
      if (!customerName.trim()) {
        setSubmitError('Please enter your name for the shipping label.');
        return;
      }
      if (!customerPhone.trim()) {
        setSubmitError('WhatsApp / phone number is required for courier updates.');
        return;
      }
      if (!addressQuery.trim() || !shippingPostcode.trim()) {
        setSubmitError('Please enter your street address and postcode.');
        return;
      }
    }

    const formattedPostageAddress = [
      addressQuery.trim(),
      [shippingPostcode.trim(), shippingCity.trim()].filter(Boolean).join(' '),
      shippingState,
    ]
      .filter(Boolean)
      .join(', ');

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const order = await createOrderApi({
        items: items.map((item) => ({
          menuItemId: item.id,
          variantId: item.variantId,
          qty: item.qty,
          modifierOptionIds: item.modifierOptionIds,
          optionSummary: item.optionSummary,
          notes: item.notes,
        })),
        fulfillmentType,
        postageZone: isPostage ? postageZone : undefined,
        paymentMethod: needsShippingDetails ? 'duitnow_qr' : paymentMethod,
        deliveryAddress: isPostage
          ? formattedPostageAddress
          : isDelivery
          ? selectedAddress?.address || addressQuery.trim()
          : undefined,
        deliveryNotes: needsShippingDetails ? deliveryNotes.trim() || undefined : undefined,
        deliveryLat: isDelivery ? selectedAddress?.lat : undefined,
        deliveryLng: isDelivery ? selectedAddress?.lng : undefined,
        deliveryFeeSen: isDelivery
          ? isLalamoveMode
            ? deliveryQuote?.deliveryFeeSen ?? 0
            : isManualRunnerMode
            ? 0
            : selfDeliveryFeeSen
          : isPostage
          ? postageFeeSen
          : 0,
        lalamoveQuotationId: isLalamoveMode ? deliveryQuote?.quotationId : undefined,
        lalamovePickupStopId: isLalamoveMode ? deliveryQuote?.pickupStopId : undefined,
        lalamoveDropoffStopId: isLalamoveMode ? deliveryQuote?.dropoffStopId : undefined,
        voucherCode: activeVoucher?.code ?? null,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        tableOrPickup: isPickup ? tableOrPickup.trim() || undefined : undefined,
      });

      try {
        localStorage.setItem(
          SAVED_DELIVERY_KEY,
          JSON.stringify({
            name: customerName.trim(),
            phone: customerPhone.trim(),
            address: selectedAddress?.address || addressQuery.trim(),
            postcode: shippingPostcode.trim(),
            city: shippingCity.trim(),
            state: shippingState,
            notes: deliveryNotes.trim(),
          })
        );
      } catch {
        // Ignore storage quota errors
      }

      setPlacedOrder(order);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place order right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseDrawer = () => {
    if (placedOrder) {
      onClearBag();
    }
    onClose();
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !placedOrder) return;
    setIsUploadingProof(true);
    setProofError(null);
    try {
      await uploadPaymentProofApi(placedOrder.id, file);
      setProofUploaded(true);
      setPlacedOrder((prev) =>
        prev ? { ...prev, paymentStatus: 'pending_verification' } : prev
      );
    } catch (err) {
      setProofError(err instanceof Error ? err.message : 'Could not upload receipt');
    } finally {
      setIsUploadingProof(false);
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181C19]/35 backdrop-blur-[2px] flex flex-col justify-end md:justify-center md:items-center md:p-6"
      onClick={handleCloseDrawer}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-drawer-title"
        className="bg-white px-4 sm:px-6 pt-3.5 pb-[max(18px,env(safe-area-inset-bottom))] flex flex-col shadow-[0_24px_60px_rgba(24,28,25,0.16)] animate-sheet-up rounded-t-2xl md:rounded-2xl w-full md:max-w-[430px] h-[82dvh] sm:h-[76dvh] md:h-[580px] max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Mobile Drag Handle */}
        <div
          className="w-9 h-1 bg-[#E2E6E2] rounded-full mx-auto mb-3 md:hidden shrink-0"
          aria-hidden="true"
        />

        {/* Compact Unified Stepper (1 Bag → 2 Details → 3 Done) */}
        {(() => {
          const activeStepNum = placedOrder ? 3 : step === 'checkout' ? 2 : 1;
          return (
            <div className="flex items-center justify-between gap-2 pb-3 mb-1 border-b border-[#ECEFED] shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                {step === 'checkout' && !placedOrder && (
                  <button
                    type="button"
                    aria-label="Back to bag"
                    onClick={() => {
                      setStep('bag');
                      setSubmitError(null);
                    }}
                    className="w-7 h-7 -ml-1 rounded-full hover:bg-[#F4F5F3] flex items-center justify-center text-[#5E6660] hover:text-[#181C19] transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <h3
                  id="order-drawer-title"
                  className="font-display text-[17px] font-bold text-[#181C19] tracking-[-0.02em] truncate"
                >
                  {placedOrder ? 'Order Confirmed' : step === 'bag' ? 'Your Bag' : 'Checkout'}
                </h3>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {!placedOrder && (
                  <div className="flex items-center gap-1 text-[10.5px] font-semibold">
                    <button
                      type="button"
                      disabled={activeStepNum === 1}
                      onClick={() => {
                        setStep('bag');
                        setSubmitError(null);
                      }}
                      className={`px-2 py-0.5 rounded-full transition-colors ${
                        activeStepNum === 1
                          ? 'bg-[var(--theme-primary)] text-white'
                          : 'bg-[var(--theme-tint)] text-[var(--theme-primary)] cursor-pointer hover:opacity-85'
                      }`}
                    >
                      1. Bag
                    </button>
                    <span className="text-[#C5CCC7]">›</span>
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        activeStepNum === 2
                          ? 'bg-[var(--theme-primary)] text-white'
                          : 'bg-[#F4F5F3] text-[#7A827C]'
                      }`}
                    >
                      2. Details
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  aria-label="Close order bag"
                  onClick={onClose}
                  className="w-8 h-8 -mr-1.5 rounded-full hover:bg-[#F4F5F3] flex items-center justify-center text-[#7A827C] hover:text-[#181C19] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })()}

        {placedOrder ? (
          <div className="py-4 text-center flex-1 overflow-y-auto no-scrollbar">
            <div className="w-11 h-11 rounded-full bg-[var(--theme-tint)] text-[var(--theme-primary)] flex items-center justify-center mx-auto">
              <Check className="w-5 h-5 stroke-[2.4]" />
            </div>

            <p className="text-[11px] font-medium text-[#7A827C] mt-3">
              Order Confirmed · Order Ref
            </p>
            <h3
              id="order-drawer-title"
              className="font-display text-[30px] font-bold text-[#181C19] tracking-tight mt-0.5 tabular-nums"
            >
              {placedOrder.queueNumber}
            </h3>
            <p className="text-[12.5px] text-[#5E6660] mt-1 tabular-nums">
              {totalCount} {totalCount === 1 ? 'item' : 'items'} · {placedOrder.currency}{' '}
              {(placedOrder.totalSen / 100).toFixed(2)}
            </p>

            {placedOrder.paymentMethod === 'duitnow_qr' ? (
              <div className="mt-4 p-4 rounded-xl bg-[#F8FAF8] border border-[#E6E9E5] text-left">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[12px] font-semibold text-[#181C19] flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
                    Pay via DuitNow QR
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--theme-primary)] tabular-nums">
                    {placedOrder.currency} {(placedOrder.totalSen / 100).toFixed(2)}
                  </span>
                </div>

                {placedOrder.duitnowQrUrl ? (
                  <img
                    src={placedOrder.duitnowQrUrl}
                    alt="Store DuitNow QR"
                    className="w-44 h-44 mx-auto my-2 rounded-lg border border-[#E6E9E5] object-contain bg-white p-1"
                  />
                ) : (
                  <p className="text-[11.5px] text-[#5E6660] py-2">
                    Transfer via DuitNow QR to {placedOrder.duitnowLabel || storeInfo?.name || 'the seller'} and upload your payment receipt below.
                  </p>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleProofUpload}
                  className="hidden"
                />

                {proofUploaded ? (
                  <div className="mt-2 py-2 px-3 rounded-lg bg-[var(--theme-tint)] text-[var(--theme-primary)] text-[12px] font-semibold text-center">
                    Receipt uploaded · Pending seller verification
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isUploadingProof}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 w-full h-[38px] rounded-lg border border-[var(--theme-border-strong)] bg-white hover:bg-[#F4F5F3] text-[#181C19] text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {isUploadingProof ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{isUploadingProof ? 'Uploading...' : 'Upload Payment Receipt'}</span>
                  </button>
                )}
                {proofError && <p className="text-[11px] text-rose-600 mt-1.5">{proofError}</p>}
              </div>
            ) : (
              <p className="mt-3 text-[12px] text-[#5E6660] bg-[#F8FAF8] border border-[#E6E9E5] rounded-xl px-3.5 py-2.5">
                Please pay{' '}
                <strong className="text-[#181C19] tabular-nums">
                  {placedOrder.currency} {(placedOrder.totalSen / 100).toFixed(2)}
                </strong>{' '}
                upon pickup and show order reference{' '}
                <strong className="text-[#181C19]">{placedOrder.queueNumber}</strong>.
              </p>
            )}

            {placedOrder.fulfillmentType === 'pickup' && storeInfo?.pickupAddress && (
              <div className="mt-3 p-3 rounded-xl bg-[#F8FAF8] border border-[#E6E9E5] text-left">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-[#5E6660] flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[var(--theme-primary)] shrink-0" />
                      Pickup Address
                    </span>
                    <p className="text-[12px] font-medium text-[#181C19] mt-0.5 leading-snug">
                      {storeInfo.pickupAddress}
                    </p>
                    {storeInfo.pickupInstructions && (
                      <p className="text-[11px] text-[#7A827C] mt-0.5">
                        {storeInfo.pickupInstructions}
                      </p>
                    )}
                  </div>
                  {pickupMapsUrl && (
                    <a
                      href={pickupMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 h-7 px-2.5 rounded-lg bg-white border border-[#DCE1DD] hover:border-[var(--theme-primary)] text-[11px] font-semibold text-[var(--theme-primary)] flex items-center gap-1"
                    >
                      <span>Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}

            <a
              href={buildWhatsAppUrl(
                formatOrderReceiptText({
                  storeName: storeInfo?.name || 'Blee.my Store',
                  queueNumber: placedOrder.queueNumber,
                  currency: placedOrder.currency,
                  items: items.map((it) => ({
                    title: it.title,
                    qty: it.qty,
                    unitPriceSen: Math.round(it.price * 100),
                    optionSummary: it.optionSummary,
                  })),
                  subtotalSen: placedOrder.subtotalSen,
                  discountSen: placedOrder.discountSen,
                  deliveryFeeSen: placedOrder.deliveryFeeSen,
                  totalSen: placedOrder.totalSen,
                  fulfillmentLabel:
                    placedOrder.fulfillmentType === 'postage'
                      ? `Postage (${placedOrder.postageZone === 'east' ? 'East MY' : 'West MY'})`
                      : placedOrder.fulfillmentType === 'delivery'
                      ? 'Delivery'
                      : 'Self-Pickup',
                  paymentLabel:
                    placedOrder.paymentMethod === 'duitnow_qr' ? 'DuitNow QR' : 'Pay on Pickup',
                  customerName: customerName.trim() || null,
                }),
                storeInfo?.pickupPhone
              )}
              target="_blank"
              rel="noreferrer"
              className="mt-4 w-full h-[42px] rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-[12.5px] font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{storeInfo?.pickupPhone ? 'Send Order to Seller on WhatsApp' : 'Share Receipt on WhatsApp'}</span>
            </a>

            <div className="mt-3 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClearBag();
                  setPlacedOrder(null);
                  setProofUploaded(false);
                  onClose();
                }}
                className="flex-1 h-[44px] rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[13px] font-semibold cursor-pointer transition-colors"
              >
                New Order
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearBag();
                  setPlacedOrder(null);
                  setProofUploaded(false);
                  onClose();
                }}
                className="h-[44px] px-5 rounded-xl border border-[#E2E6E2] hover:bg-[#F4F5F3] text-[#181C19] text-[13px] font-medium cursor-pointer transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            {step === 'bag' ? (
              <>
                {/* STEP 1: CLEAN BAG REVIEW */}
                <div className="overflow-y-auto flex-1 divide-y divide-[#F0F2F0] no-scrollbar">
                  {items.length === 0 ? (
                    <div className="py-14 text-center">
                      <p className="font-display text-[15px] font-semibold text-[#181C19]">
                        Your bag is empty
                      </p>
                      <p className="text-[12px] text-[#7A827C] mt-1">
                        Select any item from the store to begin.
                      </p>
                    </div>
                  ) : (
                    items.map((item) => {
                      const thumbUrl = item.imageUrl ?? itemsById?.[item.id]?.imageUrl ?? null;
                      return (
                        <div key={item.uid} className="flex items-start justify-between gap-3 py-3">
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <div className="w-13 h-13 rounded-xl bg-[var(--theme-card)] overflow-hidden shrink-0 flex items-center justify-center">
                              {thumbUrl ? (
                                <img
                                  src={thumbUrl}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-13 h-13 [&>div]:!h-13 [&>div]:!w-13 [&>div]:!rounded-xl [&_svg]:!w-9 [&_svg]:!h-9">
                                  <ProductIllustration type={item.illustration} />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <h4 className="font-display text-[13.5px] font-semibold text-[#181C19] leading-snug truncate">
                                {item.title}
                              </h4>
                              <p className="text-[11px] text-[#7A827C] mt-0.5 leading-snug truncate">
                                {item.optionSummary ??
                                  [
                                    item.temp,
                                    item.size,
                                    item.sweetness?.replace(/.*\((.*)\)/, '$1'),
                                    item.milk?.replace(' Milk', ''),
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                              </p>
                              {item.notes && (
                                <p className="text-[11px] text-[#949B96] italic mt-0.5 truncate">
                                  “{item.notes}”
                                </p>
                              )}
                              <p className="text-[12.5px] font-semibold text-[#181C19] mt-1 tabular-nums">
                                {currency} {(item.price * item.qty).toFixed(2)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                            <button
                              type="button"
                              aria-label={item.qty === 1 ? 'Remove item' : 'Decrease quantity'}
                              onClick={() => onUpdateQty(item.uid, -1)}
                              className="w-8 h-8 rounded-lg hover:bg-[#F4F5F3] flex items-center justify-center text-[#5E6660] hover:text-[#181C19] transition-colors cursor-pointer"
                            >
                              {item.qty === 1 ? (
                                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                              ) : (
                                <Minus className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <span className="w-6 text-center text-[12.5px] font-semibold text-[#181C19] tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => onUpdateQty(item.uid, 1)}
                              className="w-8 h-8 rounded-lg hover:bg-[#F4F5F3] flex items-center justify-center text-[#5E6660] hover:text-[#181C19] transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {items.length > 0 && (
                  <div className="pt-3.5 border-t border-[#ECEFED] space-y-3 shrink-0">
                    {/* Minimal Underline Promo Code */}
                    <div>
                      <form
                        onSubmit={handleApplyCode}
                        className="flex items-center gap-2 border-b border-[var(--theme-border)] focus-within:border-[var(--theme-primary)] transition-colors pb-1.5"
                      >
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value);
                            setPromoError(null);
                          }}
                          placeholder="Promo code (optional)"
                          className="flex-1 bg-transparent text-[12.5px] font-medium text-[var(--theme-ink)] placeholder:font-normal placeholder:text-[#9CA39E] focus:outline-none uppercase"
                        />
                        <button
                          type="submit"
                          className="px-2 py-1 text-[12px] font-semibold text-[var(--theme-primary)] hover:text-[var(--theme-primary-hover)] whitespace-nowrap cursor-pointer transition-colors"
                        >
                          Apply
                        </button>
                      </form>
                      {promoError && <p className="text-[11px] text-rose-600 mt-1">{promoError}</p>}
                    </div>

                    <div className="space-y-1 text-[12.5px] text-[#5E6660] tabular-nums">
                      <div className="flex items-center justify-between">
                        <span>Subtotal</span>
                        <span className="font-semibold text-[#181C19]">
                          {currency} {subtotal.toFixed(2)}
                        </span>
                      </div>
                      {discount > 0 && activeVoucher && (
                        <div className="flex items-center justify-between text-[var(--theme-primary)]">
                          <span className="flex items-center gap-2">
                            <span>{activeVoucher.code}</span>
                            <button
                              type="button"
                              onClick={() => {
                                onApplyPromo(null);
                                setValidatedVoucher(null);
                                setPromoInput('');
                              }}
                              className="text-[11px] text-[#7A827C] hover:text-[#181C19] underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </span>
                          <span className="font-medium">
                            -{currency} {discount.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep('checkout')}
                      className="w-full h-[46px] px-4 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[13px] font-semibold flex items-center justify-between active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <span>Continue to Checkout</span>
                      <span className="flex items-center gap-1.5 tabular-nums">
                        <span>
                          {currency} {Math.max(0, subtotal - discount).toFixed(2)}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              /* STEP 2: FOCUSED FULFILLMENT & CHECKOUT (same popup size + pinned bottom CTA) */
              <>
                <div className="flex-1 overflow-y-auto pt-3 pb-3 space-y-3.5 no-scrollbar">
                {/* Fulfillment Method Switcher (only shown if 2+ methods are enabled) */}
                {activeMethods.length > 1 && (
                  <div
                    className={`grid gap-1 p-1 bg-[var(--theme-rail)] rounded-xl ${
                      activeMethods.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
                    }`}
                  >
                    {postageEnabled && (
                      <button
                        type="button"
                        onClick={() => {
                          setFulfillmentType('postage');
                          setPaymentMethod('duitnow_qr');
                          setSubmitError(null);
                        }}
                        className={`min-h-[36px] rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          isPostage
                            ? 'bg-white text-[#181C19] shadow-[0_1px_2px_rgba(24,28,25,0.08)]'
                            : 'text-[#5E6660] hover:text-[#181C19]'
                        }`}
                      >
                        <Package className="w-3.5 h-3.5 shrink-0" />
                        <span>Postage</span>
                      </button>
                    )}
                    {deliveryEnabled && (
                      <button
                        type="button"
                        onClick={() => {
                          setFulfillmentType('delivery');
                          setPaymentMethod('duitnow_qr');
                          setSubmitError(null);
                        }}
                        className={`min-h-[36px] rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          isDelivery
                            ? 'bg-white text-[#181C19] shadow-[0_1px_2px_rgba(24,28,25,0.08)]'
                            : 'text-[#5E6660] hover:text-[#181C19]'
                        }`}
                      >
                        <Bike className="w-3.5 h-3.5 shrink-0" />
                        <span>Delivery</span>
                      </button>
                    )}
                    {pickupEnabled && (
                      <button
                        type="button"
                        onClick={() => {
                          setFulfillmentType('pickup');
                          setSubmitError(null);
                        }}
                        className={`min-h-[36px] rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          isPickup
                            ? 'bg-white text-[#181C19] shadow-[0_1px_2px_rgba(24,28,25,0.08)]'
                            : 'text-[#5E6660] hover:text-[#181C19]'
                        }`}
                      >
                        <Store className="w-3.5 h-3.5 shrink-0" />
                        <span>Self-Pickup</span>
                      </button>
                    )}
                  </div>
                )}

                {/* SELF-PICKUP: Seller Pickup Location Card */}
                {isPickup && (
                  <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E6E9E5] space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-[#5E6660] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0" />
                          Pickup Location
                        </span>
                        <p className="text-[12.5px] font-semibold text-[#181C19] mt-1 leading-snug">
                          {storeInfo?.pickupAddress || storeInfo?.name || 'Store location'}
                        </p>
                        {storeInfo?.pickupInstructions && (
                          <p className="text-[11.5px] text-[#5E6660] mt-1 leading-snug">
                            {storeInfo.pickupInstructions}
                          </p>
                        )}
                      </div>
                      {pickupMapsUrl && (
                        <a
                          href={pickupMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 h-8 px-2.5 rounded-lg bg-white border border-[#DCE1DD] hover:border-[var(--theme-primary)] text-[11px] font-semibold text-[var(--theme-primary)] flex items-center gap-1"
                        >
                          <span>Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* POSTAGE: Structured Shipping Address + Auto West/East MY */}
                {isPostage && (
                  <div className="space-y-2.5 p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E6E9E5]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-semibold text-[#181C19]">
                        Shipping Address
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--theme-primary)] tabular-nums">
                        {postageZone === 'east' ? 'East MY' : 'West MY'} ·{' '}
                        {qualifiesFreePostage
                          ? 'FREE'
                          : `${currency} ${(postageFeeSen / 100).toFixed(2)}`}
                      </span>
                    </div>

                    <input
                      type="text"
                      value={addressQuery}
                      onChange={(e) => setAddressQuery(e.target.value)}
                      placeholder="House / Unit no. & Street address *"
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6E2] bg-white text-[12px] text-[#181C19] placeholder:text-[#9CA39E] focus:outline-none focus:border-[var(--theme-primary)]"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        value={shippingPostcode}
                        onChange={(e) => setShippingPostcode(e.target.value)}
                        placeholder="Postcode *"
                        className="h-9 px-2.5 rounded-lg border border-[#E2E6E2] bg-white text-[12px] text-[#181C19] placeholder:text-[#9CA39E] focus:outline-none focus:border-[var(--theme-primary)] tabular-nums"
                      />
                      <input
                        type="text"
                        value={shippingCity}
                        onChange={(e) => setShippingCity(e.target.value)}
                        placeholder="City"
                        className="h-9 px-2.5 rounded-lg border border-[#E2E6E2] bg-white text-[12px] text-[#181C19] placeholder:text-[#9CA39E] focus:outline-none focus:border-[var(--theme-primary)]"
                      />
                    </div>

                    <select
                      value={shippingState}
                      onChange={(e) => setShippingState(e.target.value)}
                      aria-label="Shipping state"
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6E2] bg-white text-[12px] text-[#181C19] focus:outline-none focus:border-[var(--theme-primary)]"
                    >
                      {MY_STATES.map((st) => (
                        <option key={st.name} value={st.name}>
                          {st.name} ({st.zone === 'east' ? 'East MY' : 'West MY'})
                        </option>
                      ))}
                    </select>

                    {totalWeightGrams > 0 && (
                      <p className="text-[11px] text-[#5E6660] tabular-nums">
                        Est. parcel weight: <strong className="text-[#181C19]">{formatWeight(totalWeightGrams)}</strong>
                      </p>
                    )}

                    {freePostageMinSen && freePostageMinSen > 0 && (
                      <p className="text-[11px] font-medium text-[var(--theme-primary)]">
                        {qualifiesFreePostage
                          ? 'Free postage unlocked!'
                          : `Add ${currency} ${((freePostageMinSen - subtotalSen) / 100).toFixed(2)} more for free postage`}
                      </p>
                    )}
                  </div>
                )}

                {/* LOCAL DELIVERY: Self Delivery / Manual Runner / Lalamove Live Quote */}
                {isDelivery && (
                  <div className="space-y-2.5 p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E6E9E5]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-semibold text-[#181C19]">
                        Delivery Address
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--theme-primary)] tabular-nums">
                        {isManualRunnerMode
                          ? 'Runner · Fee via WhatsApp'
                          : isLalamoveMode
                          ? deliveryQuote
                            ? `Lalamove · ${currency} ${(deliveryQuote.deliveryFeeSen / 100).toFixed(2)}`
                            : 'Tap Find for rider fee'
                          : selfDeliveryFeeSen > 0
                          ? `${currency} ${(selfDeliveryFeeSen / 100).toFixed(2)}`
                          : 'Free Delivery'}
                      </span>
                    </div>

                    {storeInfo?.deliveryAreaNote && (
                      <p className="text-[11px] text-[#5E6660] bg-white border border-[#ECEFED] rounded-lg px-2.5 py-1.5">
                        Coverage: <strong className="text-[#181C19]">{storeInfo.deliveryAreaNote}</strong>
                      </p>
                    )}

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={addressQuery}
                        onChange={(e) => {
                          setAddressQuery(e.target.value);
                          setSelectedAddress(null);
                          setDeliveryQuote(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && isLalamoveMode) {
                            e.preventDefault();
                            handleSearchAddress();
                          }
                        }}
                        placeholder="Delivery address + postcode *"
                        className="flex-1 h-9 px-2.5 rounded-lg border border-[#E2E6E2] bg-white text-[12px] text-[#181C19] placeholder:text-[#9CA39E] focus:outline-none focus:border-[var(--theme-primary)]"
                      />
                      {isLalamoveMode && (
                        <button
                          type="button"
                          disabled={searchingAddress}
                          onClick={handleSearchAddress}
                          className="h-9 px-2.5 rounded-lg bg-[var(--theme-primary)] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-60"
                        >
                          {searchingAddress ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Search className="w-3 h-3" />
                          )}
                          Find
                        </button>
                      )}
                    </div>

                    {isLalamoveMode && addressResults.length > 0 && (
                      <div className="divide-y divide-[#ECEFED] bg-white rounded-lg border border-[#E6E9E5] max-h-32 overflow-y-auto">
                        {addressResults.map((r) => (
                          <button
                            key={`${r.lat}-${r.lng}`}
                            type="button"
                            onClick={() => handlePickAddress(r)}
                            className="w-full px-2.5 py-2 text-left text-[11px] text-[#181C19] hover:bg-[#F4F5F3] cursor-pointer line-clamp-2"
                          >
                            {r.address}
                          </button>
                        ))}
                      </div>
                    )}

                    {quoting && (
                      <p className="text-[11px] text-[#5E6660] flex items-center gap-1.5">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Checking rider fee...
                      </p>
                    )}

                    {isManualRunnerMode && (
                      <p className="text-[11px] text-[#5E6660]">
                        Seller will arrange a runner (GrabExpress / Lalamove) and confirm the rider fee via WhatsApp.
                      </p>
                    )}

                    <input
                      type="text"
                      maxLength={140}
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      placeholder="Unit / Floor / Landmark (optional)"
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6E2] bg-white text-[12px] text-[#181C19] placeholder:text-[#9CA39E] focus:outline-none focus:border-[var(--theme-primary)]"
                    />

                    {quoteError && <p className="text-[11px] text-rose-600">{quoteError}</p>}
                  </div>
                )}

                {/* Contact Details (Name + WhatsApp) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    maxLength={50}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={isPostage ? 'Your name *' : 'Your name'}
                    className="h-9 px-2.5 rounded-lg border border-[#E2E6E2] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[#9CA39E] focus:outline-none focus:border-[var(--theme-primary)]"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={12}
                    value={customerPhone}
                    onChange={(e) =>
                      setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 12))
                    }
                    placeholder={needsShippingDetails ? 'WhatsApp / Phone *' : 'WhatsApp / Phone'}
                    className="h-9 px-2.5 rounded-lg border border-[#E2E6E2] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[#9CA39E] focus:outline-none focus:border-[var(--theme-primary)] tabular-nums"
                  />
                </div>

                {/* Self-Pickup Optional Note & Payment Method */}
                {isPickup && (
                  <>
                    <input
                      type="text"
                      maxLength={30}
                      value={tableOrPickup}
                      onChange={(e) => setTableOrPickup(e.target.value)}
                      placeholder="Preferred pickup time / note (optional)"
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6E2] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[#9CA39E] focus:outline-none focus:border-[var(--theme-primary)]"
                    />
                    <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--theme-rail)] rounded-xl">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('duitnow_qr')}
                        className={`min-h-[36px] rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          paymentMethod === 'duitnow_qr'
                            ? 'bg-white text-[#181C19] shadow-[0_1px_2px_rgba(24,28,25,0.08)]'
                            : 'text-[#5E6660] hover:text-[#181C19]'
                        }`}
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>DuitNow QR</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('counter')}
                        className={`min-h-[36px] rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          paymentMethod === 'counter'
                            ? 'bg-white text-[#181C19] shadow-[0_1px_2px_rgba(24,28,25,0.08)]'
                            : 'text-[#5E6660] hover:text-[#181C19]'
                        }`}
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        <span>Pay on Pickup</span>
                      </button>
                    </div>
                  </>
                )}

                </div>

                {/* Pinned Footer: Order Total Breakdown + Place Order CTA */}
                <div className="pt-3 border-t border-[#ECEFED] space-y-2.5 shrink-0">
                  <div className="space-y-1 text-[12.5px] text-[#5E6660] tabular-nums">
                    <div className="flex items-center justify-between">
                      <span>Subtotal</span>
                      <span className="text-[#181C19]">
                        {currency} {subtotal.toFixed(2)}
                      </span>
                    </div>
                    {discount > 0 && activeVoucher && (
                      <div className="flex items-center justify-between text-[var(--theme-primary)]">
                        <span>Promo ({activeVoucher.code})</span>
                        <span className="font-medium">
                          -{currency} {discount.toFixed(2)}
                        </span>
                      </div>
                    )}
                    {(deliveryFee > 0 || isPostage || isManualRunnerMode) && (
                      <div className="flex items-center justify-between">
                        <span>
                          {isPostage
                            ? `Postage (${postageZone === 'east' ? 'East MY' : 'West MY'})`
                            : isManualRunnerMode
                            ? 'Runner Delivery'
                            : isLalamoveMode
                            ? 'Lalamove Delivery'
                            : 'Delivery Fee'}
                        </span>
                        <span className="text-[#181C19]">
                          {isManualRunnerMode
                            ? 'Confirmed via WhatsApp'
                            : deliveryFee > 0
                            ? `${currency} ${deliveryFee.toFixed(2)}`
                            : 'FREE'}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-1.5 border-t border-[#F0F2F0] text-[14px] font-bold text-[#181C19]">
                      <span className="font-display">Total</span>
                      <span>
                        {currency} {grandTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {submitError && (
                    <p className="text-[11.5px] text-rose-600 text-center">{submitError}</p>
                  )}

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handlePlaceOrder}
                    className="w-full h-[46px] px-4 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[13px] font-semibold flex items-center justify-between active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <span className="flex items-center gap-2">
                      {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{isSubmitting ? 'Placing Order...' : 'Place Order'}</span>
                    </span>
                    <span className="tabular-nums">
                      {currency} {grandTotal.toFixed(2)}
                    </span>
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
