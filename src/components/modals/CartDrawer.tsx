import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Bike,
  Check,
  ExternalLink,
  Loader2,
  MapPin,
  Minus,
  Package,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { WhatsAppIcon } from '../icons/WhatsAppIcon';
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
  onOrderPlaced?: (order: PlacedOrder) => void;
  onClose: () => void;
  showFirstAddInfo?: boolean;
  onDismissFirstAddInfo?: () => void;
  variant?: 'modal' | 'panel';
}

type CheckoutStep = 'bag' | 'details' | 'review';

const STEPS: Array<{ id: CheckoutStep; num: number; label: string }> = [
  { id: 'bag', num: 1, label: 'Bag' },
  { id: 'details', num: 2, label: 'Delivery' },
  { id: 'review', num: 3, label: 'Review' },
];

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
  onOrderPlaced,
  onClose,
  showFirstAddInfo = false,
  onDismissFirstAddInfo,
  variant = 'modal',
}) => {
  const isPanel = variant === 'panel';
  const [step, setStep] = useState<CheckoutStep>('bag');
  const [promoInput, setPromoInput] = useState(appliedPromoCode ?? '');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [validatedVoucher, setValidatedVoucher] = useState<Voucher | null>(null);
  const savedDelivery = useMemo(() => loadSavedDelivery(), []);

  const pickupEnabled = storeInfo?.pickupEnabled ?? true;
  const postageEnabled = Boolean(storeInfo?.postageEnabled);
  const deliveryEnabled = Boolean(storeInfo?.deliveryEnabled);
  const deliveryMode: 'self' | 'runner_manual' | 'lalamove' =
    storeInfo?.deliveryMode ?? (storeInfo?.lalamoveEnabled ? 'lalamove' : 'self');
  const activeMethods = useMemo<Array<'postage' | 'delivery' | 'pickup'>>(() => {
    const list: Array<'postage' | 'delivery' | 'pickup'> = [
      ...(postageEnabled ? (['postage'] as const) : []),
      ...(deliveryEnabled ? (['delivery'] as const) : []),
      ...(pickupEnabled ? (['pickup'] as const) : []),
    ];
    return list.length > 0 ? list : ['pickup'];
  }, [postageEnabled, deliveryEnabled, pickupEnabled]);

  const userPickedFulfillment = useRef(false);
  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery' | 'postage'>(
    () => activeMethods[0]
  );

  // Sync default fulfillment method once live storeInfo arrives (if user hasn't picked one yet)
  useEffect(() => {
    if (!activeMethods.includes(fulfillmentType) || !userPickedFulfillment.current) {
      setFulfillmentType(activeMethods[0]);
    }
  }, [activeMethods, fulfillmentType]);

  // Sync promo input when appliedPromoCode updates externally
  useEffect(() => {
    setPromoInput(appliedPromoCode ?? '');
  }, [appliedPromoCode]);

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
  const [placedItemsSnapshot, setPlacedItemsSnapshot] = useState<CartItem[]>([]);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [proofUploaded, setProofUploaded] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Return to step 1 if bag becomes empty while on later steps
  useEffect(() => {
    if (items.length === 0 && !placedOrder && step !== 'bag') {
      setStep('bag');
      setSubmitError(null);
    }
  }, [items.length, placedOrder, step]);

  const currency = storeInfo?.currency ?? 'RM';
  const isStoreOpen = storeInfo?.isOpen !== false;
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

  const deliveryFee =
    items.length === 0
      ? 0
      : isDelivery
      ? isLalamoveMode
        ? (deliveryQuote?.deliveryFeeSen ?? 0) / 100
        : isManualRunnerMode
        ? 0
        : selfDeliveryFeeSen / 100
      : isPostage
      ? postageFeeSen / 100
      : 0;
  const grandTotal = Math.max(0, subtotal - discount) + deliveryFee;

  const freePostageMin =
    postageEnabled && freePostageMinSen && freePostageMinSen > 0
      ? freePostageMinSen / 100
      : null;
  const remainingForFreePostage =
    freePostageMin !== null ? Math.max(0, freePostageMin - subtotal) : null;

  const formattedPostageAddress = [
    addressQuery.trim(),
    [shippingPostcode.trim(), shippingCity.trim()].filter(Boolean).join(' '),
    shippingState,
  ]
    .filter(Boolean)
    .join(', ');

  const currentStepIndex = STEPS.findIndex((s) => s.id === step);

  const validateDetailsStep = (): string | null => {
    if (isDelivery) {
      if (!customerPhone.trim()) {
        return 'WhatsApp / phone number is required for delivery.';
      }
      if (!selectedAddress && !addressQuery.trim()) {
        return 'Please enter your delivery address.';
      }
      if (isLalamoveMode && !deliveryQuote) {
        return 'Please tap Find and select your address to calculate the rider fee.';
      }
    }
    if (isPostage) {
      if (!customerName.trim()) {
        return 'Please enter your name for the shipping label.';
      }
      if (!customerPhone.trim()) {
        return 'WhatsApp / phone number is required for courier updates.';
      }
      if (!addressQuery.trim() || !shippingPostcode.trim()) {
        return 'Please enter your street address and postcode.';
      }
    }
    return null;
  };

  const handleGoToStep = (target: CheckoutStep) => {
    if (placedOrder) return;
    if (target === 'bag') {
      setSubmitError(null);
      setStep('bag');
      return;
    }
    if (items.length === 0) {
      setSubmitError('Add at least one item to continue.');
      return;
    }
    if (!isStoreOpen) {
      setSubmitError('Store is currently closed.');
      return;
    }
    if (target === 'details') {
      setSubmitError(null);
      setStep('details');
      return;
    }
    if (target === 'review') {
      const err = validateDetailsStep();
      if (err) {
        setSubmitError(err);
        if (step !== 'details') setStep('details');
        return;
      }
      setSubmitError(null);
      setStep('review');
    }
  };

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
    if (!isStoreOpen) {
      setSubmitError('Store is currently closed.');
      return;
    }
    if (items.length === 0) {
      setSubmitError('Add at least one item to place an order.');
      return;
    }
    const validationErr = validateDetailsStep();
    if (validationErr) {
      setSubmitError(validationErr);
      setStep('details');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    const itemsSnapshot = [...items];
    try {
      const order = await createOrderApi({
        items: itemsSnapshot.map((item) => ({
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

      setPlacedItemsSnapshot(itemsSnapshot);
      setPlacedOrder(order);
      onOrderPlaced?.(order);
      onClearBag();
      onApplyPromo(null);
      setValidatedVoucher(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place order right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAfterOrder = (closeAfter: boolean) => {
    setPlacedOrder(null);
    setPlacedItemsSnapshot([]);
    setProofUploaded(false);
    setProofError(null);
    setSubmitError(null);
    setStep('bag');
    if (closeAfter && !isPanel) {
      onClose();
    }
  };

  const handleCloseDrawer = () => {
    if (placedOrder) {
      handleResetAfterOrder(true);
      return;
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

  // =========================================================================
  // MULTI-STEP PROGRESS INDICATOR (CLEAN ARCHITECTURAL BAR, ZERO PILLS)
  // =========================================================================
  const renderStepBar = () => {
    if (placedOrder) return null;
    return (
      <nav
        aria-label="Order form steps"
        className="grid grid-cols-3 border-b border-[var(--theme-border)] bg-[var(--theme-page)] shrink-0"
      >
        {STEPS.map((s, idx) => {
          const isCurrent = s.id === step;
          const isCompleted = idx < currentStepIndex;
          const isClickable =
            idx < currentStepIndex ||
            (idx === currentStepIndex + 1 && items.length > 0 && isStoreOpen);

          return (
            <button
              key={s.id}
              type="button"
              disabled={!isClickable && !isCurrent}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => {
                if (!isCurrent) handleGoToStep(s.id);
              }}
              className={`relative h-9 px-2 flex items-center justify-center gap-1.5 text-[11.5px] whitespace-nowrap transition-colors ${
                isCurrent
                  ? 'text-[var(--theme-ink)] font-bold'
                  : isCompleted
                  ? 'text-[var(--theme-ink)] font-semibold hover:bg-[var(--theme-rail)]/70 cursor-pointer'
                  : isClickable
                  ? 'text-[var(--theme-muted)] font-medium hover:text-[var(--theme-ink)] hover:bg-[var(--theme-rail)]/50 cursor-pointer'
                  : 'text-[var(--theme-subtle)] opacity-55 font-medium cursor-not-allowed'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full text-[9.5px] font-bold flex items-center justify-center tabular-nums shrink-0 transition-colors ${
                  isCurrent
                    ? 'bg-[var(--theme-primary)] text-white'
                    : isCompleted
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[var(--theme-rail)] text-[var(--theme-subtle)]'
                }`}
              >
                {isCompleted ? <Check className="w-2.5 h-2.5 stroke-[2.8]" /> : s.num}
              </span>
              <span>{s.label}</span>
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 bottom-0 h-[2px] transition-colors ${
                  isCurrent
                    ? 'bg-[var(--theme-primary)]'
                    : isCompleted
                    ? 'bg-emerald-600/35'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </nav>
    );
  };

  // =========================================================================
  // FREE POSTAGE NOTICE (SHARED ACROSS DESKTOP PANEL & MOBILE SHEET)
  // =========================================================================
  const showPostageProgress =
    !placedOrder &&
    remainingForFreePostage !== null &&
    freePostageMin !== null &&
    items.length > 0 &&
    (step === 'bag' || isPostage);

  const renderPostageProgress = () => {
    if (!showPostageProgress || remainingForFreePostage === null) {
      return null;
    }

    const isUnlocked = remainingForFreePostage <= 0;

    return (
      <div
        role="status"
        aria-live="polite"
        className={`px-3.5 py-2 border-b shrink-0 flex items-center gap-2 transition-colors ${
          isUnlocked
            ? 'bg-emerald-50/75 border-emerald-200/80 text-emerald-800'
            : 'bg-[var(--theme-page)] border-[var(--theme-border)] text-[var(--theme-ink)]'
        }`}
      >
        {isUnlocked ? (
          <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.6] shrink-0" aria-hidden="true" />
        ) : (
          <Truck className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0" aria-hidden="true" />
        )}
        <p className="text-[11.5px] leading-snug truncate">
          {isUnlocked ? (
            <span className="font-semibold">Free postage unlocked</span>
          ) : (
            <>
              Add{' '}
              <span className="font-bold text-[var(--theme-primary)] tabular-nums">
                {currency} {remainingForFreePostage.toFixed(2)}
              </span>{' '}
              more for free postage
            </>
          )}
        </p>
      </div>
    );
  };

  // =========================================================================
  // STEP 1: BAG REVIEW + PROMO CODE
  // =========================================================================
  const renderStep1Bag = () => (
    <>
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-3.5 py-3">
        {items.length === 0 ? (
          <div className="space-y-3">
            {/* Empty Cart Notice */}
            <div className="rounded-xl border border-dashed border-[var(--theme-border-strong)] bg-[var(--theme-page)] px-3 py-2.5 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[var(--theme-rail)] text-[var(--theme-subtle)] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-3.5 h-3.5 stroke-[1.9]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[var(--theme-ink)] leading-snug">
                  Your cart is empty
                </p>
                <p className="text-[11px] text-[var(--theme-subtle)] leading-snug">
                  {isPanel
                    ? 'Select any item on the left to start.'
                    : 'Select any item from the store to start.'}
                </p>
              </div>
            </div>

            {/* Fulfillment Methods */}
            <div className="space-y-1">
              <h3 className="text-[11px] font-semibold text-[var(--theme-muted)]">
                Fulfillment
              </h3>
              <div className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-rail)]/55 divide-y divide-[var(--theme-border)]">
                {pickupEnabled && (
                  <div className="px-2.5 py-2 flex items-start gap-2">
                    <Store
                      className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[var(--theme-ink)]">
                          Self-Pickup
                        </span>
                        <span className="text-[10.5px] font-semibold text-[var(--theme-primary)] shrink-0">
                          Free
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--theme-muted)] mt-0.5 leading-snug">
                        {storeInfo?.pickupAddress || 'Collect at store'}
                      </p>
                      {pickupMapsUrl && (
                        <a
                          href={pickupMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--theme-primary)] hover:underline"
                        >
                          <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>View on Maps</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {deliveryEnabled && (
                  <div className="px-2.5 py-2 flex items-start gap-2">
                    <Bike
                      className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[var(--theme-ink)]">
                          Delivery
                        </span>
                        <span className="text-[10.5px] font-semibold text-[var(--theme-ink)] tabular-nums shrink-0">
                          {deliveryMode === 'lalamove'
                            ? 'Live quote'
                            : deliveryMode === 'runner_manual'
                            ? 'Via WhatsApp'
                            : selfDeliveryFeeSen > 0
                            ? `${currency} ${(selfDeliveryFeeSen / 100).toFixed(2)}`
                            : 'Free'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--theme-muted)] mt-0.5 leading-snug">
                        {storeInfo?.deliveryAreaNote || 'Same-day local rider delivery'}
                      </p>
                    </div>
                  </div>
                )}

                {postageEnabled && (
                  <div className="px-2.5 py-2 flex items-start gap-2">
                    <Package
                      className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[var(--theme-ink)]">
                          Postage
                        </span>
                        <span className="text-[10.5px] font-semibold text-[var(--theme-ink)] tabular-nums shrink-0">
                          From {currency} {(postageWestSen / 100).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--theme-muted)] mt-0.5 leading-snug tabular-nums">
                        West MY {currency} {(postageWestSen / 100).toFixed(2)} · East MY {currency}{' '}
                        {(postageEastSen / 100).toFixed(2)}
                      </p>
                      {freePostageMin !== null && (
                        <p className="text-[10.5px] font-semibold text-[var(--theme-primary)] mt-0.5 tabular-nums">
                          Free over {currency} {freePostageMin.toFixed(2)}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Methods */}
            <div className="space-y-1">
              <h3 className="text-[11px] font-semibold text-[var(--theme-muted)]">
                Payment
              </h3>
              <div className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-rail)]/55 divide-y divide-[var(--theme-border)]">
                <div className="px-2.5 py-2 flex items-start gap-2">
                  <QrCode
                    className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-[12px] font-semibold text-[var(--theme-ink)] block">
                      DuitNow QR / Bank Transfer
                    </span>
                    <p className="text-[11px] text-[var(--theme-muted)] mt-0.5 leading-snug">
                      {storeInfo?.duitnowLabel || 'Instant transfer with receipt upload'}
                    </p>
                  </div>
                </div>

                {pickupEnabled && (
                  <div className="px-2.5 py-2 flex items-start gap-2">
                    <Banknote
                      className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[12px] font-semibold text-[var(--theme-ink)] block">
                        Pay on Pickup
                      </span>
                      <p className="text-[11px] text-[var(--theme-muted)] mt-0.5 leading-snug">
                        Cash or QR upon collection
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[var(--theme-border)]">
            {items.map((item) => {
              const thumbUrl = item.imageUrl ?? itemsById?.[item.id]?.imageUrl ?? null;
              return (
                <div key={item.uid} className="flex items-center justify-between gap-2.5 py-2.5 first:pt-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-lg border border-[var(--theme-border)] bg-[var(--theme-card)] overflow-hidden shrink-0 flex items-center justify-center">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 [&>div]:!h-10 [&>div]:!w-10 [&>div]:!rounded-lg [&_svg]:!w-6 [&_svg]:!h-6">
                          <ProductIllustration type={item.illustration} />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="font-display text-[12.5px] font-semibold text-[var(--theme-ink)] leading-snug truncate">
                        {item.title}
                      </h4>
                      {(item.optionSummary || item.temp || item.size || item.sweetness || item.milk) && (
                        <p className="text-[10.5px] text-[var(--theme-subtle)] leading-snug truncate">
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
                      )}
                      {item.notes && (
                        <p className="text-[10.5px] text-[var(--theme-subtle)] italic truncate">
                          “{item.notes}”
                        </p>
                      )}
                      <p className="text-[12px] font-bold text-[var(--theme-ink)] mt-0.5 tabular-nums">
                        {currency} {(item.price * item.qty).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center rounded-lg border border-[var(--theme-border)] bg-[var(--theme-page)] p-0.5 shrink-0">
                    <button
                      type="button"
                      aria-label={item.qty === 1 ? 'Remove item' : 'Decrease quantity'}
                      onClick={() => onUpdateQty(item.uid, -1)}
                      className="w-6.5 h-6.5 rounded-md hover:bg-[var(--theme-rail)] flex items-center justify-center text-[var(--theme-muted)] hover:text-[var(--theme-ink)] transition-colors cursor-pointer"
                    >
                      {item.qty === 1 ? (
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      ) : (
                        <Minus className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span className="w-5.5 text-center text-[12px] font-bold text-[var(--theme-ink)] tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => onUpdateQty(item.uid, 1)}
                      className="w-6.5 h-6.5 rounded-md hover:bg-[var(--theme-rail)] flex items-center justify-center text-[var(--theme-muted)] hover:text-[var(--theme-ink)] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {items.length > 0 && showFirstAddInfo && (
        <div className="px-3.5 pb-3 pt-1 shrink-0">
          <div
            role="status"
            className="rounded-xl border border-[var(--theme-border-strong)] bg-[var(--theme-rail)]/70 px-3 py-2.5"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--theme-border)]">
              <span className="text-[11.5px] font-bold text-[var(--theme-ink)] tracking-tight">
                Fulfillment &amp; Payment
              </span>
              <button
                type="button"
                onClick={onDismissFirstAddInfo}
                aria-label="Close fulfillment and payment info"
                className="w-5 h-5 -mr-0.5 rounded-md text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] hover:bg-[var(--theme-page)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-2 space-y-1.5 text-[11px] leading-snug">
              <div className="flex items-start gap-2">
                <Truck
                  className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 text-[var(--theme-muted)] tabular-nums">
                  <span className="font-semibold text-[var(--theme-ink)]">Available: </span>
                  {[
                    pickupEnabled ? 'Self-Pickup (Free)' : null,
                    deliveryEnabled
                      ? deliveryMode === 'lalamove'
                        ? 'Delivery (Live quote)'
                        : deliveryMode === 'runner_manual'
                        ? 'Delivery (Via WhatsApp)'
                        : selfDeliveryFeeSen > 0
                        ? `Delivery (${currency} ${(selfDeliveryFeeSen / 100).toFixed(2)})`
                        : 'Delivery (Free)'
                      : null,
                    postageEnabled
                      ? `Postage (from ${currency} ${(postageWestSen / 100).toFixed(2)}${
                          freePostageMin !== null
                            ? `, free over ${currency} ${freePostageMin.toFixed(2)}`
                            : ''
                        })`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>

              <div className="flex items-start gap-2">
                <QrCode
                  className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 text-[var(--theme-muted)]">
                  <span className="font-semibold text-[var(--theme-ink)]">Pay via: </span>
                  DuitNow QR / Bank Transfer
                  {pickupEnabled ? ' · Pay on Pickup' : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 1 Footer */}
      <div className="border-t border-[var(--theme-border)] px-3.5 py-3 bg-[var(--theme-rail)]/45 space-y-2.5 shrink-0">
        {items.length > 0 && (
          <>
            <div>
              <form
                onSubmit={handleApplyCode}
                className="flex items-center gap-1.5 h-8.5 px-2.5 rounded-lg border border-[var(--theme-border)] bg-white focus-within:border-[var(--theme-primary)] transition-colors"
              >
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value);
                    setPromoError(null);
                  }}
                  placeholder="Promo code (e.g. WELCOME10)"
                  className="flex-1 min-w-0 bg-transparent text-[12px] font-medium text-[var(--theme-ink)] placeholder:font-normal placeholder:text-[var(--theme-subtle)] focus:outline-none uppercase"
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 rounded-md text-[11.5px] font-semibold text-[var(--theme-primary)] hover:bg-[var(--theme-tint)] whitespace-nowrap cursor-pointer transition-colors"
                >
                  Apply
                </button>
              </form>
              {promoError && <p className="text-[10.5px] text-rose-600 mt-1">{promoError}</p>}
            </div>

            <div className="space-y-1 text-[12px] text-[var(--theme-muted)] tabular-nums">
              <div className="flex items-center justify-between">
                <span>Subtotal ({totalCount} {totalCount === 1 ? 'item' : 'items'})</span>
                <span className="font-semibold text-[var(--theme-ink)]">
                  {currency} {subtotal.toFixed(2)}
                </span>
              </div>
              {discount > 0 && activeVoucher && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span className="flex items-center gap-1.5">
                    <span className="font-medium">{activeVoucher.code}</span>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyPromo(null);
                        setValidatedVoucher(null);
                        setPromoInput('');
                      }}
                      className="text-[10.5px] text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </span>
                  <span className="font-semibold">
                    -{currency} {discount.toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {submitError && (
          <p className="text-[11px] text-rose-600 text-center">{submitError}</p>
        )}

        <button
          type="button"
          disabled={items.length === 0 || !isStoreOpen}
          onClick={() => handleGoToStep('details')}
          className="w-full h-11 px-3.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[13px] font-bold flex items-center justify-between active:scale-[0.99] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span>
            {!isStoreOpen
              ? 'Store Closed'
              : items.length === 0
              ? 'Add Items to Order'
              : 'Next: Delivery'}
          </span>
          <span className="flex items-center gap-1.5 tabular-nums">
            {items.length > 0 && (
              <span>
                {currency} {Math.max(0, subtotal - discount).toFixed(2)}
              </span>
            )}
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </>
  );

  // =========================================================================
  // STEP 2: FULFILLMENT & CUSTOMER DETAILS
  // =========================================================================
  const renderStep2Details = () => (
    <>
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 no-scrollbar px-3.5 py-3">
        {/* Fulfillment Method Switcher */}
        {activeMethods.length > 1 && (
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-[var(--theme-muted)]">
              Fulfillment
            </label>
            <div
              className={`grid gap-0.5 p-0.5 bg-[var(--theme-rail)] rounded-lg border border-[var(--theme-border)] ${
                activeMethods.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              {postageEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    userPickedFulfillment.current = true;
                    setFulfillmentType('postage');
                    setPaymentMethod('duitnow_qr');
                    setSubmitError(null);
                  }}
                  className={`h-8 rounded-md text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                    isPostage
                      ? 'bg-white text-[var(--theme-ink)] shadow-2xs'
                      : 'text-[var(--theme-muted)] hover:text-[var(--theme-ink)]'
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
                    userPickedFulfillment.current = true;
                    setFulfillmentType('delivery');
                    setPaymentMethod('duitnow_qr');
                    setSubmitError(null);
                  }}
                  className={`h-8 rounded-md text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                    isDelivery
                      ? 'bg-white text-[var(--theme-ink)] shadow-2xs'
                      : 'text-[var(--theme-muted)] hover:text-[var(--theme-ink)]'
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
                    userPickedFulfillment.current = true;
                    setFulfillmentType('pickup');
                    setSubmitError(null);
                  }}
                  className={`h-8 rounded-md text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                    isPickup
                      ? 'bg-white text-[var(--theme-ink)] shadow-2xs'
                      : 'text-[var(--theme-muted)] hover:text-[var(--theme-ink)]'
                  }`}
                >
                  <Store className="w-3.5 h-3.5 shrink-0" />
                  <span>Pickup</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* SELF-PICKUP: Seller Pickup Location */}
        {isPickup && (
          <div className="p-3 rounded-xl bg-[var(--theme-rail)]/65 border border-[var(--theme-border)] space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-[var(--theme-muted)] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0" />
                  Pickup Location
                </span>
                <p className="text-[12.5px] font-semibold text-[var(--theme-ink)] mt-1 leading-snug">
                  {storeInfo?.pickupAddress || storeInfo?.name || 'Store location'}
                </p>
                {storeInfo?.pickupInstructions && (
                  <p className="text-[11.5px] text-[var(--theme-muted)] mt-1 leading-snug">
                    {storeInfo.pickupInstructions}
                  </p>
                )}
              </div>
              {pickupMapsUrl && (
                <a
                  href={pickupMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 h-8 px-2.5 rounded-lg bg-white border border-[var(--theme-border-strong)] hover:border-[var(--theme-primary)] text-[11px] font-semibold text-[var(--theme-primary)] flex items-center gap-1"
                >
                  <span>Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* POSTAGE: Shipping Address */}
        {isPostage && (
          <div className="space-y-2 p-3 rounded-xl bg-[var(--theme-rail)]/65 border border-[var(--theme-border)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-semibold text-[var(--theme-ink)]">
                Shipping Address
              </span>
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  qualifiesFreePostage ? 'text-emerald-700' : 'text-[var(--theme-primary)]'
                }`}
              >
                {postageZone === 'east' ? 'East MY' : 'West MY'} ·{' '}
                {qualifiesFreePostage
                  ? 'FREE'
                  : `${currency} ${(postageFeeSen / 100).toFixed(2)}`}
              </span>
            </div>

            <input
              type="text"
              value={addressQuery}
              onChange={(e) => {
                setAddressQuery(e.target.value);
                setSubmitError(null);
              }}
              placeholder="House / Unit no. & Street address *"
              className="w-full h-9 px-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)]"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={shippingPostcode}
                onChange={(e) => {
                  setShippingPostcode(e.target.value);
                  setSubmitError(null);
                }}
                placeholder="Postcode *"
                className="h-9 px-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)] tabular-nums"
              />
              <input
                type="text"
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                placeholder="City"
                className="h-9 px-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)]"
              />
            </div>

            <select
              value={shippingState}
              onChange={(e) => setShippingState(e.target.value)}
              aria-label="Shipping state"
              className="w-full h-9 px-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] text-[var(--theme-ink)] focus:outline-none focus:border-[var(--theme-primary)]"
            >
              {MY_STATES.map((st) => (
                <option key={st.name} value={st.name}>
                  {st.name} ({st.zone === 'east' ? 'East MY' : 'West MY'})
                </option>
              ))}
            </select>

            {totalWeightGrams > 0 && (
              <div className="flex items-center justify-between pt-1 border-t border-[var(--theme-border)] text-[11px] text-[var(--theme-muted)] tabular-nums">
                <span>Est. parcel weight</span>
                <strong className="text-[var(--theme-ink)]">{formatWeight(totalWeightGrams)}</strong>
              </div>
            )}
          </div>
        )}

        {/* LOCAL DELIVERY: Delivery Address */}
        {isDelivery && (
          <div className="space-y-2 p-3 rounded-xl bg-[var(--theme-rail)]/65 border border-[var(--theme-border)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-semibold text-[var(--theme-ink)]">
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
              <p className="text-[11px] text-[var(--theme-muted)] bg-white border border-[var(--theme-border)] rounded-lg px-2.5 py-1.5">
                Coverage: <strong className="text-[var(--theme-ink)]">{storeInfo.deliveryAreaNote}</strong>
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
                  setSubmitError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && isLalamoveMode) {
                    e.preventDefault();
                    handleSearchAddress();
                  }
                }}
                placeholder="Delivery address + postcode *"
                className="flex-1 h-9 px-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)]"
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
              <div className="divide-y divide-[var(--theme-border)] bg-white rounded-lg border border-[var(--theme-border)] max-h-32 overflow-y-auto">
                {addressResults.map((r) => (
                  <button
                    key={`${r.lat}-${r.lng}`}
                    type="button"
                    onClick={() => handlePickAddress(r)}
                    className="w-full px-2.5 py-2 text-left text-[11px] text-[var(--theme-ink)] hover:bg-[var(--theme-rail)] cursor-pointer line-clamp-2"
                  >
                    {r.address}
                  </button>
                ))}
              </div>
            )}

            {quoting && (
              <p className="text-[11px] text-[var(--theme-muted)] flex items-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin" />
                Checking rider fee...
              </p>
            )}

            {isManualRunnerMode && (
              <p className="text-[11px] text-[var(--theme-muted)]">
                Seller will arrange a runner (GrabExpress / Lalamove) and confirm the rider fee via WhatsApp.
              </p>
            )}

            <input
              type="text"
              maxLength={140}
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder="Unit / Floor / Landmark (optional)"
              className="w-full h-9 px-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)]"
            />

            {quoteError && <p className="text-[11px] text-rose-600">{quoteError}</p>}
          </div>
        )}

        {/* Contact Details */}
        <div className="space-y-2">
          <label className="block text-[11.5px] font-semibold text-[var(--theme-muted)]">
            Contact Details
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={50}
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                setSubmitError(null);
              }}
              placeholder={isPostage ? 'Your name *' : 'Your name'}
              className="h-9 px-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)]"
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={12}
              value={customerPhone}
              onChange={(e) => {
                setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 12));
                setSubmitError(null);
              }}
              placeholder={needsShippingDetails ? 'WhatsApp / Phone *' : 'WhatsApp / Phone'}
              className="h-9 px-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)] tabular-nums"
            />
          </div>

          {isPickup && (
            <input
              type="text"
              maxLength={30}
              value={tableOrPickup}
              onChange={(e) => setTableOrPickup(e.target.value)}
              placeholder="Preferred pickup time / note (optional)"
              className="w-full h-9 px-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] text-[var(--theme-ink)] placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)]"
            />
          )}
        </div>
      </div>

      {/* Step 2 Footer */}
      <div className="border-t border-[var(--theme-border)] px-3.5 py-3 bg-[var(--theme-rail)]/45 space-y-2 shrink-0">
        {submitError && (
          <p className="text-[11px] text-rose-600 text-center">{submitError}</p>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleGoToStep('bag')}
            className="h-11 px-3 rounded-xl border border-[var(--theme-border-strong)] bg-white hover:bg-[var(--theme-rail)] text-[var(--theme-ink)] text-[12px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={() => handleGoToStep('review')}
            className="flex-1 h-11 px-3.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[13px] font-bold flex items-center justify-between active:scale-[0.99] transition-all cursor-pointer"
          >
            <span>Next: Review &amp; Pay</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </>
  );

  // =========================================================================
  // STEP 3: REVIEW & PAYMENT
  // =========================================================================
  const renderStep3Review = () => {
    const fulfillmentSummaryTitle = isPostage
      ? `Postage (${postageZone === 'east' ? 'East MY' : 'West MY'})`
      : isDelivery
      ? isManualRunnerMode
        ? 'Local Runner Delivery'
        : isLalamoveMode
        ? 'Lalamove Delivery'
        : 'Local Delivery'
      : 'Self-Pickup';

    const fulfillmentAddressLine = isPostage
      ? formattedPostageAddress
      : isDelivery
      ? selectedAddress?.address || addressQuery.trim()
      : storeInfo?.pickupAddress || storeInfo?.name || 'Store location';

    return (
      <>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 no-scrollbar px-3.5 py-3">
          {/* Delivery & Contact Summary */}
          <div className="p-3 rounded-xl bg-[var(--theme-rail)]/65 border border-[var(--theme-border)] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--theme-muted)]">
                {fulfillmentSummaryTitle}
              </span>
              <button
                type="button"
                onClick={() => handleGoToStep('details')}
                className="text-[11px] font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>
            <p className="text-[12px] font-semibold text-[var(--theme-ink)] leading-snug">
              {fulfillmentAddressLine}
            </p>
            {(customerName.trim() || customerPhone.trim()) && (
              <p className="text-[11px] text-[var(--theme-muted)] tabular-nums">
                {[customerName.trim(), customerPhone.trim()].filter(Boolean).join(' · ')}
              </p>
            )}
            {isPickup && tableOrPickup.trim() && (
              <p className="text-[11px] text-[var(--theme-subtle)]">
                Note: {tableOrPickup.trim()}
              </p>
            )}
            {needsShippingDetails && deliveryNotes.trim() && (
              <p className="text-[11px] text-[var(--theme-subtle)]">
                Note: {deliveryNotes.trim()}
              </p>
            )}
          </div>

          {/* Payment Method Selection */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-[var(--theme-muted)]">
              Payment Method
            </label>
            {isPickup ? (
              <div className="grid grid-cols-2 gap-0.5 p-0.5 bg-[var(--theme-rail)] rounded-lg">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('duitnow_qr')}
                  className={`h-7.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'duitnow_qr'
                      ? 'bg-white text-[var(--theme-ink)] shadow-2xs'
                      : 'text-[var(--theme-muted)] hover:text-[var(--theme-ink)]'
                  }`}
                >
                  <QrCode className="w-3 h-3" />
                  <span>DuitNow QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('counter')}
                  className={`h-7.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'counter'
                      ? 'bg-white text-[var(--theme-ink)] shadow-2xs'
                      : 'text-[var(--theme-muted)] hover:text-[var(--theme-ink)]'
                  }`}
                >
                  <Banknote className="w-3 h-3" />
                  <span>Pay on Pickup</span>
                </button>
              </div>
            ) : (
              <div className="px-2.5 py-2 rounded-xl bg-[var(--theme-rail)] border border-[var(--theme-border)] flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[var(--theme-ink)] flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
                  DuitNow QR Transfer
                </span>
                <span className="text-[10.5px] text-[var(--theme-subtle)]">QR shown next</span>
              </div>
            )}
          </div>

          {/* Compact Order Items List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-semibold text-[var(--theme-muted)]">
                Items ({totalCount})
              </span>
              <button
                type="button"
                onClick={() => handleGoToStep('bag')}
                className="text-[11.5px] font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>
            <div className="divide-y divide-[var(--theme-border)] border-t border-[var(--theme-border)]">
              {items.map((item) => (
                <div key={item.uid} className="py-2 flex items-start justify-between gap-3 text-[12px]">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[var(--theme-ink)] truncate">
                      <span className="tabular-nums font-semibold">{item.qty}×</span> {item.title}
                    </p>
                    {item.optionSummary && (
                      <p className="text-[11px] text-[var(--theme-subtle)] truncate">
                        {item.optionSummary}
                      </p>
                    )}
                  </div>
                  <span className="font-semibold text-[var(--theme-ink)] tabular-nums shrink-0">
                    {currency} {(item.price * item.qty).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Step 3 Footer: Total Breakdown + Back & Place Order */}
        <div className="border-t border-[var(--theme-border)] px-3.5 py-3 bg-[var(--theme-rail)]/45 space-y-2 shrink-0">
          <div className="space-y-1 text-[12px] text-[var(--theme-muted)] tabular-nums">
            <div className="flex items-center justify-between">
              <span>Subtotal</span>
              <span className="text-[var(--theme-ink)]">
                {currency} {subtotal.toFixed(2)}
              </span>
            </div>
            {discount > 0 && activeVoucher && (
              <div className="flex items-center justify-between text-emerald-700">
                <span>Promo ({activeVoucher.code})</span>
                <span className="font-semibold">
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
                <span
                  className={
                    !isManualRunnerMode && deliveryFee === 0
                      ? 'font-semibold text-emerald-700'
                      : 'text-[var(--theme-ink)]'
                  }
                >
                  {isManualRunnerMode
                    ? 'Via WhatsApp'
                    : deliveryFee > 0
                    ? `${currency} ${deliveryFee.toFixed(2)}`
                    : 'FREE'}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1.5 border-t border-[var(--theme-border)] text-[13.5px] font-bold text-[var(--theme-ink)]">
              <span className="font-display">Total</span>
              <span>
                {currency} {grandTotal.toFixed(2)}
              </span>
            </div>
          </div>

          {submitError && (
            <p className="text-[11px] text-rose-600 text-center">{submitError}</p>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleGoToStep('details')}
              className="h-11 px-3 rounded-xl border border-[var(--theme-border-strong)] bg-white hover:bg-[var(--theme-rail)] text-[var(--theme-ink)] text-[12px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting || items.length === 0 || !isStoreOpen}
              onClick={handlePlaceOrder}
              className="flex-1 h-11 px-3.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[13px] font-bold flex items-center justify-between active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
            >
              <span className="flex items-center gap-1.5">
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSubmitting ? 'Placing...' : 'Place Order'}</span>
              </span>
              <span className="tabular-nums">
                {currency} {grandTotal.toFixed(2)}
              </span>
            </button>
          </div>
        </div>
      </>
    );
  };

  // =========================================================================
  // ORDER CONFIRMED VIEW
  // =========================================================================
  const renderPlacedOrderView = () => {
    if (!placedOrder) return null;
    const confirmedCount = placedItemsSnapshot.reduce((sum, it) => sum + it.qty, 0);

    return (
      <div className="py-4 px-4 text-center flex-1 overflow-y-auto no-scrollbar">
        <div className="w-11 h-11 rounded-full bg-[var(--theme-tint)] text-[var(--theme-primary)] flex items-center justify-center mx-auto">
          <Check className="w-5 h-5 stroke-[2.4]" />
        </div>

        <p className="text-[11px] font-medium text-[var(--theme-subtle)] mt-3">
          Order Confirmed · Order Ref
        </p>
        <h3 className="font-display text-[30px] font-bold text-[var(--theme-ink)] tracking-tight mt-0.5 tabular-nums">
          {placedOrder.queueNumber}
        </h3>
        <p className="text-[12.5px] text-[var(--theme-muted)] mt-1 tabular-nums">
          {confirmedCount} {confirmedCount === 1 ? 'item' : 'items'} · {placedOrder.currency}{' '}
          {(placedOrder.totalSen / 100).toFixed(2)}
        </p>

        {placedOrder.paymentMethod === 'duitnow_qr' ? (
          <div className="mt-4 p-4 rounded-xl bg-[var(--theme-rail)] border border-[var(--theme-border)] text-left">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] font-semibold text-[var(--theme-ink)] flex items-center gap-1.5">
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
                className="w-44 h-44 mx-auto my-2 rounded-lg border border-[var(--theme-border)] object-contain bg-white p-1"
              />
            ) : (
              <p className="text-[11.5px] text-[var(--theme-muted)] py-2">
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
                className="mt-2 w-full h-[38px] rounded-lg border border-[var(--theme-border-strong)] bg-white hover:bg-[var(--theme-rail-hover)] text-[var(--theme-ink)] text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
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
          <p className="mt-3 text-[12px] text-[var(--theme-muted)] bg-[var(--theme-rail)] border border-[var(--theme-border)] rounded-xl px-3.5 py-2.5">
            Please pay{' '}
            <strong className="text-[var(--theme-ink)] tabular-nums">
              {placedOrder.currency} {(placedOrder.totalSen / 100).toFixed(2)}
            </strong>{' '}
            upon pickup and show order reference{' '}
            <strong className="text-[var(--theme-ink)]">{placedOrder.queueNumber}</strong>.
          </p>
        )}

        {placedOrder.fulfillmentType === 'pickup' && storeInfo?.pickupAddress && (
          <div className="mt-3 p-3 rounded-xl bg-[var(--theme-rail)] border border-[var(--theme-border)] text-left">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-[var(--theme-muted)] flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[var(--theme-primary)] shrink-0" />
                  Pickup Address
                </span>
                <p className="text-[12px] font-medium text-[var(--theme-ink)] mt-0.5 leading-snug">
                  {storeInfo.pickupAddress}
                </p>
                {storeInfo.pickupInstructions && (
                  <p className="text-[11px] text-[var(--theme-subtle)] mt-0.5">
                    {storeInfo.pickupInstructions}
                  </p>
                )}
              </div>
              {pickupMapsUrl && (
                <a
                  href={pickupMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 h-7 px-2.5 rounded-lg bg-white border border-[var(--theme-border-strong)] hover:border-[var(--theme-primary)] text-[11px] font-semibold text-[var(--theme-primary)] flex items-center gap-1"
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
              items: placedItemsSnapshot.map((it) => ({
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
          className="mt-4 w-full h-[42px] rounded-xl bg-white hover:bg-[var(--theme-rail)] border border-[var(--theme-border-strong)] text-[var(--theme-ink)] text-[12.5px] font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0" />
          <span>{storeInfo?.pickupPhone ? 'Send Order to Seller on WhatsApp' : 'Share Receipt on WhatsApp'}</span>
        </a>

        <div className="mt-3 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleResetAfterOrder(true)}
            className="flex-1 h-[44px] rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[13px] font-semibold cursor-pointer transition-colors"
          >
            Start New Order
          </button>
          {!isPanel && (
            <button
              type="button"
              onClick={() => handleResetAfterOrder(true)}
              className="h-[44px] px-5 rounded-xl border border-[var(--theme-border)] hover:bg-[var(--theme-rail)] text-[var(--theme-ink)] text-[13px] font-medium cursor-pointer transition-colors"
            >
              Done
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderActiveStepContent = () => {
    if (placedOrder) return renderPlacedOrderView();
    if (step === 'bag') return renderStep1Bag();
    if (step === 'details') return renderStep2Details();
    return renderStep3Review();
  };

  // =========================================================================
  // DESKTOP DOCKED MULTI-STEP ORDER FORM PANEL (MATCHES POS TICKET DENSITY)
  // =========================================================================
  if (isPanel) {
    return (
      <aside
        aria-label="Order form"
        className="h-full flex flex-col bg-white overflow-hidden"
      >
        {/* Slim Docked Panel Header (Exact h-11 Flush-Aligned with Category Rail) */}
        <div className="px-3.5 h-11 border-b border-[var(--theme-border)] bg-[var(--theme-rail)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <h2 className="font-display text-[13.5px] font-bold text-[var(--theme-ink)] tracking-[-0.01em] truncate">
              {placedOrder ? 'Order Confirmed' : 'Order Form'}
            </h2>
            {!placedOrder && totalCount > 0 && (
              <span className="text-[11.5px] font-medium text-[var(--theme-subtle)] tabular-nums shrink-0">
                · {totalCount}
              </span>
            )}
          </div>
          {!placedOrder && items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClearBag();
                onApplyPromo(null);
                setValidatedVoucher(null);
                setPromoInput('');
                setSubmitError(null);
                setStep('bag');
              }}
              className="text-[11.5px] font-semibold text-rose-600 hover:underline transition-colors cursor-pointer shrink-0"
            >
              Clear
            </button>
          )}
        </div>

        {/* 3-Step Indicator */}
        {renderStepBar()}

        {/* Free Postage Progress Bar */}
        {renderPostageProgress()}

        {renderActiveStepContent()}
      </aside>
    );
  }

  // =========================================================================
  // RESPONSIVE ON-DEMAND ORDER DRAWER (Bottom Sheet on Mobile, Slide-Over on Desktop)
  // =========================================================================
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex flex-col justify-end md:flex-row md:justify-end"
      onClick={handleCloseDrawer}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-drawer-title"
        className="bg-white text-[#18181B] pb-[env(safe-area-inset-bottom)] flex flex-col shadow-[0_24px_60px_rgba(0,0,0,0.22)] animate-sheet-up md:animate-drawer-left rounded-t-2xl md:rounded-none overflow-hidden w-full md:w-[420px] md:max-w-[92vw] h-[88dvh] sm:h-[84dvh] md:h-dvh border-l border-[#E4E4E7]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Mobile Drag Handle */}
        <div className="pt-2 pb-1 md:hidden shrink-0 bg-[#F7F7F8]">
          <div className="w-9 h-1 bg-[#D4D4D8] rounded-full mx-auto" aria-hidden="true" />
        </div>

        {/* Modal Header */}
        <div className="px-4 h-12 flex items-center justify-between gap-2 border-b border-[#E4E4E7] bg-[#F7F7F8] shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            {step !== 'bag' && !placedOrder && (
              <button
                type="button"
                aria-label="Previous step"
                onClick={() => handleGoToStep(step === 'review' ? 'details' : 'bag')}
                className="w-7 h-7 -ml-1 rounded-lg hover:bg-black/5 flex items-center justify-center text-[var(--theme-muted)] hover:text-[var(--theme-ink)] transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}
            <h3
              id="order-drawer-title"
              className="font-display text-[13.5px] font-bold text-[var(--theme-ink)] tracking-[-0.01em] truncate"
            >
              {placedOrder
                ? 'Order Confirmed'
                : step === 'bag'
                ? 'Order Form'
                : step === 'details'
                ? 'Delivery Details'
                : 'Review & Pay'}
            </h3>
            {!placedOrder && step === 'bag' && totalCount > 0 && (
              <span className="text-[11.5px] font-medium text-[var(--theme-subtle)] tabular-nums shrink-0">
                · {totalCount}
              </span>
            )}
          </div>

          <button
            type="button"
            aria-label="Close order bag"
            onClick={handleCloseDrawer}
            className="w-7 h-7 -mr-1 rounded-lg hover:bg-black/5 flex items-center justify-center text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Step Indicator */}
        {renderStepBar()}

        {/* Free Postage Progress Bar */}
        {renderPostageProgress()}

        {renderActiveStepContent()}
      </div>
    </div>
  );
};
