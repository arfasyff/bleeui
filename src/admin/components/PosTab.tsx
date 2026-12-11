import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Grid2x2,
  Grid3x3,
  Loader2,
  MessageCircle,
  Minus,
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
import {
  CategoryIcon,
  ProductIllustration,
} from '../../components/illustrations/MenuIllustrations';
import { ProductSheet } from '../../components/modals/ProductSheet';
import { getPathStoreSlug } from '../../lib/tenantContext';
import { buildWhatsAppUrl, formatOrderReceiptText } from '../../lib/whatsapp';
import type {
  CartItem,
  IllustrationType,
  MenuItem,
  ModifierGroup,
} from '../../types/menu';
import { adminApi, type AdminCategory, type AdminMenuItem } from '../adminApi';

interface PosTabProps {
  currency: string;
  storeName?: string;
}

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

export const PosTab: React.FC<PosTabProps> = ({ currency, storeName }) => {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [items, setItems] = useState<AdminMenuItem[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [compactGrid, setCompactGrid] = useState(false);
  const [mobileTicketOpen, setMobileTicketOpen] = useState(false);
  const [customizingProduct, setCustomizingProduct] = useState<MenuItem | null>(null);

  // Refs for scroll-sync between POS Category Rail and Sectioned Product Feed
  const feedRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const isProgrammaticScroll = useRef(false);

  // Current POS Ticket
  const [ticket, setTicket] = useState<CartItem[]>([]);
  const [serviceType, setServiceType] = useState<'In-Store' | 'Pickup'>('In-Store');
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
  const [cashReceivedStr, setCashReceivedStr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<{
    queueNumber: string;
    total: number;
    change: number | null;
    offline?: boolean;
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
  const totalAmount = Math.max(0, subtotalAmount - discountAmount);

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
    setSubmitting(true);
    setError(null);
    const tableOrPickup =
      serviceType === 'In-Store'
        ? tableNo.trim()
          ? `Ref ${tableNo.trim()}`
          : 'In-Store'
        : 'Self-Pickup';

    const subtotalSen = Math.round(subtotalAmount * 100);
    const discountSen = Math.round(discountAmount * 100);
    const totalSen = Math.max(0, subtotalSen - discountSen);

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
      paymentStatus: markPaid ? 'paid' : 'unpaid',
      status: 'completed',
      discountSen,
      customerName: customerName.trim() || undefined,
      tableOrPickup,
    };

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
        fulfillmentLabel: tableOrPickup,
        paymentLabel: paymentMethod === 'duitnow_qr' ? 'DuitNow QR' : 'Cash',
        customerName: customerName.trim() || null,
      });

    try {
      if (!navigator.onLine) {
        throw new TypeError('Offline');
      }
      const res = await adminApi.createPosOrder(payload);

      setLastSubmitted({
        queueNumber: res.order.queueNumber,
        total: res.order.totalSen / 100,
        change: changeDue,
        receiptText: makeReceipt(res.order.queueNumber),
      });
      setTicket([]);
      setTableNo('');
      setCustomerName('');
      setDiscountStr('');
      setCashReceivedStr('');
    } catch (err) {
      // Queue walk-in sale locally if offline or network is unreachable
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
          change: changeDue,
          offline: true,
          receiptText: makeReceipt(localNo),
        });
        setTicket([]);
        setTableNo('');
        setCustomerName('');
        setDiscountStr('');
        setCashReceivedStr('');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to submit POS order');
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

  const handleRailClick = (categoryId: string) => {
    setSearch('');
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
        isSheet
          ? 'rounded-t-2xl max-h-[88dvh] w-full shadow-2xl animate-sheet-up'
          : 'rounded-2xl border border-[#E4E4E7]'
      }`}
    >
      {isSheet && (
        <div
          className="w-9 h-1 bg-[#D4D4D8] rounded-full mx-auto mt-3 mb-1 shrink-0"
          aria-hidden="true"
        />
      )}

      {/* Ticket Header */}
      <div className="px-4 py-3 border-b border-[#E4E4E7] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-[#18181B]" />
          <h2 className="font-display text-[15px] font-bold text-[#18181B]">Current Ticket</h2>
          {totalCount > 0 && (
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#18181B] tabular-nums">
              {totalCount}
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
              className="w-8 h-8 rounded-full hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Last Submitted Success Banner */}
      {lastSubmitted && ticket.length === 0 && (
        <div className="m-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-1.5">
          <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
          <p className="text-[11.5px] font-semibold text-emerald-800">
            {lastSubmitted.offline ? 'Saved Offline (Will Sync)' : 'Order Recorded · Queue'}
          </p>
          <p className="font-display text-[28px] font-extrabold text-[#18181B] tabular-nums leading-none">
            {lastSubmitted.queueNumber}
          </p>
          <p className="text-[12.5px] text-emerald-900 tabular-nums">
            Total: {currency} {lastSubmitted.total.toFixed(2)}
            {lastSubmitted.change !== null && lastSubmitted.change > 0 && (
              <strong className="ml-2">
                · Change: {currency} {lastSubmitted.change.toFixed(2)}
              </strong>
            )}
          </p>
          {lastSubmitted.receiptText && (
            <a
              href={buildWhatsAppUrl(lastSubmitted.receiptText)}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-white text-[11.5px] font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp Receipt
            </a>
          )}
          {isSheet && (
            <button
              type="button"
              onClick={() => {
                setLastSubmitted(null);
                setMobileTicketOpen(false);
              }}
              className="mt-2 w-full h-10 rounded-xl bg-[#18181B] text-white text-[13px] font-semibold cursor-pointer"
            >
              Next Customer
            </button>
          )}
        </div>
      )}

      {/* Ticket Line Items */}
      <div className="divide-y divide-[#F4F4F5] flex-1 max-h-[300px] overflow-y-auto px-4">
        {ticket.length === 0 ? (
          <div className="py-10 text-center text-[12.5px] text-[#71717A]">
            Tap products to start an order.
          </div>
        ) : (
          ticket.map((it) => (
            <div key={it.uid} className="py-2.5 flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#18181B] leading-snug truncate">
                  {it.title}
                </p>
                {it.optionSummary && (
                  <p className="text-[11px] text-[#71717A] leading-snug">{it.optionSummary}</p>
                )}
                {it.notes && (
                  <p className="text-[10.5px] text-amber-700 italic truncate">“{it.notes}”</p>
                )}
                <p className="text-[12px] font-bold text-[#18181B] tabular-nums mt-0.5">
                  {currency} {(it.price * it.qty).toFixed(2)}
                </p>
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => updateQty(it.uid, -1)}
                  className="w-8 h-8 rounded-lg hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
                >
                  {it.qty === 1 ? (
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  ) : (
                    <Minus className="w-3.5 h-3.5" />
                  )}
                </button>
                <span className="w-6 text-center text-[12.5px] font-bold tabular-nums">
                  {it.qty}
                </span>
                <button
                  type="button"
                  onClick={() => updateQty(it.uid, 1)}
                  className="w-8 h-8 rounded-lg hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Register Controls */}
      <div className="p-4 border-t border-[#E4E4E7] bg-[#FAFAFA] space-y-3 shrink-0 pb-[max(16px,env(safe-area-inset-bottom))]">
        {/* In-Store / Pickup + Ref # */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAECE8] rounded-xl">
          <button
            type="button"
            onClick={() => setServiceType('In-Store')}
            className={`h-8 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              serviceType === 'In-Store'
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#52525B]'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            In-Store
          </button>
          <button
            type="button"
            onClick={() => setServiceType('Pickup')}
            className={`h-8 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              serviceType === 'Pickup'
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#52525B]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Self-Pickup
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {serviceType === 'In-Store' && (
            <input
              type="text"
              maxLength={15}
              value={tableNo}
              onChange={(e) => setTableNo(e.target.value)}
              placeholder="Order ref (optional)"
              className="h-9 px-2.5 rounded-xl border border-[#D4D4D8] bg-white text-[12px]"
            />
          )}
          <input
            type="text"
            maxLength={40}
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Customer name"
            className={`h-9 px-2.5 rounded-xl border border-[#D4D4D8] bg-white text-[12px] ${
              serviceType === 'Pickup' ? 'col-span-2' : ''
            }`}
          />
        </div>

        {/* Quick Booth Discount (RM or %) */}
        {ticket.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
            <span className="text-[11.5px] font-medium text-[#52525B] shrink-0">Discount:</span>
            <div className="flex items-center rounded-lg border border-[#D4D4D8] bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setDiscountMode('rm')}
                className={`h-7 px-2 text-[11px] font-semibold cursor-pointer ${
                  discountMode === 'rm' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
                }`}
              >
                {currency}
              </button>
              <button
                type="button"
                onClick={() => setDiscountMode('pct')}
                className={`h-7 px-2 text-[11px] font-semibold cursor-pointer ${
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
              placeholder="0"
              aria-label="Quick discount"
              className="flex-1 h-7 px-2 rounded-lg border border-[#D4D4D8] bg-white text-[12px] font-semibold tabular-nums text-right"
            />
            {discountAmount > 0 && (
              <span className="text-[11px] font-semibold text-emerald-700 tabular-nums shrink-0">
                -{currency} {discountAmount.toFixed(2)}
              </span>
            )}
          </div>
        )}

        {/* Payment Method: Cash vs DuitNow QR */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAECE8] rounded-xl">
          <button
            type="button"
            onClick={() => setPaymentMethod('counter')}
            className={`h-8 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              paymentMethod === 'counter'
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#52525B]'
            }`}
          >
            <Banknote className="w-3.5 h-3.5" />
            Cash
          </button>
          <button
            type="button"
            onClick={() => setPaymentMethod('duitnow_qr')}
            className={`h-8 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              paymentMethod === 'duitnow_qr'
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#52525B]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            DuitNow QR
          </button>
        </div>

        {/* Cash Received & Change Calculator */}
        {paymentMethod === 'counter' && ticket.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[11.5px] font-medium text-[#52525B] shrink-0">
                Cash ({currency}):
              </span>
              <input
                type="number"
                step="0.50"
                min="0"
                value={cashReceivedStr}
                onChange={(e) => setCashReceivedStr(e.target.value)}
                placeholder={totalAmount.toFixed(2)}
                className="flex-1 h-8 px-2.5 rounded-lg border border-[#D4D4D8] bg-white text-[12.5px] font-bold tabular-nums text-right"
              />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCashReceivedStr(totalAmount.toFixed(2))}
                className="flex-1 h-7 rounded-lg bg-white border border-[#D4D4D8] hover:bg-[#ECFDF5] text-[11px] font-semibold text-[#18181B] cursor-pointer"
              >
                Exact
              </button>
              {CASH_PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashReceivedStr(String(amt))}
                  className="flex-1 h-7 rounded-lg bg-white border border-[#D4D4D8] hover:bg-[#ECFDF5] text-[11px] font-semibold text-[#18181B] tabular-nums cursor-pointer"
                >
                  {amt}
                </button>
              ))}
            </div>
            {changeDue !== null && (
              <div className="flex items-center justify-between text-[12.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 tabular-nums">
                <span>Change Due</span>
                <span>
                  {currency} {changeDue.toFixed(2)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Mark Paid toggle */}
        <label className="flex items-center justify-between text-[12px] text-[#52525B] cursor-pointer select-none">
          <span>Mark as Paid immediately</span>
          <input
            type="checkbox"
            checked={markPaid}
            onChange={(e) => setMarkPaid(e.target.checked)}
            className="w-4 h-4 accent-[#18181B] rounded cursor-pointer"
          />
        </label>

        {error && <p className="text-[11.5px] text-rose-600">{error}</p>}

        <button
          type="button"
          disabled={ticket.length === 0 || submitting}
          onClick={handleSubmitOrder}
          className="w-full h-12 px-4 rounded-xl bg-[#18181B] hover:bg-[#09090B] active:scale-[0.99] text-white text-[14px] font-bold flex items-center justify-between transition-all cursor-pointer disabled:opacity-45"
        >
          <span className="flex items-center gap-2">
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? 'Sending...' : 'Charge & Send'}</span>
          </span>
          <span className="tabular-nums">
            {currency} {totalAmount.toFixed(2)}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 lg:gap-4 items-start">
      {/* LEFT + CENTER: Rail Category Nav + Touch Menu Grid (7 cols on tablet, 8 on desktop) */}
      <div className="md:col-span-7 lg:col-span-8 bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden flex h-[calc(100dvh-72px)] sm:h-[calc(100dvh-84px)] min-h-[480px]">
        {/* Compact Left Category Rail (1-tap jump, vertically centered) */}
        <aside
          aria-label="POS categories"
          className="w-[70px] sm:w-[82px] bg-[#F4F4F5] border-r border-[#E4E4E7] shrink-0 flex flex-col overflow-hidden select-none"
        >
          <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col">
            <div className="my-auto px-1.5 py-2 space-y-1">
              {categories.map((cat) => {
                const isSelected = !query && selectedCatId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleRailClick(cat.id)}
                    className={`w-full px-1 py-2 rounded-xl flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white text-[#18181B] font-bold shadow-[0_1px_3px_rgba(24,28,25,0.08)] ring-1 ring-[#D4D4D8]'
                        : 'text-[#52525B] font-medium hover:bg-[#EAECE8] hover:text-[#18181B]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-center w-6 h-6 [&>svg]:w-6 [&>svg]:h-6">
                      <CategoryIcon id={cat.iconKey || cat.slug} active={isSelected} />
                    </div>
                    <span className="text-[9.5px] leading-[1.15] truncate max-w-full px-0.5">
                      {cat.railLabel.slice(0, 10)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Pane: Sticky Search Header + Scrollable Product Touch Tiles */}
        <div className="flex-1 min-w-0 flex flex-col bg-[#FAFAFA]">
          {offlineQueue.length > 0 && (
            <div className="px-3 py-2 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-2 text-[11.5px] text-amber-900 shrink-0">
              <span className="flex items-center gap-1.5 font-semibold">
                <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                {offlineQueue.length} offline {offlineQueue.length === 1 ? 'sale' : 'sales'} waiting to sync
              </span>
              <button
                type="button"
                disabled={syncingQueue}
                onClick={syncOfflineQueue}
                className="h-7 px-2.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3 h-3 ${syncingQueue ? 'animate-spin' : ''}`} />
                {syncingQueue ? 'Syncing...' : 'Sync Now'}
              </button>
            </div>
          )}

          <div className="p-2.5 bg-white border-b border-[#E4E4E7] space-y-2 shrink-0">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search item..."
                  className="w-full h-9 pl-8 pr-7 rounded-xl bg-[#F4F4F5] text-[12.5px] text-[#18181B] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#18181B]/20"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#71717A] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowCustomForm((v) => !v)}
                className={`h-9 px-2.5 rounded-xl border text-[11.5px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                  showCustomForm
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-[#F4F4F5] hover:bg-[#ECFDF5] text-[#18181B] border-transparent'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Custom</span>
              </button>

              <button
                type="button"
                onClick={() => setCompactGrid((v) => !v)}
                title={compactGrid ? 'Switch to photo tiles' : 'Switch to compact tiles'}
                aria-label="Toggle compact tile grid"
                className="h-9 w-9 rounded-xl bg-[#F4F4F5] hover:bg-[#ECFDF5] text-[#52525B] hover:text-[#18181B] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                {compactGrid ? <Grid2x2 className="w-4 h-4" /> : <Grid3x3 className="w-4 h-4" />}
              </button>
            </div>

            {showCustomForm && (
              <form
                onSubmit={handleAddCustomItem}
                className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F4F4F5]"
              >
                <input
                  type="text"
                  required
                  autoFocus
                  maxLength={80}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Custom item / booth bundle name"
                  className="flex-1 min-w-[140px] h-8 px-2.5 rounded-lg border border-[#D4D4D8] text-[12px] focus:outline-none focus:border-[#18181B]"
                />
                <input
                  type="number"
                  required
                  step="0.10"
                  min="0"
                  value={customPriceStr}
                  onChange={(e) => setCustomPriceStr(e.target.value)}
                  placeholder={`${currency} 0.00`}
                  className="w-[84px] h-8 px-2 rounded-lg border border-[#D4D4D8] text-[12px] font-semibold tabular-nums text-right focus:outline-none focus:border-[#18181B]"
                />
                <button
                  type="submit"
                  className="h-8 px-3 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[11.5px] font-semibold cursor-pointer"
                >
                  Add
                </button>
              </form>
            )}
          </div>

          <div
            ref={feedRef}
            onScroll={handleFeedScroll}
            className="relative flex-1 overflow-y-auto p-3 pb-24 md:pb-6 space-y-6 scroll-smooth no-scrollbar"
          >
            {groupedSections.length === 0 ? (
              <div className="py-16 text-center text-[12.5px] text-[#71717A]">
                No items matched “{search}”.
              </div>
            ) : (
              groupedSections.map(({ category, index, items: secItems }) => (
                <div
                  key={category.id}
                  ref={(el) => {
                    sectionRefs.current[category.id] = el;
                  }}
                >
                  {/* Category Section Title Divider (visual landmark for quick relocation) */}
                  <div className="flex items-center gap-2.5 mb-2.5 pt-0.5">
                    <div className="flex items-baseline gap-1.5 shrink-0">
                      <span className="font-mono text-[10.5px] font-bold text-[#18181B]/65 tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-display text-[15px] sm:text-[16px] font-bold text-[#18181B] tracking-[-0.02em] leading-none">
                        {category.label}
                      </h3>
                    </div>
                    <span
                      className="h-px flex-1 bg-gradient-to-r from-[#D4D4D8] via-[#E4E4E7] to-transparent"
                      aria-hidden="true"
                    />
                    <span className="text-[10.5px] font-medium text-[#71717A] tabular-nums shrink-0">
                      {secItems.length} {secItems.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  <div
                    className={
                      compactGrid
                        ? 'grid grid-cols-1 xl:grid-cols-2 gap-2'
                        : 'grid grid-cols-2 lg:grid-cols-3 gap-2.5'
                    }
                  >
                    {secItems.map((it) => {
                      const qtyInTicket = countByItemId[it.id] ?? 0;

                      if (compactGrid) {
                        return (
                          <button
                            key={it.id}
                            type="button"
                            onClick={() => handleTapProduct(it)}
                            className="relative bg-white rounded-xl border border-[#E4E4E7] hover:border-[#18181B] active:scale-[0.98] transition-all p-2 flex items-center gap-2.5 text-left cursor-pointer group"
                          >
                            {qtyInTicket > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 z-10 min-w-[20px] h-[20px] px-1 rounded-full bg-[#18181B] text-white text-[10.5px] font-extrabold flex items-center justify-center tabular-nums shadow-xs">
                                {qtyInTicket}
                              </span>
                            )}

                            {/* Small Thumbnail */}
                            <div className="w-10 h-10 rounded-lg bg-[#F4F4F5] overflow-hidden shrink-0 flex items-center justify-center">
                              {it.imageUrl ? (
                                <img
                                  src={it.imageUrl}
                                  alt={it.title}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-[80px] scale-[0.46] origin-center pointer-events-none">
                                  <ProductIllustration
                                    type={it.illustrationKey as IllustrationType}
                                  />
                                </div>
                              )}
                            </div>

                            {/* Title */}
                            <div className="min-w-0 flex-1">
                              <h4 className="font-display text-[12.5px] font-bold text-[#18181B] leading-snug line-clamp-2 group-hover:text-[#18181B]">
                                {it.title}
                              </h4>
                              {(it.modifierGroupIds?.length ?? 0) > 0 && (
                                <span className="text-[9.5px] text-[#71717A]">Options</span>
                              )}
                            </div>

                            {/* Right-Aligned Price */}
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
                          className="relative bg-white rounded-2xl border border-[#E4E4E7] hover:border-[#18181B] active:scale-[0.97] transition-all p-2.5 text-left flex flex-col cursor-pointer group"
                        >
                          {qtyInTicket > 0 && (
                            <span className="absolute top-1.5 right-1.5 z-10 min-w-[20px] h-[20px] px-1 rounded-full bg-[#18181B] text-white text-[10.5px] font-extrabold flex items-center justify-center tabular-nums shadow-xs">
                              {qtyInTicket}
                            </span>
                          )}

                          <div className="w-full aspect-square rounded-xl bg-[#F4F4F5] overflow-hidden mb-2 flex items-center justify-center">
                            {it.imageUrl ? (
                              <img
                                src={it.imageUrl}
                                alt={it.title}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center p-1 pointer-events-none">
                                <ProductIllustration
                                  type={it.illustrationKey as IllustrationType}
                                />
                              </div>
                            )}
                          </div>

                          <h4 className="font-display text-[12.5px] font-bold text-[#18181B] leading-snug line-clamp-2 group-hover:text-[#18181B]">
                            {it.title}
                          </h4>
                          <div className="mt-auto pt-1 flex items-center justify-between gap-1">
                            {(it.modifierGroupIds?.length ?? 0) > 0 ? (
                              <span className="text-[9px] font-semibold text-[#71717A] bg-[#F4F4F5] px-1.5 py-0.5 rounded">
                                Options
                              </span>
                            ) : (
                              <span />
                            )}
                            <span className="text-[12px] font-bold text-[#18181B] tabular-nums">
                              {currency} {(it.priceSen / 100).toFixed(2)}
                            </span>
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
      </div>

      {/* RIGHT: Tablet & Desktop Sticky Register (visible from md: 768px+) */}
      <div className="hidden md:block md:col-span-5 lg:col-span-4 md:sticky md:top-[64px]">
        {renderTicketCard(false)}
      </div>

      {/* PHONE ONLY (< md): Floating Bottom Ticket Bar */}
      {totalCount > 0 && !mobileTicketOpen && (
        <div className="md:hidden fixed bottom-[max(14px,env(safe-area-inset-bottom))] inset-x-3 z-30">
          <button
            type="button"
            onClick={() => setMobileTicketOpen(true)}
            className="w-full h-14 px-4 rounded-2xl bg-[#18181B] hover:bg-[#09090B] active:scale-[0.99] text-white shadow-[0_12px_30px_rgba(20,83,60,0.38)] flex items-center justify-between gap-3 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="min-w-[26px] h-[26px] px-1.5 rounded-full bg-white text-[#18181B] text-[12px] font-extrabold flex items-center justify-center tabular-nums shrink-0">
                {totalCount}
              </span>
              <div className="text-left min-w-0">
                <span className="block text-[12.5px] font-bold leading-tight truncate">
                  {ticketPreviewText}
                </span>
                <span className="block text-[10.5px] text-white/80 leading-tight mt-0.5">
                  Tap to review & charge
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-display text-[15px] font-extrabold tabular-nums">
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
