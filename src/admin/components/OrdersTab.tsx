import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  MessageCircle,
  Navigation,
  Package,
  Phone,
  QrCode,
  RefreshCw,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import {
  adminApi,
  type AdminOrder,
  type OrderStatus,
  type PaymentStatus,
} from '../adminApi';
import { formatWeight } from '../../lib/shipping';
import { buildWhatsAppUrl } from '../../lib/whatsapp';

const ORDERS_PER_PAGE = 10;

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

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  preparing: 'bg-blue-50 text-blue-700 border-blue-200',
  ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-stone-100 text-stone-600 border-stone-200',
  cancelled: 'bg-rose-50 text-rose-600 border-rose-200',
};

const PAYMENT_BADGE: Record<PaymentStatus, { label: string; cls: string }> = {
  unpaid: { label: 'Unpaid', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  pending_verification: {
    label: 'Verify Receipt',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  paid: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export const OrdersTab: React.FC<{ currency: string; lalamoveEnabled?: boolean }> = ({
  currency,
  lalamoveEnabled = false,
}) => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState('active');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [lalaError, setLalaError] = useState<string | null>(null);
  const [shippingDrafts, setShippingDrafts] = useState<
    Record<string, { courier: string; tracking: string }>
  >({});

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

  const loadOrders = useCallback(async () => {
    try {
      const data = await adminApi.getOrders();
      setOrders(data);
    } finally {
      setLoading(false);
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

  const handlePaymentChange = async (orderId: string, paymentStatus: PaymentStatus) => {
    setBusyId(orderId);
    try {
      await adminApi.updateOrderPayment(orderId, paymentStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, paymentStatus } : o))
      );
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

  const filteredOrders = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'active') {
      return o.status === 'pending' || o.status === 'preparing' || o.status === 'ready';
    }
    return o.status === filter;
  });

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * ORDERS_PER_PAGE;
  const paginatedOrders = filteredOrders.slice(startIdx, startIdx + ORDERS_PER_PAGE);

  const activeCount = orders.filter(
    (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready'
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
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
                className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#18181B] text-white'
                    : 'bg-white border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                {tab.label}
                {tab.id === 'active' && activeCount > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-white/20 text-[10.5px] tabular-nums">
                    {activeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="h-9 px-3 rounded-xl bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[12px] font-medium text-[#18181B] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {lalaError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-[12px] px-4 py-2.5 rounded-xl flex items-center justify-between">
          <span>Lalamove: {lalaError}</span>
          <button
            type="button"
            onClick={() => setLalaError(null)}
            className="text-rose-500 hover:text-rose-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-[13px] text-[#71717A]">Loading orders...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E4E4E7] py-16 text-center">
          <Clock className="w-7 h-7 text-[#9CA39E] mx-auto mb-2" />
          <p className="font-display text-[15px] font-semibold text-[#18181B]">
            No orders in this view
          </p>
          <p className="text-[12px] text-[#71717A] mt-1">
            New customer orders auto-refresh every 15 seconds while this tab is open.
          </p>
        </div>
      ) : (
        <>
          {(() => {
            const renderOrderCard = (order: AdminOrder) => {
              const payBadge = PAYMENT_BADGE[order.paymentStatus];
              const timeStr = new Date(order.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-[#E4E4E7] p-4 flex flex-col gap-3"
                >
                <div>
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#F4F4F5]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-[20px] font-extrabold text-[#18181B] tabular-nums">
                          {order.queueNumber}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border capitalize ${STATUS_BADGE[order.status]}`}
                        >
                          {order.status}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${payBadge.cls}`}
                        >
                          {payBadge.label}
                        </span>
                        <span className="text-[11px] font-medium text-[#71717A]">
                          {order.channel === 'pos' ? 'Walk-in' : 'Online'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#71717A] mt-1">
                        <span>{timeStr}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#52525B]">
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
                        {order.customerName && (
                          <>
                            <span>·</span>
                            <span className="text-[#18181B] font-medium">
                              {order.customerName}
                            </span>
                          </>
                        )}
                        {order.tableOrPickup && (
                          <>
                            <span>·</span>
                            <span>{order.tableOrPickup}</span>
                          </>
                        )}
                        {(() => {
                          const phoneDigits = order.customerPhone
                            ? order.customerPhone.replace(/\D/g, '').slice(0, 12)
                            : '';
                          return (
                            <>
                              <span>·</span>
                              <a
                                href={buildOrderNotifyWhatsApp(order)}
                                target="_blank"
                                rel="noreferrer"
                                title={
                                  phoneDigits
                                    ? `WhatsApp ${phoneDigits}`
                                    : 'Notify customer via WhatsApp'
                                }
                                className="inline-flex items-center gap-1 text-[#52525B] hover:text-[#18181B] hover:underline font-medium tabular-nums transition-colors"
                              >
                                <MessageCircle className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span>{phoneDigits || 'WhatsApp'}</span>
                              </a>
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-display text-[15px] font-bold text-[#18181B] tabular-nums">
                        {currency} {(order.totalSen / 100).toFixed(2)}
                      </span>
                      {order.voucherCode && (
                        <div className="text-[10.5px] text-[#18181B] font-medium">
                          {order.voucherCode}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Postage Shipping & Tracking Strip */}
                  {order.fulfillmentType === 'postage' && (() => {
                    const draft = shippingDrafts[order.id] ?? {
                      courier: order.courierName ?? '',
                      tracking: order.trackingNumber ?? '',
                    };
                    return (
                      <div className="mt-2.5 p-2.5 rounded-xl bg-sky-50/75 border border-sky-200/80 space-y-2">
                        <div className="flex items-start justify-between gap-2 text-[11.5px]">
                          <div className="flex items-start gap-1.5 min-w-0 text-sky-950">
                            <Package className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="font-semibold leading-snug break-words">
                                Postage ({order.postageZone === 'east' ? 'East MY' : 'West MY'}) ·{' '}
                                {order.deliveryFeeSen > 0
                                  ? `${currency} ${(order.deliveryFeeSen / 100).toFixed(2)}`
                                  : 'Free'}
                                {order.totalWeightGrams && order.totalWeightGrams > 0
                                  ? ` · ${formatWeight(order.totalWeightGrams)}`
                                  : ''}
                              </p>
                              <p className="text-[11px] text-sky-900 mt-0.5 break-words">
                                {order.deliveryAddress || 'No shipping address provided'}
                              </p>
                              {order.customerPhone && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-800 mt-0.5">
                                  <Phone className="w-3 h-3" />
                                  {order.customerPhone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-sky-200/60">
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
                            placeholder="Courier (J&T, PosLaju...)"
                            className="w-[125px] h-7 px-2 rounded-lg border border-sky-200 bg-white text-[11px] text-[#18181B] focus:outline-none focus:border-sky-500"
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
                            className="flex-1 min-w-[110px] h-7 px-2 rounded-lg border border-sky-200 bg-white text-[11px] font-mono text-[#18181B] focus:outline-none focus:border-sky-500"
                          />
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleSaveShipping(order)}
                            className="h-7 px-2.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Delivery Address & Self-Delivery / Lalamove Rider Strip */}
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
                      <div className="mt-2.5 p-2.5 rounded-xl bg-orange-50/70 border border-orange-200/80 space-y-2">
                        <div className="flex items-start justify-between gap-2 text-[11.5px]">
                          <div className="flex items-start gap-1.5 min-w-0 text-orange-950">
                            <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="font-semibold leading-snug break-words">
                                {order.deliveryAddress || 'No address provided'}
                              </p>
                              {order.deliveryNotes && (
                                <p className="text-[11px] text-orange-900 mt-0.5">
                                  Note: {order.deliveryNotes}
                                </p>
                              )}
                              {order.customerPhone && (
                                <a
                                  href={`tel:${order.customerPhone}`}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-800 hover:underline mt-0.5"
                                >
                                  <Phone className="w-3 h-3" />
                                  {order.customerPhone}
                                </a>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            title="Copy address & phone"
                            onClick={() =>
                              navigator.clipboard?.writeText(
                                [
                                  `${order.customerName || ''} ${order.customerPhone || ''}`.trim(),
                                  order.deliveryAddress || '',
                                  order.deliveryNotes ? `Note: ${order.deliveryNotes}` : '',
                                ]
                                  .filter(Boolean)
                                  .join('\n')
                              )
                            }
                            className="h-7 px-2 rounded-lg bg-white border border-orange-200 text-orange-800 text-[10.5px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer hover:bg-orange-50"
                          >
                            <Copy className="w-3 h-3" />
                            Copy
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-orange-200/60">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {mapsUrl && (
                              <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="h-7 px-2 rounded-lg bg-white border border-orange-200 hover:bg-orange-50 text-orange-900 text-[11px] font-semibold flex items-center gap-1"
                              >
                                <Navigation className="w-3 h-3 text-orange-600" />
                                Maps
                              </a>
                            )}
                            {wazeUrl && (
                              <a
                                href={wazeUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="h-7 px-2 rounded-lg bg-white border border-orange-200 hover:bg-orange-50 text-orange-900 text-[11px] font-semibold flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3 text-orange-600" />
                                Waze
                              </a>
                            )}
                          </div>

                          {order.lalamoveOrderId ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-bold text-orange-900 flex items-center gap-1">
                                <Bike className="w-3.5 h-3.5 text-orange-600" />
                                {order.lalamoveStatus || 'BOOKED'}
                              </span>
                              {order.lalamoveShareLink && (
                                <a
                                  href={order.lalamoveShareLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="h-7 px-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-semibold flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Track
                                </a>
                              )}
                              <button
                                type="button"
                                disabled={busyId === order.id}
                                onClick={() => handleSyncLalamove(order.id)}
                                className="h-7 px-2 rounded-lg bg-white border border-orange-200 text-orange-900 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                Sync
                              </button>
                            </div>
                          ) : lalamoveEnabled ? (
                            <button
                              type="button"
                              disabled={busyId === order.id || order.status === 'cancelled'}
                              onClick={() => handleBookLalamove(order.id)}
                              className="h-7 px-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Bike className="w-3.5 h-3.5" />
                              Book Lalamove
                            </button>
                          ) : (
                            <span className="text-[11px] font-semibold text-orange-800">
                              Self Delivery
                              {order.deliveryFeeSen > 0
                                ? ` · ${currency} ${(order.deliveryFeeSen / 100).toFixed(2)}`
                                : ' · Free'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Items */}
                  <div className="py-2.5 space-y-2">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-2 text-[12.5px]">
                        <div className="min-w-0">
                          <span className="font-bold text-[#18181B] mr-1.5 tabular-nums">
                            {item.qty}×
                          </span>
                          <span className="font-semibold text-[#18181B]">
                            {item.titleSnapshot}
                          </span>
                          {item.optionSummary && (
                            <p className="text-[11px] text-[#71717A] ml-5">
                              {item.optionSummary}
                            </p>
                          )}
                          {item.notes && (
                            <p className="text-[11px] text-amber-700 italic ml-5">
                              “{item.notes}”
                            </p>
                          )}
                        </div>
                        <span className="text-[12px] text-[#52525B] tabular-nums shrink-0">
                          {currency} {((item.unitPriceSen * item.qty) / 100).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="pt-3 border-t border-[#F4F4F5] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {order.paymentProofUrl && (
                      <button
                        type="button"
                        onClick={() => setReceiptUrl(order.paymentProofUrl)}
                        className="h-8 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Receipt
                      </button>
                    )}

                    {order.paymentStatus !== 'paid' && order.status !== 'cancelled' && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handlePaymentChange(order.id, 'paid')}
                        className="h-8 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Paid
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {PREV_STATUS_MAP[order.status] && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        title={PREV_STATUS_MAP[order.status]!.label}
                        aria-label={PREV_STATUS_MAP[order.status]!.label}
                        onClick={() =>
                          handleStatusChange(order.id, PREV_STATUS_MAP[order.status]!.status)
                        }
                        className="h-8 px-2 rounded-lg border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[#52525B] hover:text-[#18181B] text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {(order.status === 'completed' || order.status === 'cancelled') && (
                          <span>{order.status === 'cancelled' ? 'Reopen' : 'Undo'}</span>
                        )}
                      </button>
                    )}
                    {order.status === 'pending' && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleStatusChange(order.id, 'preparing')}
                        className="h-8 px-3 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[11.5px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Start Preparing
                      </button>
                    )}
                    {order.status === 'preparing' && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleStatusChange(order.id, 'ready')}
                        className="h-8 px-3 rounded-lg bg-[#18181B] hover:bg-[#09090B] text-white text-[11.5px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Mark Ready
                      </button>
                    )}
                    {order.status === 'ready' && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleStatusChange(order.id, 'completed')}
                        className="h-8 px-3 rounded-lg bg-[#18181B] hover:bg-black text-white text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Complete
                      </button>
                    )}
                    {(order.status === 'pending' || order.status === 'preparing') && (
                      <button
                        type="button"
                        aria-label={
                          confirmCancelId === order.id
                            ? 'Confirm cancel order'
                            : 'Cancel order'
                        }
                        title={
                          confirmCancelId === order.id
                            ? 'Click again to cancel order'
                            : 'Cancel order'
                        }
                        disabled={busyId === order.id}
                        onClick={() => handleRequestCancel(order.id)}
                        className={`h-8 rounded-lg border flex items-center justify-center gap-1 cursor-pointer transition-all disabled:opacity-50 ${
                          confirmCancelId === order.id
                            ? 'px-2.5 bg-rose-600 hover:bg-rose-700 border-rose-600 text-white text-[11px] font-semibold'
                            : 'w-8 border-[#E4E4E7] hover:bg-rose-50 hover:text-rose-600 text-[#71717A]'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                        {confirmCancelId === order.id && <span>Cancel?</span>}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              );
            };

            return (
              <>
                <div className="flex flex-col gap-3.5 lg:hidden">
                  {paginatedOrders.map(renderOrderCard)}
                </div>
                <div className="hidden lg:grid lg:grid-cols-2 gap-3.5 items-start">
                  <div className="flex flex-col gap-3.5">
                    {paginatedOrders.filter((_, idx) => idx % 2 === 0).map(renderOrderCard)}
                  </div>
                  <div className="flex flex-col gap-3.5">
                    {paginatedOrders.filter((_, idx) => idx % 2 === 1).map(renderOrderCard)}
                  </div>
                </div>
              </>
            );
          })()}

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[12px] text-[#71717A] tabular-nums">
                Showing {startIdx + 1}–{Math.min(startIdx + ORDERS_PER_PAGE, filteredOrders.length)}{' '}
                of {filteredOrders.length} orders
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-2.5 rounded-lg bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[12px] font-semibold text-[#18181B] flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <span className="px-2.5 text-[12px] font-semibold text-[#52525B] tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 px-2.5 rounded-lg bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[12px] font-semibold text-[#18181B] flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Floating Undo Toast after status change */}
      {undoToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-[#18181B] text-white text-[12.5px] font-medium pl-4 pr-2 py-2 rounded-full shadow-xl flex items-center gap-3 max-w-[92vw]"
        >
          <span className="truncate">
            Order <strong>#{undoToast.queueNumber}</strong> → {STATUS_LABEL[undoToast.toStatus]}
          </span>
          <button
            type="button"
            onClick={handleUndoStatus}
            className="h-7 px-3 rounded-full bg-white/15 hover:bg-white/25 text-emerald-300 text-[12px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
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
      {receiptUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setReceiptUrl(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-[440px] w-full p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E4E4E7]">
              <h3 className="font-display text-[15px] font-bold text-[#18181B]">
                DuitNow Payment Receipt
              </h3>
              <button
                type="button"
                onClick={() => setReceiptUrl(null)}
                className="w-8 h-8 rounded-full hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={receiptUrl}
              alt="Customer payment receipt"
              className="w-full max-h-[70vh] object-contain rounded-xl bg-[#F4F4F5]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
