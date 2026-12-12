import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  Bike,
  CheckCircle2,
  ClipboardList,
  Grid2x2,
  Grid3x3,
  Loader2,
  Minus,
  Package,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { WhatsAppIcon } from '../../components/icons/WhatsAppIcon';
import { ProductIllustration } from '../../components/illustrations/MenuIllustrations';
import { ProductSheet } from '../../components/modals/ProductSheet';
import { calculatePostageSen } from '../../lib/shipping';
import { getPathStoreSlug } from '../../lib/tenantContext';
import { buildWhatsAppUrl, formatOrderReceiptText } from '../../lib/whatsapp';
import type {
  CartItem,
  IllustrationType,
  MenuItem,
  ModifierGroup,
  StoreInfo,
} from '../../types/menu';
import { adminApi, type AdminCategory, type AdminMenuItem } from '../adminApi';

interface PosTabProps {
  currency: string;
  storeName?: string;
  store?: StoreInfo | null;
}

const ORDER_SOURCES = ['WhatsApp', 'Instagram', 'TikTok', 'Phone', 'Other'] as const;

const CASH_PRESETS = [10, 20, 50, 100];
const OFFLINE_POS_QUEUE_KEY = `bleemy_pos_offline_queue_v1_${getPathStoreSlug() || window.location.host}`;

type QueuedPosOrder = {
  localId: string;
  createdAt: string;
  payload: Parameters<typeof adminApi.createPosOrder>[0];
};

