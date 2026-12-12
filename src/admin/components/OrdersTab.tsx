import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Bike,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  Navigation,
  Package,
  Phone,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Store,
  X,
  XCircle,
} from 'lucide-react';
import { WhatsAppIcon } from '../../components/icons/WhatsAppIcon';
import {
  adminApi,
  type AdminOrder,
  type OrderStatus,
  type PaymentStatus,
} from '../adminApi';
import { formatWeight } from '../../lib/shipping';
import { buildWhatsAppUrl } from '../../lib/whatsapp';

const ORDERS_PER_PAGE = 20;

const STATUS_FILTERS: Array<{ id: string; label: string }> = [
  { id: 'active', label: 'Active' },
  { id: 'pending', label: 'Pending' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'completed', label: 'Completed' },
  { id: 'all', label: 'All' },
];

const PREV_STATUS_MAP: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  preparing: { status: 'pending', label: 'Back to Pending' },
  ready: { status: 'preparing', label: 'Back to Preparing' },
  completed: { status: 'ready', label: 'Back to Ready' },
  cancelled: { status: 'pending', label: 'Reopen Order' },
};

const NEXT_STATUS_MAP: Partial<
  Record<OrderStatus, { status: OrderStatus; label: string; shortLabel: string }>
> = {
  pending: { status: 'preparing', label: 'Start Preparing', shortLabel: 'Start' },
  preparing: { status: 'ready', label: 'Mark Ready', shortLabel: 'Ready' },
  ready: { status: 'completed', label: 'Complete Order', shortLabel: 'Done' },
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_TEXT_COLOR: Record<OrderStatus, string> = {
  pending: 'text-amber-700',
  preparing: 'text-blue-700',
  ready: 'text-emerald-700',
  completed: 'text-[#71717A]',
  cancelled: 'text-rose-600',
};

const PAYMENT_TEXT: Record<PaymentStatus, { label: string; cls: string }> = {
  unpaid: { label: 'Unpaid', cls: 'text-rose-600' },
  pending_verification: { label: 'Verify Receipt', cls: 'text-amber-700' },
  partial: { label: 'Partial', cls: 'text-sky-700' },
  paid: { label: 'Paid', cls: 'text-emerald-700' },
};

export const OrdersTab: React.FC<{
  currency: string;
  lalamoveEnabled?: boolean;
  partialPaymentEnabled?: boolean;
}> = ({ currency, lalamoveEnabled = false, partialPaymentEnabled = false }) => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState('active');
  const [channelFilter, setChannelFilter] = useState<'exclude_walkin' | 'walkin_only'>(
    'exclude_walkin'
  );
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);
  const [receiptAmountStr, setReceiptAmountStr] = useState('');
  const [depositDraftStr, setDepositDraftStr] = useState('');
  const [showDepositInput, setShowDepositInput] = useState(false);
  const [lalaError, setLalaError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shippingDrafts, setShippingDrafts] = useState<
    Record<string, { courier: string; tracking: string }>
  >({});

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const confirmCancelTimerRef = useRef<number | null>(null);
  const [undoToast, setUndoToast] = useState<{
    orderId: string;
    queueNumber: string;
    fromStatus: OrderStatus;
    toStatus: OrderStatus;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (confirmCancelTimerRef.current) window.clearTimeout(confirmCancelTimerRef.current);
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  const handleSaveShipping = async (order: AdminOrder) => {
    const draft = shippingDrafts[order.id] ?? {
      courier: order.courierName ?? '',
      tracking: order.trackingNumber ?? '',
    };
    setBusyId(order.id);
    try {
      await adminApi.updateOrderShipping(order.id, {
        courierName: draft.courier.trim() || null,
        trackingNumber: draft.tracking.trim() || null,
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                courierName: draft.courier.trim() || null,
                trackingNumber: draft.tracking.trim() || null,
              }
            : o
        )
      );
    } finally {
      setBusyId(null);
    }
  };

  const buildOrderNotifyWhatsApp = (order: AdminOrder) => {
    const greeting = order.customerName ? `Hi ${order.customerName},` : 'Hi,';
    const parts = [`${greeting} update for your order *#${order.queueNumber}*:`];
    if (order.trackingNumber) {
      parts.push(
        `Your parcel has been shipped via *${order.courierName || 'Courier'}*.\nTracking #: *${order.trackingNumber}*`
      );
    } else if (order.status === 'ready') {
      parts.push('Your order is ready for collection!');
    } else if (order.status === 'completed') {
      parts.push('Your order is complete. Thank you for shopping with us!');
    } else {
      parts.push(`Current status: *${order.status}*.`);
    }
    parts.push(`Total: ${currency} ${(order.totalSen / 100).toFixed(2)}`);
    return buildWhatsAppUrl(parts.join('\n\n'), order.customerPhone);
  };

  const loadOrders = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const data = await adminApi.getOrders();
      setOrders(data);
    } finally {
      setLoading(false);
      if (manual) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();

    // Smart visibility-aware polling: every 15s only while tab is visible,
    // plus an immediate refresh when staff returns to the tab.
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        loadOrders();
      }
    }, 15_000);

    const handleVisibility = () => {
      if (!document.hidden) {
        loadOrders();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadOrders]);

  const handleStatusChange = async (
    orderId: string,
    status: OrderStatus,
    options?: { skipUndo?: boolean }
  ) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    const prevStatus = targetOrder?.status;
    setConfirmCancelId(null);
    if (confirmCancelTimerRef.current) {
      window.clearTimeout(confirmCancelTimerRef.current);
      confirmCancelTimerRef.current = null;
    }

    setBusyId(orderId);
    try {
      await adminApi.updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      window.dispatchEvent(new Event('bleemy:orders-changed'));

      if (!options?.skipUndo && targetOrder && prevStatus && prevStatus !== status) {
        setUndoToast({
          orderId,
          queueNumber: targetOrder.queueNumber,
          fromStatus: prevStatus,
          toStatus: status,
        });
        if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
        undoTimerRef.current = window.setTimeout(() => {
          setUndoToast(null);
        }, 5500);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRequestCancel = (orderId: string) => {
    if (confirmCancelId === orderId) {
      handleStatusChange(orderId, 'cancelled');
      return;
    }
    setConfirmCancelId(orderId);
    if (confirmCancelTimerRef.current) window.clearTimeout(confirmCancelTimerRef.current);
    confirmCancelTimerRef.current = window.setTimeout(() => {
      setConfirmCancelId((curr) => (curr === orderId ? null : curr));
    }, 4000);
  };

  const handleUndoStatus = async () => {
    if (!undoToast) return;
    const { orderId, fromStatus } = undoToast;
    setUndoToast(null);
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    await handleStatusChange(orderId, fromStatus, { skipUndo: true });
  };

  const handlePaymentChange = async (
    orderId: string,
    paymentStatus: PaymentStatus,
    paidSen?: number
  ) => {
    setBusyId(orderId);
    try {
      const res = await adminApi.updateOrderPayment(orderId, paymentStatus, paidSen);
      const nextStatus = res.paymentStatus ?? paymentStatus;
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          const nextPaidSen =
            res.paidSen !== undefined
              ? res.paidSen
              : nextStatus === 'paid'
                ? o.totalSen
                : nextStatus === 'unpaid'
                  ? 0
                  : paidSen ?? o.paidSen ?? 0;
          return { ...o, paymentStatus: nextStatus, paidSen: nextPaidSen };
        })
      );
      setShowDepositInput(false);
      setDepositDraftStr('');
      window.dispatchEvent(new Event('bleemy:orders-changed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleBookLalamove = async (orderId: string) => {
    setBusyId(orderId);
    setLalaError(null);
    try {
      const res = await adminApi.bookLalamove(orderId);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                lalamoveOrderId: res.lalamoveOrderId,
                lalamoveStatus: res.lalamoveStatus,
                lalamoveShareLink: res.lalamoveShareLink,
              }
            : o
        )
      );
    } catch (err) {
      setLalaError(err instanceof Error ? err.message : 'Lalamove booking failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncLalamove = async (orderId: string) => {
    setBusyId(orderId);
    setLalaError(null);
    try {
      const res = await adminApi.syncLalamove(orderId);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                lalamoveStatus: res.lalamoveStatus,
                lalamoveShareLink: res.lalamoveShareLink,
              }
            : o
        )
      );
    } catch (err) {
      setLalaError(err instanceof Error ? err.message : 'Could not sync Lalamove status');
    } finally {
      setBusyId(null);
    }
  };

  const query = search.trim().toLowerCase();

  const channelOrders = useMemo(
    () =>
      orders.filter((o) =>
        channelFilter === 'walkin_only' ? o.channel === 'pos' : o.channel !== 'pos'
      ),
    [orders, channelFilter]
  );

  const filteredOrders = useMemo(() => {
    return channelOrders.filter((o) => {
      const statusMatch =
        filter === 'all'
          ? true
          : filter === 'active'
          ? o.status === 'pending' || o.status === 'preparing' || o.status === 'ready'
          : o.status === filter;
      if (!statusMatch) return false;
      if (!query) return true;
      return (
        o.queueNumber.toLowerCase().includes(query) ||
        (o.customerName?.toLowerCase().includes(query) ?? false) ||
        (o.customerPhone?.toLowerCase().includes(query) ?? false) ||
        (o.trackingNumber?.toLowerCase().includes(query) ?? false) ||
        o.items.some((it) => it.titleSnapshot.toLowerCase().includes(query))
      );
    });
  }, [channelOrders, filter, query]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * ORDERS_PER_PAGE;
  const paginatedOrders = filteredOrders.slice(startIdx, startIdx + ORDERS_PER_PAGE);

  const activeCount = useMemo(
    () =>
      channelOrders.filter(
        (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready'
      ).length,
    [channelOrders]
  );

  // Keep a valid selected order for the docked desktop/tablet inspector
  const activeOrder = useMemo(() => {
    if (selectedOrderId) {
      const match = orders.find((o) => o.id === selectedOrderId);
      if (match) return match;
    }
    return paginatedOrders[0] ?? filteredOrders[0] ?? null;
  }, [selectedOrderId, orders, paginatedOrders, filteredOrders]);

  useEffect(() => {
    if (!selectedOrderId && paginatedOrders[0]) {
      setSelectedOrderId(paginatedOrders[0].id);
    }
  }, [selectedOrderId, paginatedOrders]);

  const handleSelectOrder = (order: AdminOrder) => {
    setSelectedOrderId(order.id);
    setConfirmCancelId(null);
    setMobileDetailOpen(true);
  };

  const handleCopyDelivery = (order: AdminOrder) => {
    navigator.clipboard?.writeText(
      [
        `${order.customerName || ''} ${order.customerPhone || ''}`.trim(),
        order.deliveryAddress || '',
        order.deliveryNotes ? `Note: ${order.deliveryNotes}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    );
    setCopiedId(order.id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === order.id ? null : curr));
    }, 1800);
  };

  // =========================================================================
  // RIGHT DOCKED ORDER TICKET INSPECTOR (EXACT TWIN OF POS TICKET)
  // =========================================================================
  const renderOrderInspector = (order: AdminOrder | null, isSheet: boolean) => {
    if (!order) {
      return (
        <div className="bg-white h-full flex flex-col overflow-hidden">
          <div className="h-11 px-3.5 border-b border-[#E4E4E7] flex items-center justify-between shrink-0">
            <h2 className="font-display text-[13.5px] font-bold text-[#18181B]">Order Ticket</h2>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <Clock className="w-5 h-5 text-[#D4D4D8] mb-1.5" aria-hidden="true" />
            <p className="text-[12px] text-[#71717A]">Select an order to view details</p>
          </div>
        </div>
      );
    }

    const payInfo = PAYMENT_TEXT[order.paymentStatus];
    const nextAction = NEXT_STATUS_MAP[order.status];
    const prevAction = PREV_STATUS_MAP[order.status];
    const timeStr = new Date(order.createdAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const phoneDigits = order.customerPhone
      ? order.customerPhone.replace(/\D/g, '').slice(0, 12)
      : '';
    const isBusy = busyId === order.id;

    return (
      <div
        className={`bg-white flex flex-col overflow-hidden ${
          isSheet ? 'rounded-t-2xl max-h-[90dvh] w-full shadow-2xl animate-sheet-up' : 'h-full'
        }`}
      >
        {isSheet && (
          <div
            className="w-9 h-1 bg-[#D4D4D8] rounded-full mx-auto mt-2.5 mb-0.5 shrink-0"
            aria-hidden="true"
          />
        )}

        {/* Slim Ticket Header (Exact h-11 Flush-Aligned with Queue Toolbar) */}
        <div className="h-11 px-3.5 border-b border-[#E4E4E7] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <h2 className="font-display text-[14px] font-extrabold text-[#18181B] tabular-nums shrink-0">
              #{order.queueNumber}
            </h2>
            <span className={`text-[11.5px] font-semibold truncate ${STATUS_TEXT_COLOR[order.status]}`}>
              · {STATUS_LABEL[order.status]}
            </span>
            <span className="text-[11px] text-[#71717A] shrink-0">
              · {order.channel === 'pos' ? 'Walk-in' : 'Online'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {prevAction && (
              <button
                type="button"
                disabled={isBusy}
                title={prevAction.label}
                aria-label={prevAction.label}
                onClick={() => handleStatusChange(order.id, prevAction.status)}
                className="w-7 h-7 rounded-lg hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] hover:text-[#18181B] cursor-pointer disabled:opacity-45"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <a
              href={buildOrderNotifyWhatsApp(order)}
              target="_blank"
              rel="noreferrer"
              title="Notify customer on WhatsApp"
              aria-label="Notify customer on WhatsApp"
              className="w-7 h-7 rounded-lg hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] hover:text-[#18181B] cursor-pointer"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
            </a>
            {isSheet && (
              <button
                type="button"
                aria-label="Close order details"
                onClick={() => setMobileDetailOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Ticket Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-3 no-scrollbar">
          {/* Customer & Payment Meta Summary */}
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-bold text-[#18181B] truncate">
                {order.customerName || (order.channel === 'pos' ? 'Walk-in Customer' : 'Customer')}
              </span>
              <span className={`text-[11.5px] font-semibold shrink-0 ${payInfo.cls}`}>
                {payInfo.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#71717A] tabular-nums">
              <span>{timeStr}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#52525B] font-medium">
                {order.paymentMethod === 'duitnow_qr' ? (
                  <>
                    <QrCode className="w-3 h-3" /> DuitNow QR
                  </>
                ) : (
                  <>
                    <Banknote className="w-3 h-3" /> Counter
                  </>
                )}
              </span>
              {phoneDigits && (
                <>
                  <span>·</span>
                  <a
                    href={`tel:${phoneDigits}`}
                    className="inline-flex items-center gap-0.5 text-[#52525B] hover:text-[#18181B] hover:underline font-medium"
                  >
                    <Phone className="w-2.5 h-2.5" />
                    {phoneDigits}
                  </a>
                </>
              )}
              {order.tableOrPickup && order.fulfillmentType === 'pickup' && (
                <>
                  <span>·</span>
                  <span>{order.tableOrPickup}</span>
                </>
              )}
            </div>
          </div>

          {/* DuitNow Receipt Proof Action Strip */}
          {order.paymentProofUrl && (() => {
            const isVerified = order.paymentStatus === 'paid';
            return (
              <div
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                  isVerified
                    ? 'bg-emerald-50/85 border-emerald-200'
                    : 'bg-amber-50/75 border-amber-200/80'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isVerified && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-[11.5px] font-semibold ${
                        isVerified ? 'text-emerald-950' : 'text-amber-950'
                      }`}
                    >
                      {isVerified ? 'Receipt verified' : 'Payment receipt uploaded'}
                    </p>
                    <p
                      className={`text-[10.5px] ${
                        isVerified ? 'text-emerald-700' : 'text-amber-800'
                      }`}
                    >
                      {isVerified ? 'Verified as paid · Tap to view or undo' : 'Tap to inspect & verify'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const remainingSen = Math.max(0, order.totalSen - (order.paidSen ?? 0));
                    setReceiptAmountStr((remainingSen / 100).toFixed(2));
                    setReceiptOrderId(order.id);
                  }}
                  className={`h-7 px-2.5 rounded-lg bg-white border text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer ${
                    isVerified
                      ? 'border-emerald-300 hover:bg-emerald-50 text-emerald-800'
                      : 'border-amber-300 hover:bg-amber-50 text-amber-900'
                  }`}
                >
                  <ExternalLink className="w-3 h-3" />
                  View
                </button>
              </div>
            );
          })()}

          {/* Postage Fulfillment Block */}
          {order.fulfillmentType === 'postage' && (() => {
            const draft = shippingDrafts[order.id] ?? {
              courier: order.courierName ?? '',
              tracking: order.trackingNumber ?? '',
            };
            return (
              <div className="p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
                <div className="flex items-start gap-2 text-[11.5px]">
                  <Package className="w-3.5 h-3.5 text-[#18181B] shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#18181B]">
                        Postage · {order.postageZone === 'east' ? 'East MY' : 'West MY'}
                      </span>
                      <span className="text-[11px] font-semibold text-[#52525B] tabular-nums shrink-0">
                        {order.deliveryFeeSen > 0
                          ? `${currency} ${(order.deliveryFeeSen / 100).toFixed(2)}`
                          : 'Free'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#52525B] mt-0.5 leading-snug break-words">
                      {order.deliveryAddress || 'No shipping address provided'}
                    </p>
                    {order.totalWeightGrams && order.totalWeightGrams > 0 && (
                      <p className="text-[10.5px] text-[#71717A] mt-0.5 tabular-nums">
                        Weight: {formatWeight(order.totalWeightGrams)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-1.5 pt-2 border-t border-[#E4E4E7]">
                  <input
                    type="text"
                    maxLength={40}
                    value={draft.courier}
                    onChange={(e) =>
                      setShippingDrafts((prev) => ({
                        ...prev,
                        [order.id]: { ...draft, courier: e.target.value },
                      }))
                    }
                    placeholder="Courier"
                    className="col-span-5 h-7.5 px-2 rounded-lg border border-[#E4E4E7] bg-white text-[11px] text-[#18181B] focus:outline-none focus:border-[#18181B]"
                  />
                  <input
                    type="text"
                    maxLength={80}
                    value={draft.tracking}
                    onChange={(e) =>
                      setShippingDrafts((prev) => ({
                        ...prev,
                        [order.id]: { ...draft, tracking: e.target.value },
                      }))
                    }
                    placeholder="Tracking #"
                    className="col-span-5 h-7.5 px-2 rounded-lg border border-[#E4E4E7] bg-white text-[11px] font-mono text-[#18181B] focus:outline-none focus:border-[#18181B]"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSaveShipping(order)}
                    className="col-span-2 h-7.5 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Delivery Fulfillment Block */}
          {order.fulfillmentType === 'delivery' && (() => {
            const navQuery =
              order.deliveryLat && order.deliveryLng
                ? `${order.deliveryLat},${order.deliveryLng}`
                : order.deliveryAddress || '';
            const mapsUrl = navQuery
              ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(navQuery)}`
              : null;
            const wazeUrl = navQuery
              ? `https://waze.com/ul?q=${encodeURIComponent(navQuery)}&navigate=yes`
              : null;

            return (
              <div className="p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
                <div className="flex items-start justify-between gap-2 text-[11.5px]">
                  <div className="flex items-start gap-2 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-[#18181B] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-semibold text-[#18181B] block">Delivery</span>
                      <p className="text-[11px] text-[#52525B] mt-0.5 leading-snug break-words">
                        {order.deliveryAddress || 'No address provided'}
                      </p>
                      {order.deliveryNotes && (
                        <p className="text-[10.5px] text-[#71717A] mt-0.5">
                          Note: {order.deliveryNotes}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyDelivery(order)}
                    className="h-7 px-2 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#18181B] text-[#18181B] text-[10.5px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedId === order.id ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-[#E4E4E7]">
                  <div className="flex items-center gap-1.5">
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="h-7 px-2 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#18181B] text-[#18181B] text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Navigation className="w-3 h-3" />
                        Maps
                      </a>
                    )}
                    {wazeUrl && (
                      <a
                        href={wazeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="h-7 px-2 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#18181B] text-[#18181B] text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Waze
                      </a>
                    )}
                  </div>

                  {order.lalamoveOrderId ? (
                    <div className="flex items-center gap-1">
                      <span className="text-[10.5px] font-bold text-[#18181B]">
                        {order.lalamoveStatus || 'BOOKED'}
                      </span>
                      {order.lalamoveShareLink && (
                        <a
                          href={order.lalamoveShareLink}
                          target="_blank"
                          rel="noreferrer"
                          className="h-7 px-2 rounded-lg bg-[#18181B] text-white text-[10.5px] font-semibold inline-flex items-center gap-1"
                        >
                          Track
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSyncLalamove(order.id)}
                        className="h-7 px-2 rounded-lg bg-white border border-[#E4E4E7] text-[#18181B] text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                      </button>
                    </div>
                  ) : lalamoveEnabled ? (
                    <button
                      type="button"
                      disabled={isBusy || order.status === 'cancelled'}
                      onClick={() => handleBookLalamove(order.id)}
                      className="h-7 px-2.5 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
                    >
                      <Bike className="w-3 h-3" />
                      Book Rider
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#71717A] tabular-nums">
                      Self delivery
                      {order.deliveryFeeSen > 0
                        ? ` · ${currency} ${(order.deliveryFeeSen / 100).toFixed(2)}`
                        : ' · Free'}
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Order Items List */}
          <div>
            <div className="flex items-center justify-between pb-1.5 border-b border-[#F4F4F5]">
              <span className="text-[11px] font-semibold text-[#71717A]">
                Items ({order.items.reduce((sum, i) => sum + i.qty, 0)})
              </span>
              {order.voucherCode && (
                <span className="text-[10.5px] font-semibold text-emerald-700">
                  Promo: {order.voucherCode}
                </span>
              )}
            </div>
            <div className="divide-y divide-[#F4F4F5]">
              {order.items.map((item) => (
                <div key={item.id} className="py-2 flex items-start justify-between gap-2 text-[12.5px]">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#18181B] leading-snug">
                      <span className="font-bold mr-1.5 tabular-nums">{item.qty}×</span>
                      {item.titleSnapshot}
                    </p>
                    {item.optionSummary && (
                      <p className="text-[10.5px] text-[#71717A] leading-snug mt-0.5">
                        {item.optionSummary}
                      </p>
                    )}
                    {item.notes && (
                      <p className="text-[10.5px] text-amber-700 italic mt-0.5">
                        “{item.notes}”
                      </p>
                    )}
                  </div>
                  <span className="text-[12px] font-semibold text-[#18181B] tabular-nums shrink-0">
                    {currency} {((item.unitPriceSen * item.qty) / 100).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Totals Breakdown */}
          <div className="pt-2 border-t border-[#E4E4E7] space-y-1 text-[12px] text-[#71717A] tabular-nums">
            <div className="flex items-center justify-between">
              <span>Subtotal</span>
              <span className="text-[#18181B]">
                {currency} {(order.subtotalSen / 100).toFixed(2)}
              </span>
            </div>
            {order.discountSen > 0 && (
              <div className="flex items-center justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{currency} {(order.discountSen / 100).toFixed(2)}</span>
              </div>
            )}
            {order.deliveryFeeSen > 0 && (
              <div className="flex items-center justify-between">
                <span>{order.fulfillmentType === 'postage' ? 'Postage' : 'Delivery'}</span>
                <span className="text-[#18181B]">
                  {currency} {(order.deliveryFeeSen / 100).toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1.5 border-t border-[#F4F4F5] text-[13.5px] font-bold text-[#18181B]">
              <span>Total</span>
              <span>
                {currency} {(order.totalSen / 100).toFixed(2)}
              </span>
            </div>
            {order.paymentStatus === 'partial' && (
              <>
                <div className="flex items-center justify-between text-emerald-700 font-medium">
                  <span>Paid (Deposit)</span>
                  <span>
                    {currency} {((order.paidSen ?? 0) / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sky-700 font-bold">
                  <span>Balance Due</span>
                  <span>
                    {currency} {(Math.max(0, order.totalSen - (order.paidSen ?? 0)) / 100).toFixed(2)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Pinned Ticket Actions Footer (Matches POS Register Footer) */}
        <div className="p-3 border-t border-[#E4E4E7] bg-[#FAFAFA] space-y-2 shrink-0 pb-[max(12px,env(safe-area-inset-bottom))]">
          {/* Optional Inline Deposit Recorder */}
          {partialPaymentEnabled &&
            showDepositInput &&
            order.paymentStatus !== 'paid' &&
            order.status !== 'cancelled' && (
              <div className="flex items-center gap-1.5 bg-sky-50/80 border border-sky-200 rounded-lg p-1.5">
                <span className="text-[11px] font-semibold text-sky-900 pl-1 shrink-0">
                  + {currency}
                </span>
                <input
                  type="number"
                  step="0.50"
                  min="0"
                  value={depositDraftStr}
                  onChange={(e) => setDepositDraftStr(e.target.value)}
                  placeholder={(
                    Math.max(0, order.totalSen - (order.paidSen ?? 0)) / 100
                  ).toFixed(2)}
                  className="flex-1 min-w-0 h-7 px-2 rounded-md border border-sky-200 bg-white text-[11.5px] font-bold tabular-nums text-right focus:outline-none focus:border-sky-600"
                />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    const addSen = Math.max(0, Math.round((parseFloat(depositDraftStr) || 0) * 100));
                    if (addSen <= 0) return;
                    const nextPaid = Math.min(order.totalSen, (order.paidSen ?? 0) + addSen);
                    handlePaymentChange(
                      order.id,
                      nextPaid >= order.totalSen ? 'paid' : 'partial',
                      nextPaid
                    );
                  }}
                  className="h-7 px-2.5 rounded-md bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDepositInput(false);
                    setDepositDraftStr('');
                  }}
                  className="w-7 h-7 rounded-md hover:bg-sky-100 text-sky-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

          {/* Secondary Utility Actions */}
          <div className="flex items-center gap-1.5">
            {order.paymentStatus !== 'paid' && order.status !== 'cancelled' && (
              <>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handlePaymentChange(order.id, 'paid', order.totalSen)}
                  className="flex-1 h-8.5 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {order.paymentStatus === 'partial'
                      ? `Collect ${currency} ${(
                          Math.max(0, order.totalSen - (order.paidSen ?? 0)) / 100
                        ).toFixed(2)}`
                      : 'Mark Paid'}
                  </span>
                </button>
                {partialPaymentEnabled && !showDepositInput && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setShowDepositInput(true)}
                    className="h-8.5 px-2.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-[11.5px] font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    Deposit
                  </button>
                )}
              </>
            )}

            <a
              href={buildOrderNotifyWhatsApp(order)}
              target="_blank"
              rel="noreferrer"
              className="flex-1 h-8.5 px-2.5 rounded-lg bg-white hover:bg-[#F4F4F5] border border-[#E4E4E7] text-[#18181B] text-[11.5px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
              <span>WhatsApp</span>
            </a>

            {(order.status === 'pending' || order.status === 'preparing') && (
              <button
                type="button"
                aria-label={confirmCancelId === order.id ? 'Confirm cancel order' : 'Cancel order'}
                title={confirmCancelId === order.id ? 'Click again to cancel' : 'Cancel order'}
                disabled={isBusy}
                onClick={() => handleRequestCancel(order.id)}
                className={`h-8.5 rounded-lg border flex items-center justify-center gap-1 cursor-pointer transition-all disabled:opacity-50 shrink-0 ${
                  confirmCancelId === order.id
                    ? 'px-2.5 bg-rose-600 hover:bg-rose-700 border-rose-600 text-white text-[11px] font-semibold'
                    : 'w-8.5 bg-white border-[#E4E4E7] hover:bg-rose-50 hover:text-rose-600 text-[#71717A]'
                }`}
              >
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                {confirmCancelId === order.id && <span>Cancel?</span>}
              </button>
            )}
          </div>

          {/* Primary Pipeline Progression Button */}
          {nextAction ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleStatusChange(order.id, nextAction.status)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#18181B] hover:bg-[#09090B] active:scale-[0.99] text-white text-[13.5px] font-bold flex items-center justify-between transition-all cursor-pointer disabled:opacity-45"
            >
              <span className="flex items-center gap-1.5">
                {order.status === 'ready' && <Check className="w-4 h-4" />}
                <span>{nextAction.label}</span>
              </span>
              <span className="tabular-nums text-[12.5px] font-semibold text-white/80">
                #{order.queueNumber}
              </span>
            </button>
          ) : prevAction ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleStatusChange(order.id, prevAction.status)}
              className="w-full h-10 px-3.5 rounded-xl bg-white hover:bg-[#F4F4F5] border border-[#E4E4E7] text-[#18181B] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{prevAction.label}</span>
            </button>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-full flex overflow-hidden bg-[#FAFAFA]">
      {/* LEFT: Edge-to-Edge Order Queue (Same Structural Shell as POS Catalog) */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Compact Single-Row Toolbar (Exact h-11 + border-b Flush-Aligned with Ticket Header) */}
        <div className="h-11 px-3 sm:px-4 bg-white border-b border-[#E4E4E7] flex items-center justify-between gap-2 shrink-0">
          {searchOpen ? (
            <div className="flex-1 flex items-center gap-1.5 min-w-0 xl:hidden">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setSearch('');
                      setSearchOpen(false);
                    }
                  }}
                  placeholder="Search queue #, name, item..."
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

          {/* Horizontal Status Tabs */}
          <nav
            aria-label="Order status filters"
            className={`${
              searchOpen ? 'hidden xl:flex' : 'flex'
            } items-center gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1 select-none`}
          >
            {STATUS_FILTERS.map((tab) => {
              const isActive = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilter(tab.id);
                    setPage(1);
                  }}
                  className={`h-7.5 px-2.5 rounded-lg text-[12px] whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#18181B] text-white font-semibold'
                      : 'text-[#52525B] font-medium hover:bg-[#F4F4F5] hover:text-[#18181B]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'active' && activeCount > 0 && (
                    <span
                      className={`text-[11px] tabular-nums ${
                        isActive ? 'text-white/75' : 'text-[#A1A1AA]'
                      }`}
                    >
                      · {activeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Search + Refresh */}
          <div
            className={`${
              searchOpen ? 'hidden xl:flex' : 'flex'
            } items-center gap-1.5 shrink-0 pl-2 border-l border-[#E4E4E7]`}
          >
            <button
              type="button"
              aria-label="Search orders"
              title="Search orders"
              onClick={() => setSearchOpen(true)}
              className={`xl:hidden h-7.5 w-7.5 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                search
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <div className="relative hidden xl:block w-40">
              <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search orders..."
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
          </div>
        </div>

        {/* Lalamove Error Banner (Below Flush Header) */}
        {lalaError && (
          <div className="px-3 sm:px-4 py-1.5 bg-rose-50 border-b border-rose-200 text-rose-700 text-[11.5px] flex items-center justify-between shrink-0">
            <span className="truncate">Lalamove: {lalaError}</span>
            <button
              type="button"
              onClick={() => setLalaError(null)}
              className="text-rose-500 hover:text-rose-800 cursor-pointer shrink-0 ml-2"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Full-Width Edge-to-Edge Order Queue */}
        <div className="flex-1 overflow-y-auto pb-4 bg-white no-scrollbar">
          {loading ? (
            <div className="py-16 text-center text-[12.5px] text-[#71717A]">Loading orders...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <Clock className="w-6 h-6 text-[#A1A1AA] mx-auto mb-2" />
              <p className="font-display text-[14px] font-semibold text-[#18181B]">
                No orders in this view
              </p>
              <p className="text-[11.5px] text-[#71717A] mt-0.5">
                {search ? `No matches for “${search}”.` : 'New orders auto-refresh every 15 seconds.'}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#E4E4E7]/80 border-b border-[#E4E4E7]/80">
                {paginatedOrders.map((order) => {
                  const isSelected = activeOrder?.id === order.id;
                  const payInfo = PAYMENT_TEXT[order.paymentStatus];
                  const nextAction = NEXT_STATUS_MAP[order.status];
                  const timeStr = new Date(order.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const itemsSummary = order.items
                    .slice(0, 2)
                    .map((it) => `${it.qty}× ${it.titleSnapshot}`)
                    .join(', ')
                    .concat(order.items.length > 2 ? ` +${order.items.length - 2}` : '');

                  const isPaid = order.paymentStatus === 'paid';
                  const isPendingVerify = order.paymentStatus === 'pending_verification';
                  const isPartial = order.paymentStatus === 'partial';

                  const rowBgCls = isPaid
                    ? isSelected
                      ? 'bg-emerald-50/95 md:border-l-emerald-500/75'
                      : 'bg-emerald-50/50 hover:bg-emerald-50/80 border-l-transparent'
                    : isPendingVerify
                    ? isSelected
                      ? 'bg-amber-50/95 md:border-l-amber-400/85'
                      : 'bg-amber-50/55 hover:bg-amber-50/85 border-l-transparent'
                    : isPartial
                    ? isSelected
                      ? 'bg-sky-50/95 md:border-l-sky-500/75'
                      : 'bg-sky-50/50 hover:bg-sky-50/80 border-l-transparent'
                    : isSelected
                    ? 'bg-[#F4F4F5]/90 md:border-l-[#71717A]/60'
                    : 'bg-white hover:bg-[#FAFAFA] border-l-transparent';

                  return (
                    <div
                      key={order.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectOrder(order)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectOrder(order);
                        }
                      }}
                      className={`w-full text-left border-l-[3px] px-3.5 sm:px-4 py-3 transition-colors cursor-pointer flex items-center justify-between gap-3 ${rowBgCls}`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        {/* Top Meta Line */}
                        <div className="flex items-center gap-1.5 flex-wrap text-[12px]">
                          <span className="font-display text-[14px] font-extrabold text-[#18181B] tabular-nums">
                            #{order.queueNumber}
                          </span>
                          <span className="text-[#D4D4D8]" aria-hidden="true">
                            ·
                          </span>
                          <span className={`font-semibold ${STATUS_TEXT_COLOR[order.status]}`}>
                            {STATUS_LABEL[order.status]}
                          </span>
                          {order.paymentStatus !== 'paid' && (
                            <>
                              <span className="text-[#D4D4D8]" aria-hidden="true">
                                ·
                              </span>
                              <span className={`font-semibold ${payInfo.cls}`}>
                                {payInfo.label}
                              </span>
                            </>
                          )}
                          <span className="text-[#D4D4D8]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[11px] text-[#71717A] tabular-nums">{timeStr}</span>
                        </div>

                        {/* Middle Items Line */}
                        <p className="text-[12.5px] font-medium text-[#18181B] truncate">
                          {itemsSummary}
                        </p>

                        {/* Bottom Customer & Fulfillment Line */}
                        <div className="flex items-center gap-1.5 text-[11px] text-[#71717A] truncate">
                          <span className="inline-flex items-center gap-1 text-[#52525B] font-medium shrink-0">
                            {order.fulfillmentType === 'postage' ? (
                              <>
                                <Package className="w-3 h-3" /> Postage
                              </>
                            ) : order.fulfillmentType === 'delivery' ? (
                              <>
                                <Bike className="w-3 h-3" /> Delivery
                              </>
                            ) : (
                              <>
                                <Store className="w-3 h-3" />{' '}
                                {order.channel === 'pos' ? 'Walk-in' : 'Pickup'}
                              </>
                            )}
                          </span>
                          {order.customerName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{order.customerName}</span>
                            </>
                          )}
                          {order.paymentProofUrl && order.paymentStatus !== 'paid' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium shrink-0">Receipt</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Right Price & Quick 1-Tap Advance */}
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right">
                          <span className="block font-display text-[13.5px] font-bold text-[#18181B] tabular-nums">
                            {currency} {(order.totalSen / 100).toFixed(2)}
                          </span>
                          {order.paymentStatus === 'paid' && (
                            <span className="block text-[10.5px] font-medium text-emerald-700">
                              Paid
                            </span>
                          )}
                          {order.paymentStatus === 'partial' && (
                            <span className="block text-[10.5px] font-medium text-sky-700 tabular-nums">
                              Bal {currency}{' '}
                              {(Math.max(0, order.totalSen - (order.paidSen ?? 0)) / 100).toFixed(2)}
                            </span>
                          )}
                        </div>

                        {nextAction ? (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusChange(order.id, nextAction.status);
                            }}
                            className="hidden sm:inline-flex h-7.5 px-2.5 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[11px] font-semibold items-center gap-1 cursor-pointer disabled:opacity-45 whitespace-nowrap"
                          >
                            {order.status === 'ready' && <Check className="w-3 h-3" />}
                            <span>{nextAction.shortLabel}</span>
                          </button>
                        ) : null}

                        <ChevronRight
                          className="w-4 h-4 text-[#A1A1AA] md:hidden shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-4 py-3">
                  <span className="text-[11.5px] text-[#71717A] tabular-nums">
                    {startIdx + 1}–{Math.min(startIdx + ORDERS_PER_PAGE, filteredOrders.length)} of{' '}
                    {filteredOrders.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="h-7.5 px-2.5 rounded-lg bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[11.5px] font-semibold text-[#18181B] flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev
                    </button>
                    <span className="px-2 text-[11.5px] font-semibold text-[#52525B] tabular-nums">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="h-7.5 px-2.5 rounded-lg bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[11.5px] font-semibold text-[#18181B] flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Pinned Bottom Bar: Walk-in Filter Toggle (Left) + Refresh (Right) */}
        <div className="shrink-0 bg-white border-t border-[#E4E4E7] px-3 sm:px-4 py-2 pb-[max(8px,env(safe-area-inset-bottom))] flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F4F4F5] min-w-0">
            <button
              type="button"
              onClick={() => {
                setChannelFilter('exclude_walkin');
                if (filter === 'all') setFilter('active');
                setPage(1);
              }}
              className={`h-7.5 px-2.5 sm:px-3 rounded-md text-[11.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                channelFilter === 'exclude_walkin'
                  ? 'bg-white text-[#18181B] shadow-2xs'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              Exclude Walk-in
            </button>
            <button
              type="button"
              onClick={() => {
                setChannelFilter('walkin_only');
                if (filter === 'active') setFilter('all');
                setPage(1);
              }}
              className={`h-7.5 px-2.5 sm:px-3 rounded-md text-[11.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                channelFilter === 'walkin_only'
                  ? 'bg-white text-[#18181B] shadow-2xs'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              Walk-in Only
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadOrders(true)}
            aria-label="Refresh orders"
            title="Refresh orders"
            className="h-8 px-2.5 rounded-lg bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#52525B] hover:text-[#18181B] text-[11.5px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* RIGHT: Docked Order Ticket Inspector (Exact Same Width as POS Ticket) */}
      <aside className="hidden md:flex md:flex-col w-[320px] lg:w-[360px] xl:w-[380px] shrink-0 border-l border-[#E4E4E7] bg-white h-full">
        {renderOrderInspector(activeOrder, false)}
      </aside>

      {/* PHONE ONLY (< md): Slide-Up Order Ticket Sheet */}
      {mobileDetailOpen && activeOrder && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-[#18181B]/45 backdrop-blur-[2px] flex flex-col justify-end"
          onClick={() => setMobileDetailOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            {renderOrderInspector(activeOrder, true)}
          </div>
        </div>
      )}

      {/* Floating Undo Toast after status change */}
      {undoToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 z-40 bg-[#18181B] text-white text-[12px] font-medium pl-3.5 pr-2 py-1.5 rounded-full shadow-xl flex items-center gap-2.5 max-w-[92vw]"
        >
          <span className="truncate">
            <strong>#{undoToast.queueNumber}</strong> → {STATUS_LABEL[undoToast.toStatus]}
          </span>
          <button
            type="button"
            onClick={handleUndoStatus}
            className="h-6.5 px-2.5 rounded-full bg-white/15 hover:bg-white/25 text-emerald-300 text-[11.5px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Undo
          </button>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setUndoToast(null)}
            className="w-6 h-6 rounded-full hover:bg-white/15 text-white/70 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* DuitNow Receipt Viewer Modal */}
      {receiptOrderId && (() => {
        const receiptOrder = orders.find((o) => o.id === receiptOrderId);
        if (!receiptOrder || !receiptOrder.paymentProofUrl) return null;
        const isVerified = receiptOrder.paymentStatus === 'paid';
        const isReceiptBusy = busyId === receiptOrder.id;
        const isPdf = receiptOrder.paymentProofUrl.toLowerCase().endsWith('.pdf');

        return (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setReceiptOrderId(null)}
          >
            <div
              className="bg-white rounded-2xl max-w-[460px] w-full p-4 shadow-xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E4E4E7]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-[14.5px] font-bold text-[#18181B]">
                      DuitNow Payment Receipt
                    </h3>
                    <span
                      className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                        isVerified
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {isVerified ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" />
                          Pending Verification
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#71717A] mt-0.5 tabular-nums">
                    Order <strong className="text-[#18181B]">#{receiptOrder.queueNumber}</strong> ·
                    Expected total{' '}
                    <strong className="text-[#18181B]">
                      {currency} {(receiptOrder.totalSen / 100).toFixed(2)}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close receipt preview"
                  onClick={() => setReceiptOrderId(null)}
                  className="w-8 h-8 rounded-lg hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isPdf ? (
                <div className="w-full h-[55vh] rounded-xl overflow-hidden bg-[#F4F4F5] border border-[#E4E4E7]">
                  <iframe
                    src={receiptOrder.paymentProofUrl}
                    title="Customer payment receipt PDF"
                    className="w-full h-full"
                  />
                </div>
              ) : (
                <img
                  src={receiptOrder.paymentProofUrl}
                  alt="Customer payment receipt"
                  className="w-full max-h-[60vh] object-contain rounded-xl bg-[#F4F4F5]"
                />
              )}

              <div className="pt-2 border-t border-[#E4E4E7] space-y-2">
                {!isVerified && partialPaymentEnabled && (
                  <div className="flex items-center justify-between gap-2 bg-sky-50/70 border border-sky-200/80 rounded-xl px-3 py-2">
                    <div className="text-[11.5px] text-sky-900">
                      <span className="font-semibold">Amount received</span>
                      <span className="block text-[10.5px] text-sky-700">
                        Enter deposit amount or leave full total
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[11.5px] font-semibold text-sky-900">{currency}</span>
                      <input
                        type="number"
                        step="0.50"
                        min="0"
                        max={(receiptOrder.totalSen / 100).toFixed(2)}
                        value={receiptAmountStr}
                        onChange={(e) => setReceiptAmountStr(e.target.value)}
                        className="w-24 h-8 px-2 rounded-lg border border-sky-200 bg-white text-[12px] font-bold tabular-nums text-right text-[#18181B] focus:outline-none focus:border-sky-600"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {isVerified ? (
                    <>
                      <div className="flex-1 h-9 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12px] font-semibold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Receipt Verified</span>
                      </div>
                      <button
                        type="button"
                        disabled={isReceiptBusy}
                        onClick={() =>
                          handlePaymentChange(receiptOrder.id, 'pending_verification', 0)
                        }
                        className="h-9 px-3.5 rounded-xl bg-white hover:bg-[#F4F4F5] border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Undo Verify</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isReceiptBusy}
                      onClick={() => {
                        if (partialPaymentEnabled) {
                          const enteredSen = Math.max(
                            0,
                            Math.round((parseFloat(receiptAmountStr) || 0) * 100)
                          );
                          const totalCollected = Math.min(
                            receiptOrder.totalSen,
                            (receiptOrder.paidSen ?? 0) + enteredSen
                          );
                          const nextStatus: PaymentStatus =
                            totalCollected >= receiptOrder.totalSen ? 'paid' : 'partial';
                          handlePaymentChange(receiptOrder.id, nextStatus, totalCollected);
                        } else {
                          handlePaymentChange(receiptOrder.id, 'paid', receiptOrder.totalSen);
                        }
                      }}
                      className="w-full h-9.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {isReceiptBusy
                          ? 'Verifying...'
                          : partialPaymentEnabled &&
                              Math.round((parseFloat(receiptAmountStr) || 0) * 100) +
                                (receiptOrder.paidSen ?? 0) <
                                receiptOrder.totalSen
                            ? 'Verify Deposit (Partial)'
                            : 'Verify Receipt & Mark Paid'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