function loadOfflineQueue(): QueuedPosOrder[] {
  try {
    const raw = localStorage.getItem(OFFLINE_POS_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QueuedPosOrder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(queue: QueuedPosOrder[]) {
  try {
    localStorage.setItem(OFFLINE_POS_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore quota errors
  }
}

export const PosTab: React.FC<PosTabProps> = ({ currency, storeName, store }) => {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [items, setItems] = useState<AdminMenuItem[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [compactGrid, setCompactGrid] = useState(false);
  const [mobileTicketOpen, setMobileTicketOpen] = useState(false);
  const [customizingProduct, setCustomizingProduct] = useState<MenuItem | null>(null);

  // Refs for scroll-sync between POS Category Strip and Sectioned Product Feed
  const feedRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const categoryBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const isProgrammaticScroll = useRef(false);

  // Current POS Ticket
  const [ticketMode, setTicketMode] = useState<'pos' | 'manual'>('pos');
  const [ticket, setTicket] = useState<CartItem[]>([]);
  const [serviceType, setServiceType] = useState<'In-Store' | 'Pickup'>('In-Store');
  const [manualFulfillment, setManualFulfillment] = useState<'pickup' | 'delivery' | 'postage'>(
    'pickup'
  );
  const [postageZone, setPostageZone] = useState<'west' | 'east'>('west');
  const [orderSource, setOrderSource] = useState<string>('WhatsApp');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryFeeStr, setDeliveryFeeStr] = useState('');
  const [deliveryFeeTouched, setDeliveryFeeTouched] = useState(false);
  const [tableNo, setTableNo] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [discountMode, setDiscountMode] = useState<'rm' | 'pct'>('rm');
  const [discountStr, setDiscountStr] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customPriceStr, setCustomPriceStr] = useState('');
  const [offlineQueue, setOfflineQueue] = useState<QueuedPosOrder[]>(loadOfflineQueue);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'counter' | 'duitnow_qr'>('counter');
  const [markPaid, setMarkPaid] = useState(true);
  const [paymentChoice, setPaymentChoice] = useState<'paid' | 'partial' | 'unpaid'>('paid');
  const [depositPaidStr, setDepositPaidStr] = useState('');
  const [cashReceivedStr, setCashReceivedStr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<{
    queueNumber: string;
    total: number;
    change: number | null;
    offline?: boolean;
    isManual?: boolean;
    customerPhone?: string | null;
    receiptText?: string;
  } | null>(null);

  const loadMenu = useCallback(async () => {
    try {
      const data = await adminApi.getMenu();
      const activeCats = data.categories.filter((c) => c.isActive);
      setCategories(activeCats);
      setItems(data.items.filter((i) => i.isAvailable));
      setModifierGroups(data.modifierGroups);
      setSelectedCatId((prev) =>
        prev && activeCats.some((c) => c.id === prev) ? prev : activeCats[0]?.id ?? ''
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const toMenuItem = (it: AdminMenuItem): MenuItem => ({
    id: it.id,
    tag: it.tag,
    title: it.title,
    price: it.priceSen / 100,
    priceSen: it.priceSen,
    displayPrice: `${currency} ${(it.priceSen / 100).toFixed(2)}`,
    illustration: it.illustrationKey as IllustrationType,
    imageUrl: it.imageUrl,
    description: it.description,
    itemType: it.itemType,
    stockQty: it.stockQty,
    modifierGroupIds: it.modifierGroupIds,
    variants: it.variants,
  });

  const handleTapProduct = (it: AdminMenuItem) => {
    setLastSubmitted(null);
    const hasOptions = (it.variants?.length ?? 0) > 0 || (it.modifierGroupIds?.length ?? 0) > 0;
    if (hasOptions) {
      setCustomizingProduct(toMenuItem(it));
      return;
    }

    // 0 attached options -> 1-tap instant add to POS ticket!
    setTicket((prev) => {
      const existing = prev.find((t) => t.id === it.id && !t.optionSummary && !t.notes);
      if (existing) {
        return prev.map((t) => (t.uid === existing.uid ? { ...t, qty: t.qty + 1 } : t));
      }
      return [
        ...prev,
        {
          uid: `${it.id}-${Date.now()}`,
          id: it.id,
          title: it.title,
          price: it.priceSen / 100,
          itemType: it.itemType,
          modifierOptionIds: [],
          qty: 1,
          illustration: it.illustrationKey as IllustrationType,
        },
      ];
    });
  };

  const handleAddCustomized = (newItem: Omit<CartItem, 'uid'>) => {
    setTicket((prev) => [
      ...prev,
      {
        ...newItem,
        uid: `${newItem.id}-${Date.now()}`,
      },
    ]);
    setCustomizingProduct(null);
  };

  const updateQty = (uid: string, delta: number) => {
    setTicket((prev) =>
      prev
        .map((it) => (it.uid === uid ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0)
    );
  };

  const totalCount = useMemo(() => ticket.reduce((s, i) => s + i.qty, 0), [ticket]);
  const subtotalAmount = useMemo(
    () => ticket.reduce((s, i) => s + i.price * i.qty, 0),
    [ticket]
  );

  const discountVal = parseFloat(discountStr);
  const discountAmount =
    Number.isFinite(discountVal) && discountVal > 0
      ? discountMode === 'pct'
        ? Math.min(subtotalAmount, subtotalAmount * (Math.min(100, discountVal) / 100))
        : Math.min(subtotalAmount, discountVal)
      : 0;

  const totalWeightGrams = useMemo(
    () =>
      ticket.reduce((sum, it) => {
        const catalogItem = items.find((m) => m.id === it.id);
        const variant = it.variantId
          ? catalogItem?.variants.find((v) => v.id === it.variantId)
          : undefined;
        const unitWeight = variant?.weightGrams ?? it.weightGrams ?? catalogItem?.weightGrams ?? 300;
        return sum + unitWeight * it.qty;
      }, 0),
    [ticket, items]
  );

  const suggestedDeliveryFeeSen = useMemo(() => {
    if (ticketMode !== 'manual' || manualFulfillment === 'pickup') return 0;
    if (manualFulfillment === 'postage') {
      const calc = calculatePostageSen({
        totalWeightGrams,
        subtotalSen: Math.round(subtotalAmount * 100),
        baseSen:
          postageZone === 'east'
            ? (store?.postageEastSen ?? 1500)
            : (store?.postageWestSen ?? 800),
        perKgSen:
          postageZone === 'east'
            ? (store?.postageEastPerKgSen ?? 0)
            : (store?.postageWestPerKgSen ?? 0),
        freePostageMinSen: store?.freePostageMinSen,
      });
      return calc.totalFeeSen;
    }
    return store?.selfDeliveryFeeSen ?? 800;
  }, [ticketMode, manualFulfillment, totalWeightGrams, subtotalAmount, postageZone, store]);

  useEffect(() => {
    if (ticketMode === 'manual' && !deliveryFeeTouched) {
      setDeliveryFeeStr(
        manualFulfillment === 'pickup' ? '' : (suggestedDeliveryFeeSen / 100).toFixed(2)
      );
    }
  }, [ticketMode, manualFulfillment, suggestedDeliveryFeeSen, deliveryFeeTouched]);

  const parsedDeliveryFee = parseFloat(deliveryFeeStr);
  const deliveryFeeAmount =
    ticketMode === 'manual' && manualFulfillment !== 'pickup'
      ? Number.isFinite(parsedDeliveryFee) && parsedDeliveryFee >= 0
        ? parsedDeliveryFee
        : suggestedDeliveryFeeSen / 100
      : 0;

  const totalAmount = Math.max(0, subtotalAmount - discountAmount + deliveryFeeAmount);

  const partialEnabled = Boolean(store?.partialPaymentEnabled);

  const switchTicketMode = (nextMode: 'pos' | 'manual') => {
    setTicketMode(nextMode);
    setMarkPaid(nextMode === 'pos');
    setPaymentChoice(nextMode === 'pos' ? 'paid' : 'unpaid');
    setDepositPaidStr('');
    setError(null);
    if (nextMode === 'manual') {
      setPaymentMethod('duitnow_qr');
      setDeliveryFeeTouched(false);
    } else {
      setPaymentMethod('counter');
    }
  };

  const syncOfflineQueue = useCallback(async () => {
    const pending = loadOfflineQueue();
    if (pending.length === 0 || !navigator.onLine) return;
    setSyncingQueue(true);
    const remaining: QueuedPosOrder[] = [];
    for (const entry of pending) {
      try {
        await adminApi.createPosOrder(entry.payload);
      } catch {
        remaining.push(entry);
      }
    }
    saveOfflineQueue(remaining);
    setOfflineQueue(remaining);
    setSyncingQueue(false);
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      syncOfflineQueue();
    };
    window.addEventListener('online', handleOnline);
    if (navigator.onLine && offlineQueue.length > 0) {
      syncOfflineQueue();
    }
    return () => window.removeEventListener('online', handleOnline);
  }, [syncOfflineQueue]);

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const title = customTitle.trim();
    const price = parseFloat(customPriceStr);
    if (!title || !Number.isFinite(price) || price < 0) return;
    const customId = `custom-${Date.now()}`;
    setTicket((prev) => [
      ...prev,
      {
        uid: `${customId}-${Math.random().toString(36).slice(2, 6)}`,
        id: customId,
        title,
        price,
        optionSummary: 'Custom Item',
        qty: 1,
        illustration: 'default-product',
      },
    ]);
    setCustomTitle('');
    setCustomPriceStr('');
    setShowCustomForm(false);
  };

  const countByItemId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of ticket) {
      map[it.id] = (map[it.id] ?? 0) + it.qty;
    }
    return map;
  }, [ticket]);

  const cashReceived = parseFloat(cashReceivedStr);
  const changeDue =
    paymentMethod === 'counter' && Number.isFinite(cashReceived) && cashReceived >= totalAmount
      ? cashReceived - totalAmount
      : null;

  const handleSubmitOrder = async () => {
    if (ticket.length === 0) return;
    const isManual = ticketMode === 'manual';

    if (isManual && manualFulfillment !== 'pickup' && !deliveryAddress.trim()) {
      setError('Please enter a delivery / shipping address.');
      return;
    }

    const effectivePaymentStatus: 'paid' | 'unpaid' | 'partial' = partialEnabled
      ? paymentChoice
      : markPaid
        ? 'paid'
        : 'unpaid';
    const parsedDepositSen = Math.max(0, Math.round((parseFloat(depositPaidStr) || 0) * 100));
    if (effectivePaymentStatus === 'partial' && parsedDepositSen <= 0) {
      setError('Please enter a deposit amount greater than 0.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const tableOrPickup = isManual
      ? manualFulfillment === 'pickup'
        ? tableNo.trim() || `Manual Pickup (${orderSource})`
        : undefined
      : serviceType === 'In-Store'
        ? tableNo.trim()
          ? `Ref ${tableNo.trim()}`
          : 'In-Store'
        : 'Self-Pickup';

    const subtotalSen = Math.round(subtotalAmount * 100);
    const discountSen = Math.round(discountAmount * 100);
    const deliveryFeeSen = isManual && manualFulfillment !== 'pickup'
      ? Math.round(deliveryFeeAmount * 100)
      : 0;
    const totalSen = Math.max(0, subtotalSen - discountSen + deliveryFeeSen);

    const trimmedNotes = deliveryNotes.trim();
    const manualNotes = isManual
      ? `[${orderSource}]${trimmedNotes ? ` ${trimmedNotes}` : ''}`
      : undefined;

    const payload: Parameters<typeof adminApi.createPosOrder>[0] = {
      items: ticket.map((it) => ({
        menuItemId: it.id,
        variantId: it.variantId,
        ...(it.id.startsWith('custom-')
          ? { customTitle: it.title, customPriceSen: Math.round(it.price * 100) }
          : {}),
        qty: it.qty,
        modifierOptionIds: it.modifierOptionIds,
        optionSummary: it.optionSummary,
        notes: it.notes,
      })),
      paymentMethod,
      paymentStatus: effectivePaymentStatus,
      ...(effectivePaymentStatus === 'partial'
        ? { paidSen: Math.min(totalSen, parsedDepositSen) }
        : {}),
      status: isManual ? 'pending' : 'completed',
      channel: isManual ? 'online' : 'pos',
      fulfillmentType: isManual ? manualFulfillment : 'pickup',
      postageZone: isManual && manualFulfillment === 'postage' ? postageZone : null,
      deliveryAddress:
        isManual && manualFulfillment !== 'pickup' ? deliveryAddress.trim() || undefined : undefined,
      deliveryNotes:
        isManual && manualFulfillment !== 'pickup' ? trimmedNotes || undefined : undefined,
      deliveryFeeSen,
      discountSen,
      customerName: customerName.trim() || undefined,
      customerPhone: isManual ? customerPhone.trim() || undefined : undefined,
      tableOrPickup,
      notes: manualNotes,
    };

    const fulfillmentLabel = isManual
      ? manualFulfillment === 'postage'
        ? `Postage (${postageZone === 'east' ? 'East MY' : 'West MY'})`
        : manualFulfillment === 'delivery'
          ? 'Delivery'
          : tableOrPickup || 'Pickup'
      : tableOrPickup || 'In-Store';

    const makeReceipt = (queueNumber: string) =>
      formatOrderReceiptText({
        storeName: storeName || 'Blee.my Store',
        queueNumber,
        currency,
        items: ticket.map((it) => ({
          title: it.title,
          qty: it.qty,
          unitPriceSen: Math.round(it.price * 100),
          optionSummary: it.optionSummary,
        })),
        subtotalSen,
        discountSen,
        totalSen,
        fulfillmentLabel,
        paymentLabel: `${paymentMethod === 'duitnow_qr' ? 'DuitNow QR' : 'Cash'} (${
          effectivePaymentStatus === 'paid'
            ? 'Paid'
            : effectivePaymentStatus === 'partial'
              ? `Deposit ${currency} ${(Math.min(totalSen, parsedDepositSen) / 100).toFixed(2)}`
              : 'Unpaid'
        })`,
        customerName: customerName.trim() || null,
      });

    const submittedPhone = isManual ? customerPhone.trim() || null : null;

    const resetTicketForm = () => {
      setTicket([]);
      setTableNo('');
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setDeliveryNotes('');
      setDeliveryFeeStr('');
      setDeliveryFeeTouched(false);
      setDiscountStr('');
      setDepositPaidStr('');
      setCashReceivedStr('');
    };

    try {
      if (!navigator.onLine) {
        throw new TypeError('Offline');
      }
      const res = await adminApi.createPosOrder(payload);
      window.dispatchEvent(new Event('bleemy:orders-changed'));

      setLastSubmitted({
        queueNumber: res.order.queueNumber,
        total: res.order.totalSen / 100,
        change: isManual ? null : changeDue,
        isManual,
        customerPhone: submittedPhone,
        receiptText: makeReceipt(res.order.queueNumber),
      });
      resetTicketForm();
    } catch (err) {
      // Queue sale locally if offline or network is unreachable
      if (!navigator.onLine || err instanceof TypeError) {
        const localNo = `OFF-${String(Date.now()).slice(-4)}`;
        const nextQueue: QueuedPosOrder[] = [
          ...offlineQueue,
          { localId: localNo, createdAt: new Date().toISOString(), payload },
        ];
        saveOfflineQueue(nextQueue);
        setOfflineQueue(nextQueue);
        setLastSubmitted({
          queueNumber: localNo,
          total: totalSen / 100,
          change: isManual ? null : changeDue,
          offline: true,
          isManual,
          customerPhone: submittedPhone,
          receiptText: makeReceipt(localNo),
        });
        resetTicketForm();
      } else {
        setError(err instanceof Error ? err.message : 'Failed to submit order');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const query = search.trim().toLowerCase();

  // Group available items by category (filtered by search query if active)
  const groupedSections = useMemo(() => {
    return categories
      .map((cat, idx) => {
        const catItems = items.filter((it) => {
          if (it.categoryId !== cat.id) return false;
          if (!query) return true;
          return (
            it.title.toLowerCase().includes(query) ||
            it.tag.toLowerCase().includes(query) ||
            cat.label.toLowerCase().includes(query)
          );
        });
        return { category: cat, index: idx, items: catItems };
      })
      .filter((sec) => sec.items.length > 0);
  }, [categories, items, query]);

  useEffect(() => {
    const activeBtn = categoryBtnRefs.current[selectedCatId];
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedCatId]);

  const handleRailClick = (categoryId: string) => {
    setSearch('');
    setSearchOpen(false);
    setSelectedCatId(categoryId);
    const container = feedRef.current;
    const target = sectionRefs.current[categoryId];
    if (container && target) {
      isProgrammaticScroll.current = true;
      container.scrollTo({
        top: Math.max(0, target.offsetTop - 8),
        behavior: 'smooth',
      });
      window.setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 450);
    }
  };

  const handleFeedScroll = () => {
    if (isProgrammaticScroll.current || !feedRef.current) return;
    const scrollTop = feedRef.current.scrollTop + 40;
    for (let i = groupedSections.length - 1; i >= 0; i--) {
      const catId = groupedSections[i].category.id;
      const el = sectionRefs.current[catId];
      if (el && el.offsetTop <= scrollTop) {
        if (selectedCatId !== catId) {
          setSelectedCatId(catId);
        }
        break;
      }
    }
  };

  const ticketPreviewText = useMemo(() => {
    if (ticket.length === 0) return '';
    return ticket
      .slice(0, 2)
      .map((t) => `${t.qty}× ${t.title}`)
      .join(', ')
      .concat(ticket.length > 2 ? ` +${ticket.length - 2} more` : '');
  }, [ticket]);

  if (loading) {
    return <div className="py-16 text-center text-[13px] text-[#71717A]">Loading POS catalog...</div>;
  }

  const renderTicketCard = (isSheet: boolean) => (
    <div
      className={`bg-white flex flex-col overflow-hidden ${
        isSheet ? 'rounded-t-2xl max-h-[88dvh] w-full shadow-2xl animate-sheet-up' : 'h-full'
      }`}
    >
      {isSheet && (
        <div
          className="w-9 h-1 bg-[#D4D4D8] rounded-full mx-auto mt-2.5 mb-0.5 shrink-0"
          aria-hidden="true"
        />
      )}

      {/* Slim Ticket Header */}
      <div className="h-11 px-3.5 border-b border-[#E4E4E7] flex items-center justify-between shrink-0">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <h2 className="font-display text-[13.5px] font-bold text-[#18181B]">
            {ticketMode === 'manual' ? 'New Order' : 'Ticket'}
          </h2>
          {totalCount > 0 && (
            <span className="text-[11.5px] font-medium text-[#71717A] tabular-nums">
              · {totalCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {ticket.length > 0 && (
            <button
              type="button"
              onClick={() => setTicket([])}
              className="text-[11.5px] font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
          {isSheet && (
            <button
              type="button"
              aria-label="Close ticket"
              onClick={() => setMobileTicketOpen(false)}
              className="w-7 h-7 rounded-lg hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher: Walk-in POS vs Manual Order (WhatsApp / IG / Delivery / Postage) */}
      <div className="px-3 py-2 border-b border-[#F4F4F5] bg-[#FAFAFA] shrink-0">
        <div className="grid grid-cols-2 gap-0.5 p-0.5 bg-[#EAECE8] rounded-lg">
          <button
            type="button"
            onClick={() => switchTicketMode('pos')}
            className={`h-7 px-2 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              ticketMode === 'pos'
                ? 'bg-white text-[#18181B] shadow-2xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Store className="w-3 h-3 shrink-0" />
            <span>Walk-in POS</span>
          </button>
          <button
            type="button"
            onClick={() => switchTicketMode('manual')}
            className={`h-7 px-2 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              ticketMode === 'manual'
                ? 'bg-white text-[#18181B] shadow-2xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <ClipboardList className="w-3 h-3 shrink-0" />
            <span>Manual Order</span>
          </button>
        </div>
      </div>

      {/* Last Submitted Success Banner */}
      {lastSubmitted && ticket.length === 0 && (
        <div className="m-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-1 shrink-0">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
          <p className="text-[11px] font-semibold text-emerald-800">
            {lastSubmitted.offline
              ? 'Saved Offline (Will Sync)'
              : lastSubmitted.isManual
                ? 'Pending Order Created · Queue'
                : 'Order Recorded · Queue'}
          </p>
          <p className="font-display text-[24px] font-extrabold text-[#18181B] tabular-nums leading-none">
            {lastSubmitted.queueNumber}
          </p>
          <p className="text-[12px] text-emerald-900 tabular-nums">
            Total: {currency} {lastSubmitted.total.toFixed(2)}
            {lastSubmitted.change !== null && lastSubmitted.change > 0 && (
              <strong className="ml-1.5">
                · Change: {currency} {lastSubmitted.change.toFixed(2)}
              </strong>
            )}
          </p>
          {lastSubmitted.receiptText && (
            <a
              href={buildWhatsAppUrl(lastSubmitted.receiptText, lastSubmitted.customerPhone)}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center justify-center gap-1.5 h-7.5 px-3 rounded-lg bg-white hover:bg-[#F4F4F5] border border-[#D4D4D8] text-[#18181B] text-[11px] font-semibold transition-colors"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
              {lastSubmitted.isManual ? 'Send WhatsApp Confirmation' : 'WhatsApp Receipt'}
            </a>
          )}
          {isSheet && (
            <button
              type="button"
              onClick={() => {
                setLastSubmitted(null);
                setMobileTicketOpen(false);
              }}
              className="mt-1.5 w-full h-9 rounded-lg bg-[#18181B] text-white text-[12.5px] font-semibold cursor-pointer"
            >
              Next Customer
            </button>
          )}
        </div>
      )}

      {/* Ticket Line Items */}
      <div className="divide-y divide-[#F4F4F5] flex-1 min-h-0 overflow-y-auto px-3.5 no-scrollbar">
        {ticket.length === 0 ? (
          <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center py-6">
            <ShoppingBag className="w-5 h-5 text-[#D4D4D8] mb-1.5" aria-hidden="true" />
            <p className="text-[12px] text-[#71717A]">Tap any product to add</p>
          </div>
        ) : (
          ticket.map((it) => (
            <div key={it.uid} className="py-2 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-[#18181B] leading-snug truncate">
                  {it.title}
                </p>
                {it.optionSummary && (
                  <p className="text-[10.5px] text-[#71717A] leading-snug truncate">
                    {it.optionSummary}
                  </p>
                )}
                {it.notes && (
                  <p className="text-[10.5px] text-amber-700 italic truncate">“{it.notes}”</p>
                )}
                <p className="text-[11.5px] font-bold text-[#18181B] tabular-nums mt-0.5">
                  {currency} {(it.price * it.qty).toFixed(2)}
                </p>
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${it.title}`}
                  onClick={() => updateQty(it.uid, -1)}
                  className="w-7 h-7 rounded-md hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
                >
                  {it.qty === 1 ? (
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  ) : (
                    <Minus className="w-3.5 h-3.5" />
                  )}
                </button>
                <span className="w-5 text-center text-[12px] font-bold tabular-nums">
                  {it.qty}
                </span>
                <button
                  type="button"
                  aria-label={`Increase quantity of ${it.title}`}
                  onClick={() => updateQty(it.uid, 1)}
                  className="w-7 h-7 rounded-md hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Compact Register / Manual Order Controls */}
      <div className="p-3 border-t border-[#E4E4E7] bg-[#FAFAFA] space-y-2 shrink-0 max-h-[58%] overflow-y-auto no-scrollbar pb-[max(12px,env(safe-area-inset-bottom))]">
        {ticketMode === 'manual' ? (
          <>
            {/* Fulfillment Selector: Pickup | Delivery | Postage */}
            <div className="grid grid-cols-3 gap-0.5 p-0.5 bg-[#EAECE8] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setManualFulfillment('pickup');
                  setDeliveryFeeTouched(false);
                }}
                className={`h-7 px-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                  manualFulfillment === 'pickup'
                    ? 'bg-white text-[#18181B] shadow-2xs'
                    : 'text-[#52525B]'
                }`}
              >
                <Store className="w-3 h-3 shrink-0" />
                <span>Pickup</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setManualFulfillment('delivery');
                  setDeliveryFeeTouched(false);
                }}
                className={`h-7 px-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                  manualFulfillment === 'delivery'
                    ? 'bg-white text-[#18181B] shadow-2xs'
                    : 'text-[#52525B]'
                }`}
              >
                <Bike className="w-3 h-3 shrink-0" />
                <span>Delivery</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setManualFulfillment('postage');
                  setDeliveryFeeTouched(false);
                }}
                className={`h-7 px-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                  manualFulfillment === 'postage'
                    ? 'bg-white text-[#18181B] shadow-2xs'
                    : 'text-[#52525B]'
                }`}
              >
                <Package className="w-3 h-3 shrink-0" />
                <span>Postage</span>
              </button>
            </div>

            {/* Source & Payment Row */}
            <div className="grid grid-cols-2 gap-1.5">
              <select
                aria-label="Order source"
                value={orderSource}
                onChange={(e) => setOrderSource(e.target.value)}
                className="h-8 px-2 rounded-lg border border-[#E4E4E7] bg-white text-[11.5px] font-medium text-[#18181B] focus:outline-none focus:border-[#18181B]"
              >
                {ORDER_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-0.5 p-0.5 bg-[#EAECE8] rounded-lg">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('duitnow_qr')}
                  className={`h-7 px-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    paymentMethod === 'duitnow_qr'
                      ? 'bg-white text-[#18181B] shadow-2xs'
                      : 'text-[#52525B]'
                  }`}
                >
                  <QrCode className="w-3 h-3 shrink-0" />
                  <span>QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('counter')}
                  className={`h-7 px-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    paymentMethod === 'counter'
                      ? 'bg-white text-[#18181B] shadow-2xs'
                      : 'text-[#52525B]'
                  }`}
                >
                  <Banknote className="w-3 h-3 shrink-0" />
                  <span>Cash</span>
                </button>
              </div>
            </div>

            {/* Customer Name & Phone */}
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                maxLength={60}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name"
                className="h-8 px-2.5 rounded-lg border border-[#E4E4E7] bg-white text-[11.5px] focus:outline-none focus:border-[#18181B]"
              />
              <input
                type="tel"
                maxLength={30}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (01x-...)"
                className="h-8 px-2.5 rounded-lg border border-[#E4E4E7] bg-white text-[11.5px] focus:outline-none focus:border-[#18181B]"
              />
            </div>

            {/* Postage Zone + Editable Delivery/Postage Fee */}
            {manualFulfillment !== 'pickup' && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  {manualFulfillment === 'postage' && (
                    <div className="grid grid-cols-2 gap-0.5 p-0.5 bg-[#EAECE8] rounded-lg shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setPostageZone('west');
                          setDeliveryFeeTouched(false);
                        }}
                        className={`h-7 px-2 rounded-md text-[10.5px] font-semibold cursor-pointer ${
                          postageZone === 'west'
                            ? 'bg-white text-[#18181B] shadow-2xs'
                            : 'text-[#52525B]'
                        }`}
                      >
                        West MY
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPostageZone('east');
                          setDeliveryFeeTouched(false);
                        }}
                        className={`h-7 px-2 rounded-md text-[10.5px] font-semibold cursor-pointer ${
                          postageZone === 'east'
                            ? 'bg-white text-[#18181B] shadow-2xs'
                            : 'text-[#52525B]'
                        }`}
                      >
                        East MY
                      </button>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <span className="text-[11px] font-medium text-[#71717A] shrink-0">
                      {manualFulfillment === 'postage' ? 'Postage' : 'Delivery'} ({currency})
                    </span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={deliveryFeeStr}
                      onChange={(e) => {
                        setDeliveryFeeTouched(true);
                        setDeliveryFeeStr(e.target.value);
                      }}
                      placeholder="0.00"
                      className="flex-1 min-w-0 h-7.5 px-2 rounded-lg border border-[#E4E4E7] bg-white text-[11.5px] font-semibold tabular-nums text-right focus:outline-none focus:border-[#18181B]"
                    />
                  </div>
                </div>

                <textarea
                  rows={2}
                  maxLength={400}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder={
                    manualFulfillment === 'postage'
                      ? 'Shipping address (paste from WhatsApp)...'
                      : 'Delivery address...'
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] bg-white text-[11.5px] leading-snug resize-none focus:outline-none focus:border-[#18181B]"
                />
              </div>
            )}

            {/* Pickup Time / Order Notes */}
            <div className={manualFulfillment === 'pickup' ? 'grid grid-cols-2 gap-1.5' : ''}>
              {manualFulfillment === 'pickup' && (
                <input
                  type="text"
                  maxLength={50}
                  value={tableNo}
                  onChange={(e) => setTableNo(e.target.value)}
                  placeholder="Pickup time / note"
                  className="h-8 px-2.5 rounded-lg border border-[#E4E4E7] bg-white text-[11.5px] focus:outline-none focus:border-[#18181B]"
                />
              )}
              <input
                type="text"
                maxLength={200}
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder="Order notes (optional)"
                className="w-full h-8 px-2.5 rounded-lg border border-[#E4E4E7] bg-white text-[11.5px] focus:outline-none focus:border-[#18181B]"
              />
            </div>
          </>
        ) : (
          <>
            {/* Service & Payment Segmented Toggles (Walk-in POS) */}
            <div className="grid grid-cols-2 gap-1.5">
              <div className="grid grid-cols-2 gap-0.5 p-0.5 bg-[#EAECE8] rounded-lg">
                <button
                  type="button"
                  onClick={() => setServiceType('In-Store')}
                  className={`h-7 px-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    serviceType === 'In-Store'
                      ? 'bg-white text-[#18181B] shadow-2xs'
                      : 'text-[#52525B]'
                  }`}
                >
                  <Store className="w-3 h-3 shrink-0" />
                  <span>Store</span>
                </button>
                <button
                  type="button"
                  onClick={() => setServiceType('Pickup')}
                  className={`h-7 px-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    serviceType === 'Pickup'
                      ? 'bg-white text-[#18181B] shadow-2xs'
                      : 'text-[#52525B]'
                  }`}
                >
                  <ShoppingBag className="w-3 h-3 shrink-0" />
                  <span>Pickup</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-0.5 p-0.5 bg-[#EAECE8] rounded-lg">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('counter')}
                  className={`h-7 px-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    paymentMethod === 'counter'
                      ? 'bg-white text-[#18181B] shadow-2xs'
                      : 'text-[#52525B]'
                  }`}
                >
                  <Banknote className="w-3 h-3 shrink-0" />
                  <span>Cash</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('duitnow_qr')}
                  className={`h-7 px-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    paymentMethod === 'duitnow_qr'
                      ? 'bg-white text-[#18181B] shadow-2xs'
                      : 'text-[#52525B]'
                  }`}
                >
                  <QrCode className="w-3 h-3 shrink-0" />
                  <span>QR</span>
                </button>
              </div>
            </div>

            {/* Order Ref & Customer Name */}
            <div className="grid grid-cols-2 gap-1.5">
              {serviceType === 'In-Store' && (
                <input
                  type="text"
                  maxLength={15}
                  value={tableNo}
                  onChange={(e) => setTableNo(e.target.value)}
                  placeholder="Ref #"
                  className="h-8 px-2.5 rounded-lg border border-[#E4E4E7] bg-white text-[11.5px] focus:outline-none focus:border-[#18181B]"
                />
              )}
              <input
                type="text"
                maxLength={40}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name"
                className={`h-8 px-2.5 rounded-lg border border-[#E4E4E7] bg-white text-[11.5px] focus:outline-none focus:border-[#18181B] ${
                  serviceType === 'Pickup' ? 'col-span-2' : ''
                }`}
              />
            </div>
          </>
        )}

        {/* Quick Booth Discount (RM or %) */}
        {ticket.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Tag className="w-3 h-3 text-[#71717A] shrink-0" />
            <div className="flex items-center rounded-md border border-[#E4E4E7] bg-white overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => setDiscountMode('rm')}
                className={`h-7 px-1.5 text-[10.5px] font-semibold cursor-pointer ${
                  discountMode === 'rm' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
                }`}
              >
                {currency}
              </button>
              <button
                type="button"
                onClick={() => setDiscountMode('pct')}
                className={`h-7 px-1.5 text-[10.5px] font-semibold cursor-pointer ${
                  discountMode === 'pct' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
                }`}
              >
                %
              </button>
            </div>
            <input
              type="number"
              step="0.50"
              min="0"
              value={discountStr}
              onChange={(e) => setDiscountStr(e.target.value)}
              placeholder="Discount"
              aria-label="Quick discount"
              className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[#E4E4E7] bg-white text-[11.5px] font-semibold tabular-nums text-right focus:outline-none focus:border-[#18181B]"
            />
            {discountAmount > 0 && (
              <span className="text-[11px] font-semibold text-emerald-700 tabular-nums shrink-0">
                -{currency} {discountAmount.toFixed(2)}
              </span>
            )}
          </div>
        )}

        {/* Cash Received & Change Calculator (Walk-in POS only) */}
        {ticketMode === 'pos' && paymentMethod === 'counter' && ticket.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#71717A] shrink-0">
                Cash ({currency})
              </span>
              <input
                type="number"
                step="0.50"
                min="0"
                value={cashReceivedStr}
                onChange={(e) => setCashReceivedStr(e.target.value)}
                placeholder={totalAmount.toFixed(2)}
                className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[#E4E4E7] bg-white text-[12px] font-bold tabular-nums text-right focus:outline-none focus:border-[#18181B]"
              />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCashReceivedStr(totalAmount.toFixed(2))}
                className="flex-1 h-6.5 rounded-md bg-white border border-[#E4E4E7] hover:border-[#18181B] text-[10.5px] font-semibold text-[#18181B] cursor-pointer"
              >
                Exact
              </button>
              {CASH_PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashReceivedStr(String(amt))}
                  className="flex-1 h-6.5 rounded-md bg-white border border-[#E4E4E7] hover:border-[#18181B] text-[10.5px] font-semibold text-[#18181B] tabular-nums cursor-pointer"
                >
                  {amt}
                </button>
              ))}
            </div>
            {changeDue !== null && (
              <div className="flex items-center justify-between text-[11.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-1 tabular-nums">
                <span>Change</span>
                <span>
                  {currency} {changeDue.toFixed(2)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Payment Status: 3-way (Unpaid / Deposit / Paid) when Partial Payments enabled, else simple checkbox */}
        {partialEnabled ? (
          <div className="space-y-1.5 pt-0.5">
            <div className="grid grid-cols-3 gap-0.5 p-0.5 bg-[#EAECE8] rounded-lg">
              {(
                [
                  { id: 'unpaid', label: 'Unpaid' },
                  { id: 'partial', label: 'Deposit' },
                  { id: 'paid', label: 'Paid' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPaymentChoice(opt.id);
                    setMarkPaid(opt.id === 'paid');
                  }}
                  className={`h-7 px-1 rounded-md text-[11px] font-semibold cursor-pointer transition-all ${
                    paymentChoice === opt.id
                      ? 'bg-white text-[#18181B] shadow-2xs'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {paymentChoice === 'partial' && (
              <div className="flex items-center gap-2 bg-sky-50/70 border border-sky-200/80 rounded-lg px-2.5 py-1.5">
                <span className="text-[11px] font-semibold text-sky-900 shrink-0">
                  Paid ({currency})
                </span>
                <input
                  type="number"
                  step="0.50"
                  min="0"
                  max={totalAmount.toFixed(2)}
                  value={depositPaidStr}
                  onChange={(e) => setDepositPaidStr(e.target.value)}
                  placeholder="0.00"
                  className="w-24 h-7 px-2 rounded-md border border-sky-200 bg-white text-[11.5px] font-bold tabular-nums text-right text-[#18181B] focus:outline-none focus:border-sky-600"
                />
                <span className="text-[11px] font-medium text-sky-800 tabular-nums ml-auto truncate">
                  Bal: {currency}{' '}
                  {Math.max(0, totalAmount - (parseFloat(depositPaidStr) || 0)).toFixed(2)}
                </span>
              </div>
            )}
          </div>
        ) : (
          <label className="flex items-center justify-between text-[11.5px] text-[#52525B] cursor-pointer select-none pt-0.5">
            <span>Mark as paid</span>
            <input
              type="checkbox"
              checked={markPaid}
              onChange={(e) => {
                setMarkPaid(e.target.checked);
                setPaymentChoice(e.target.checked ? 'paid' : 'unpaid');
              }}
              className="w-3.5 h-3.5 accent-[#18181B] rounded cursor-pointer"
            />
          </label>
        )}

        {error && <p className="text-[11px] text-rose-600">{error}</p>}

        <button
          type="button"
          disabled={ticket.length === 0 || submitting}
          onClick={handleSubmitOrder}
          className="w-full h-11 px-3.5 rounded-xl bg-[#18181B] hover:bg-[#09090B] active:scale-[0.99] text-white text-[13.5px] font-bold flex items-center justify-between transition-all cursor-pointer disabled:opacity-40"
        >
          <span className="flex items-center gap-1.5">
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {submitting
                ? 'Saving...'
                : ticketMode === 'manual'
                  ? 'Create Order'
                  : 'Charge'}
            </span>
          </span>
          <span className="tabular-nums">
            {currency} {totalAmount.toFixed(2)}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="w-full h-full flex overflow-hidden bg-[#FAFAFA]">
      {/* LEFT: Edge-to-Edge Product Catalog (Max Canvas for Large Tiles) */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Compact Single-Row Toolbar (Exact h-11 + border-b Flush-Aligned with Ticket Header) */}
        <div className="h-11 px-3 sm:px-4 bg-white border-b border-[#E4E4E7] flex items-center justify-between gap-2 shrink-0">
          {searchOpen ? (
            /* Expanded Full-Width Search Mode (Mobile & Tablet < xl) */
            <div className="flex-1 flex items-center gap-1.5 min-w-0 xl:hidden">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setSearch('');
                      setSearchOpen(false);
                    }
                  }}
                  placeholder="Search products..."
                  className="w-full h-8 pl-8 pr-7 rounded-lg bg-[#F4F4F5] text-[12.5px] text-[#18181B] placeholder:text-[#71717A] focus:outline-none focus:ring-1 focus:ring-[#18181B]/30"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearch('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#18181B] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSearchOpen(false);
                }}
                className="h-8 px-2.5 rounded-lg text-[12px] font-semibold text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] shrink-0 cursor-pointer whitespace-nowrap"
              >
                Done
              </button>
            </div>
          ) : null}

          {/* Horizontal Category Tabs (Always Visible on xl+, and Whenever Search is Closed on Mobile/Tablet) */}
          <nav
            aria-label="POS categories"
            className={`${
              searchOpen ? 'hidden xl:flex' : 'flex'
            } items-center gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1 select-none`}
          >
            {categories.map((cat) => {
              const isSelected = !query && selectedCatId === cat.id;
              return (
                <button
                  key={cat.id}
                  ref={(el) => {
                    categoryBtnRefs.current[cat.id] = el;
                  }}
                  type="button"
                  onClick={() => handleRailClick(cat.id)}
                  className={`h-7.5 px-2.5 rounded-lg text-[12px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#18181B] text-white font-semibold'
                      : 'text-[#52525B] font-medium hover:bg-[#F4F4F5] hover:text-[#18181B]'
                  }`}
                >
                  {cat.railLabel}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Compact Icon Search on Mobile/Tablet, Inline Input on Wide Desktop (xl+) */}
          <div
            className={`${
              searchOpen ? 'hidden xl:flex' : 'flex'
            } items-center gap-1.5 shrink-0 pl-2 border-l border-[#E4E4E7]`}
          >
            {/* Mobile & Tablet (< xl): Compact Search Trigger Icon so Categories Stay Full-Width */}
            <button
              type="button"
              aria-label="Search products"
              title="Search products"
              onClick={() => setSearchOpen(true)}
              className={`xl:hidden h-7.5 w-7.5 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                search
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            {/* Wide Desktop (xl+): Inline Search Input */}
            <div className="relative hidden xl:block w-36">
              <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full h-7.5 pl-7.5 pr-6 rounded-lg bg-[#F4F4F5] text-[12px] text-[#18181B] placeholder:text-[#71717A] focus:outline-none focus:ring-1 focus:ring-[#18181B]/30"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#18181B] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              aria-label="Add custom item"
              title="Add custom item"
              className={`h-7.5 px-2 lg:px-2.5 rounded-lg text-[11.5px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
                showCustomForm
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#18181B]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Custom</span>
            </button>

            <button
              type="button"
              onClick={() => setCompactGrid((v) => !v)}
              title={compactGrid ? 'Large photo tiles' : 'Compact list'}
              aria-label="Toggle product grid density"
              className="h-7.5 w-7.5 rounded-lg bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#52525B] hover:text-[#18181B] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              {compactGrid ? <Grid2x2 className="w-3.5 h-3.5" /> : <Grid3x3 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {offlineQueue.length > 0 && (
          <div className="px-3 sm:px-4 py-1.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-2 text-[11.5px] text-amber-900 shrink-0">
            <span className="flex items-center gap-1.5 font-semibold truncate">
              <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              {offlineQueue.length} offline {offlineQueue.length === 1 ? 'sale' : 'sales'} pending sync
            </span>
            <button
              type="button"
              disabled={syncingQueue}
              onClick={syncOfflineQueue}
              className="h-6.5 px-2.5 rounded-md bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${syncingQueue ? 'animate-spin' : ''}`} />
              {syncingQueue ? 'Syncing...' : 'Sync'}
            </button>
          </div>
        )}

        {showCustomForm && (
          <form
            onSubmit={handleAddCustomItem}
            className="flex flex-wrap items-center gap-1.5 px-3 sm:px-4 py-2 border-b border-[#E4E4E7] bg-[#FAFAFA] shrink-0"
          >
            <input
              type="text"
              required
              autoFocus
              maxLength={80}
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Custom item name"
              className="flex-1 min-w-[140px] h-7.5 px-2.5 rounded-lg border border-[#D4D4D8] bg-white text-[12px] focus:outline-none focus:border-[#18181B]"
            />
            <input
              type="number"
              required
              step="0.10"
              min="0"
              value={customPriceStr}
              onChange={(e) => setCustomPriceStr(e.target.value)}
              placeholder={`${currency} 0.00`}
              className="w-[84px] h-7.5 px-2 rounded-lg border border-[#D4D4D8] bg-white text-[12px] font-semibold tabular-nums text-right focus:outline-none focus:border-[#18181B]"
            />
            <button
              type="submit"
              className="h-7.5 px-3 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[11.5px] font-semibold cursor-pointer"
            >
              Add
            </button>
          </form>
        )}

        {/* Scrollable Product Grid */}
        <div
          ref={feedRef}
          onScroll={handleFeedScroll}
          className="relative flex-1 overflow-y-auto px-3 sm:px-4 pt-3 pb-24 md:pb-6 space-y-5 scroll-smooth no-scrollbar"
        >
          {groupedSections.length === 0 ? (
            <div className="py-16 text-center text-[12.5px] text-[#71717A]">
              No items matched “{search}”.
            </div>
          ) : (
            groupedSections.map(({ category, items: secItems }) => (
              <div
                key={category.id}
                ref={(el) => {
                  sectionRefs.current[category.id] = el;
                }}
              >
                {/* Minimalist Section Heading */}
                <div className="flex items-baseline gap-1.5 mb-2">
                  <h3 className="font-display text-[13.5px] font-bold text-[#18181B] tracking-[-0.01em]">
                    {category.label}
                  </h3>
                  <span className="text-[11px] font-medium text-[#A1A1AA] tabular-nums">
                    · {secItems.length}
                  </span>
                </div>

                <div
                  className={
                    compactGrid
                      ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2'
                      : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3'
                  }
                >
                  {secItems.map((it) => {
                    const qtyInTicket = countByItemId[it.id] ?? 0;
                    const hasOptions =
                      (it.variants?.length ?? 0) > 0 || (it.modifierGroupIds?.length ?? 0) > 0;

                    if (compactGrid) {
                      return (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => handleTapProduct(it)}
                          className={`relative bg-white rounded-xl border active:scale-[0.98] transition-all p-2 flex items-center gap-2.5 text-left cursor-pointer group ${
                            qtyInTicket > 0
                              ? 'border-[#18181B] ring-1 ring-[#18181B]'
                              : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                          }`}
                        >
                          {qtyInTicket > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 z-10 min-w-[20px] h-[20px] px-1 rounded-full bg-[#18181B] text-white text-[10.5px] font-extrabold flex items-center justify-center tabular-nums shadow-xs">
                              {qtyInTicket}
                            </span>
                          )}

                          <div className="w-11 h-11 rounded-lg bg-[#F4F4F5] overflow-hidden shrink-0 flex items-center justify-center">
                            {it.imageUrl ? (
                              <img
                                src={it.imageUrl}
                                alt={it.title}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full [&>div]:!h-full [&>div]:!w-full [&>div]:!rounded-none [&>div]:!bg-[#F4F4F5] [&_svg]:!w-8 [&_svg]:!h-8 pointer-events-none">
                                <ProductIllustration
                                  type={it.illustrationKey as IllustrationType}
                                />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h4 className="font-display text-[12.5px] font-semibold text-[#18181B] leading-snug truncate">
                              {it.title}
                            </h4>
                            {hasOptions && (
                              <span className="text-[10.5px] text-[#71717A]">Options</span>
                            )}
                          </div>

                          <span className="text-[12.5px] font-bold text-[#18181B] tabular-nums shrink-0 text-right">
                            {currency} {(it.priceSen / 100).toFixed(2)}
                          </span>
                        </button>
                      );
                    }

                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => handleTapProduct(it)}
                        className={`relative bg-white rounded-xl border overflow-hidden active:scale-[0.98] transition-all text-left flex flex-col cursor-pointer group ${
                          qtyInTicket > 0
                            ? 'border-[#18181B] ring-1 ring-[#18181B]'
                            : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                        }`}
                      >
                        {qtyInTicket > 0 && (
                          <span className="absolute top-2 right-2 z-10 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#18181B] text-white text-[11px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                            {qtyInTicket}
                          </span>
                        )}

                        {/* Full-Bleed Edge-to-Edge Product Media */}
                        <div className="w-full aspect-square bg-[#F4F4F5] overflow-hidden flex items-center justify-center">
                          {it.imageUrl ? (
                            <img
                              src={it.imageUrl}
                              alt={it.title}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                            />
                          ) : (
                            <div className="w-full h-full [&>div]:!h-full [&>div]:!w-full [&>div]:!rounded-none [&>div]:!bg-[#F4F4F5] [&_svg]:!w-[64%] [&_svg]:!h-[64%] flex items-center justify-center pointer-events-none">
                              <ProductIllustration
                                type={it.illustrationKey as IllustrationType}
                              />
                            </div>
                          )}
                        </div>

                        {/* Minimalist Caption */}
                        <div className="px-2.5 py-2 flex flex-col gap-0.5">
                          <h4 className="font-display text-[13px] font-semibold text-[#18181B] leading-snug truncate">
                            {it.title}
                          </h4>
                          <div className="flex items-baseline justify-between gap-1.5">
                            <span className="text-[13px] font-bold text-[#18181B] tabular-nums">
                              {currency} {(it.priceSen / 100).toFixed(2)}
                            </span>
                            {hasOptions && (
                              <span className="text-[10.5px] font-medium text-[#71717A] shrink-0">
                                Options
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* RIGHT: Docked Register Column (md: 768px+) */}
      <aside className="hidden md:flex md:flex-col w-[320px] lg:w-[360px] xl:w-[380px] shrink-0 border-l border-[#E4E4E7] bg-white h-full">
        {renderTicketCard(false)}
      </aside>

      {/* PHONE ONLY (< md): Compact Floating Bottom Ticket Bar */}
      {totalCount > 0 && !mobileTicketOpen && (
        <div className="md:hidden fixed bottom-[max(14px,env(safe-area-inset-bottom))] inset-x-3 z-30">
          <button
            type="button"
            onClick={() => setMobileTicketOpen(true)}
            className="w-full h-13 px-3.5 rounded-2xl bg-[#18181B] hover:bg-[#09090B] active:scale-[0.99] text-white shadow-[0_12px_28px_rgba(24,24,27,0.28)] flex items-center justify-between gap-3 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="min-w-[24px] h-[24px] px-1.5 rounded-full bg-white text-[#18181B] text-[11.5px] font-extrabold flex items-center justify-center tabular-nums shrink-0">
                {totalCount}
              </span>
              <div className="text-left min-w-0">
                <span className="block text-[12.5px] font-bold leading-tight truncate">
                  {ticketPreviewText}
                </span>
                <span className="block text-[10.5px] text-white/75 leading-tight mt-0.5">
                  Review & charge
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-display text-[14.5px] font-extrabold tabular-nums">
                {currency} {totalAmount.toFixed(2)}
              </span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* PHONE ONLY (< md): Slide-Up Register Bottom Sheet */}
      {mobileTicketOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-[#18181B]/45 backdrop-blur-[2px] flex flex-col justify-end"
          onClick={() => setMobileTicketOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>{renderTicketCard(true)}</div>
        </div>
      )}

      {/* Reuse Customer ProductSheet for customizable items */}
      {customizingProduct && (
        <ProductSheet
          product={customizingProduct}
          modifiers={modifierGroups}
          currency={currency}
          onAddToBag={handleAddCustomized}
          onClose={() => setCustomizingProduct(null)}
        />
      )}
    </div>
  );
};
