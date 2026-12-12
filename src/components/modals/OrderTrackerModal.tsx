import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bike,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  Package,
  QrCode,
  RefreshCw,
  Search,
  Store,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { WhatsAppIcon } from '../icons/WhatsAppIcon';
import {
  fetchOrderStatusApi,
  uploadPaymentProofApi,
  type TrackedOrder,
} from '../../lib/api';
import { buildWhatsAppUrl } from '../../lib/whatsapp';
import type { StoreInfo } from '../../types/menu';

interface OrderTrackerModalProps {
  initialRef?: string | null;
  storeInfo: StoreInfo | null;
  onOrderFound?: (order: TrackedOrder) => void;
  onClose: () => void;
}

const PROGRESS_STEPS: Array<{
  id: 'pending' | 'preparing' | 'ready' | 'completed';
  label: string;
  postageLabel: string;
}> = [
  { id: 'pending', label: 'Placed', postageLabel: 'Placed' },
  { id: 'preparing', label: 'Preparing', postageLabel: 'Packing' },
  { id: 'ready', label: 'Ready', postageLabel: 'Shipped' },
  { id: 'completed', label: 'Completed', postageLabel: 'Delivered' },
];

const STATUS_INDEX: Record<TrackedOrder['status'], number> = {
  pending: 0,
  preparing: 1,
  ready: 2,
  completed: 3,
  cancelled: -1,
};

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  initialRef,
  storeInfo,
  onOrderFound,
  onClose,
}) => {
  const [query, setQuery] = useState(initialRef ?? '');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(Boolean(initialRef));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const activeRefRef = useRef<string | null>(initialRef ?? null);

  const loadOrder = useCallback(
    async (refStr: string, silent = false) => {
      const clean = refStr.trim();
      if (!clean) return;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setError(null);
      }
      try {
        const fetched = await fetchOrderStatusApi(clean);
        setOrder(fetched);
        activeRefRef.current = fetched.queueNumber;
        setLastSyncedAt(new Date());
        setError(null);
        onOrderFound?.(fetched);
      } catch (err) {
        if (!silent) {
          setOrder(null);
          setError(err instanceof Error ? err.message : 'Order not found');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onOrderFound]
  );

  // Load initial order ref when opened
  useEffect(() => {
    if (initialRef) {
      loadOrder(initialRef, false);
    }
  }, [initialRef, loadOrder]);

  // Live poll every 10s while tracker is open and order is active
  useEffect(() => {
    if (!order || order.status === 'completed' || order.status === 'cancelled') return;
    const timer = window.setInterval(() => {
      if (activeRefRef.current) {
        loadOrder(activeRefRef.current, true);
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [order, loadOrder]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    loadOrder(query.trim(), false);
  };

  const handleCopyTracking = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedTracking(true);
      window.setTimeout(() => setCopiedTracking(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !order) return;
    setUploadingProof(true);
    setProofError(null);
    try {
      await uploadPaymentProofApi(order.id, file);
      setOrder((prev) => (prev ? { ...prev, paymentStatus: 'pending_verification' } : prev));
    } catch (err) {
      setProofError(err instanceof Error ? err.message : 'Failed to upload receipt');
    } finally {
      setUploadingProof(false);
      e.target.value = '';
    }
  };

  const isPostage = order?.fulfillmentType === 'postage';
  const isDelivery = order?.fulfillmentType === 'delivery';
  const isPickup = order?.fulfillmentType === 'pickup';
  const currentIdx = order ? STATUS_INDEX[order.status] : -1;

  const pickupMapsUrl =
    storeInfo?.pickupLat && storeInfo?.pickupLng
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${storeInfo.pickupLat},${storeInfo.pickupLng}`
        )}`
      : storeInfo?.pickupAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          storeInfo.pickupAddress
        )}`
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181C19]/35 backdrop-blur-[2px] flex flex-col justify-end md:justify-center md:items-center md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-tracker-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--theme-page)] pb-[env(safe-area-inset-bottom)] flex flex-col shadow-[0_24px_60px_rgba(24,28,25,0.16)] animate-sheet-up rounded-t-2xl md:rounded-2xl overflow-hidden w-full md:max-w-[400px] max-h-[88dvh]"
      >
        {/* Mobile Drag Handle */}
        <div className="pt-2 pb-1 md:hidden shrink-0 bg-[var(--theme-rail)]">
          <div className="w-9 h-1 bg-[#D4D4D8] rounded-full mx-auto" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="px-4 h-11 flex items-center justify-between gap-2 border-b border-[var(--theme-border)] bg-[var(--theme-rail)] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2
              id="order-tracker-title"
              className="font-display text-[13.5px] font-bold text-[var(--theme-ink)] tracking-[-0.01em] truncate"
            >
              Track Order
            </h2>
            {order && order.status !== 'completed' && order.status !== 'cancelled' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                Live
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {order && (
              <button
                type="button"
                aria-label="Refresh order status"
                title="Refresh status"
                onClick={() => loadOrder(order.queueNumber, true)}
                className="w-7 h-7 rounded-lg hover:bg-black/5 flex items-center justify-center text-[var(--theme-muted)] hover:text-[var(--theme-ink)] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              aria-label="Close order tracker"
              onClick={onClose}
              className="w-7 h-7 -mr-1 rounded-lg hover:bg-black/5 flex items-center justify-center text-[var(--theme-subtle)] hover:text-[var(--theme-ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lookup Bar */}
        <form
          onSubmit={handleLookup}
          className="px-4 py-2.5 border-b border-[var(--theme-border)] bg-[var(--theme-page)] flex items-center gap-1.5 shrink-0"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[var(--theme-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter order ref (e.g. A001)"
              className="w-full h-8.5 pl-8 pr-2.5 rounded-lg border border-[var(--theme-border-strong)] bg-white text-[12px] font-medium text-[var(--theme-ink)] placeholder:font-normal placeholder:text-[var(--theme-subtle)] focus:outline-none focus:border-[var(--theme-primary)] uppercase"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="h-8.5 px-3 rounded-lg bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-45 shrink-0"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Track'}
          </button>
        </form>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3.5 space-y-3.5 no-scrollbar">
          {loading ? (
            <div className="py-12 text-center text-[12px] text-[var(--theme-subtle)]">
              Checking live order status...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-dashed border-[var(--theme-border-strong)] bg-[var(--theme-rail)]/40 py-8 px-4 text-center space-y-1">
              <p className="text-[12.5px] font-semibold text-[var(--theme-ink)]">{error}</p>
              <p className="text-[11.5px] text-[var(--theme-subtle)]">
                Check the order reference from your confirmation receipt and try again.
              </p>
            </div>
          ) : !order ? (
            <div className="rounded-xl border border-dashed border-[var(--theme-border-strong)] bg-[var(--theme-rail)]/40 py-10 px-4 text-center space-y-1.5">
              <Clock className="w-6 h-6 text-[var(--theme-subtle)] mx-auto" />
              <p className="font-display text-[14px] font-bold text-[var(--theme-ink)]">
                Check your live order status
              </p>
              <p className="text-[11.5px] text-[var(--theme-subtle)] max-w-[260px] mx-auto">
                Enter your order reference above to view live preparation updates, payment verification, and tracking number.
              </p>
            </div>
          ) : (
            <>
              {/* Order Header Summary */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-medium text-[var(--theme-subtle)]">
                    Order Reference
                  </span>
                  <h3 className="font-display text-[22px] font-extrabold text-[var(--theme-ink)] leading-tight tabular-nums">
                    #{order.queueNumber}
                  </h3>
                  <p className="text-[11px] text-[var(--theme-subtle)] tabular-nums mt-0.5">
                    {new Date(order.createdAt).toLocaleString([], {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {lastSyncedAt && (
                      <>
                        {' · '}Updated{' '}
                        {lastSyncedAt.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </>
                    )}
                  </p>
                </div>

                <div className="text-right">
                  <span className="block font-display text-[15px] font-bold text-[var(--theme-ink)] tabular-nums">
                    {order.currency} {(order.totalSen / 100).toFixed(2)}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      order.paymentStatus === 'paid'
                        ? 'text-emerald-700'
                        : order.paymentStatus === 'pending_verification'
                        ? 'text-amber-700'
                        : 'text-rose-600'
                    }`}
                  >
                    {order.paymentStatus === 'paid'
                      ? 'Payment verified'
                      : order.paymentStatus === 'pending_verification'
                      ? 'Verifying receipt'
                      : order.paymentMethod === 'counter'
                      ? 'Pay on pickup'
                      : 'Awaiting payment'}
                  </span>
                </div>
              </div>

              {/* 4-Step Live Status Timeline */}
              {order.status === 'cancelled' ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 flex items-center gap-2 text-rose-700 text-[12px] font-semibold">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>This order was cancelled.</span>
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-rail)]/55 p-3">
                  <div className="grid grid-cols-4 gap-1">
                    {PROGRESS_STEPS.map((st, idx) => {
                      const done = idx <= currentIdx;
                      const active = idx === currentIdx;
                      return (
                        <div key={st.id} className="flex flex-col items-center text-center">
                          <div className="w-full flex items-center justify-center relative mb-1.5">
                            {idx > 0 && (
                              <span
                                aria-hidden="true"
                                className={`absolute right-1/2 left-0 top-1/2 -translate-y-1/2 h-[2px] ${
                                  idx <= currentIdx ? 'bg-emerald-600' : 'bg-[var(--theme-border-strong)]'
                                }`}
                              />
                            )}
                            {idx < PROGRESS_STEPS.length - 1 && (
                              <span
                                aria-hidden="true"
                                className={`absolute left-1/2 right-0 top-1/2 -translate-y-1/2 h-[2px] ${
                                  idx < currentIdx ? 'bg-emerald-600' : 'bg-[var(--theme-border-strong)]'
                                }`}
                              />
                            )}
                            <span
                              className={`relative z-10 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                                active
                                  ? 'bg-emerald-600 text-white ring-4 ring-emerald-500/20'
                                  : done
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white border border-[var(--theme-border-strong)] text-[var(--theme-subtle)]'
                              }`}
                            >
                              {done ? <Check className="w-3 h-3 stroke-[2.8]" /> : idx + 1}
                            </span>
                          </div>
                          <span
                            className={`text-[10.5px] leading-tight ${
                              active
                                ? 'font-bold text-[var(--theme-ink)]'
                                : done
                                ? 'font-medium text-[var(--theme-muted)]'
                                : 'text-[var(--theme-subtle)]'
                            }`}
                          >
                            {isPostage ? st.postageLabel : st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Payment Upload Prompt if Unpaid DuitNow */}
              {order.paymentMethod === 'duitnow_qr' &&
                order.paymentStatus === 'unpaid' &&
                order.status !== 'cancelled' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/75 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="font-semibold text-amber-900 flex items-center gap-1.5">
                        <QrCode className="w-3.5 h-3.5 text-amber-700" />
                        DuitNow receipt not uploaded yet
                      </span>
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadProof}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingProof}
                      onClick={() => fileRef.current?.click()}
                      className="w-full h-8.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-amber-900 text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {uploadingProof ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{uploadingProof ? 'Uploading...' : 'Upload Payment Receipt'}</span>
                    </button>
                    {proofError && <p className="text-[11px] text-rose-600">{proofError}</p>}
                  </div>
                )}

              {/* Fulfillment & Tracking Card */}
              <div className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-rail)]/55 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="font-semibold text-[var(--theme-ink)] flex items-center gap-1.5">
                    {isPostage ? (
                      <>
                        <Package className="w-3.5 h-3.5 text-[var(--theme-muted)]" />
                        Postage ({order.postageZone === 'east' ? 'East MY' : 'West MY'})
                      </>
                    ) : isDelivery ? (
                      <>
                        <Bike className="w-3.5 h-3.5 text-[var(--theme-muted)]" />
                        Local Delivery
                      </>
                    ) : (
                      <>
                        <Store className="w-3.5 h-3.5 text-[var(--theme-muted)]" />
                        Self-Pickup
                      </>
                    )}
                  </span>
                </div>

                {isPostage && order.trackingNumber ? (
                  <div className="rounded-lg bg-white border border-[var(--theme-border)] px-2.5 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[10.5px] text-[var(--theme-subtle)]">
                        {order.courierName || 'Courier'} Tracking
                      </span>
                      <span className="block font-mono text-[12.5px] font-bold text-[var(--theme-ink)] truncate">
                        {order.trackingNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyTracking(order.trackingNumber!)}
                      className="h-7.5 px-2.5 rounded-md border border-[var(--theme-border-strong)] bg-[var(--theme-page)] hover:bg-[var(--theme-rail)] text-[11px] font-semibold text-[var(--theme-ink)] inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedTracking ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedTracking ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                ) : isPostage ? (
                  <p className="text-[11.5px] text-[var(--theme-subtle)]">
                    Tracking number will appear here once the seller ships your parcel.
                  </p>
                ) : null}

                {isDelivery && order.lalamoveShareLink && (
                  <a
                    href={order.lalamoveShareLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--theme-primary)] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Live Rider Map</span>
                  </a>
                )}

                {isPickup && storeInfo?.pickupAddress && (
                  <div className="flex items-start justify-between gap-2 pt-0.5">
                    <p className="text-[11.5px] text-[var(--theme-muted)] leading-snug">
                      {storeInfo.pickupAddress}
                    </p>
                    {pickupMapsUrl && (
                      <a
                        href={pickupMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 h-7 px-2 rounded-md bg-white border border-[var(--theme-border-strong)] text-[11px] font-semibold text-[var(--theme-primary)] inline-flex items-center gap-1"
                      >
                        <MapPin className="w-3 h-3" />
                        Maps
                      </a>
                    )}
                  </div>
                )}

                {!isPickup && order.deliveryAddress && (
                  <p className="text-[11.5px] text-[var(--theme-muted)] leading-snug">
                    {order.deliveryAddress}
                  </p>
                )}
              </div>

              {/* Order Items Breakdown */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[var(--theme-muted)]">
                  Items ({order.items.reduce((s, i) => s + i.qty, 0)})
                </span>
                <div className="divide-y divide-[var(--theme-border)] border-t border-[var(--theme-border)]">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="py-2 flex items-start justify-between gap-2 text-[12px]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[var(--theme-ink)] truncate">
                          <span className="tabular-nums font-semibold">{item.qty}×</span>{' '}
                          {item.titleSnapshot}
                        </p>
                        {item.optionSummary && (
                          <p className="text-[10.5px] text-[var(--theme-subtle)] truncate">
                            {item.optionSummary}
                          </p>
                        )}
                      </div>
                      <span className="font-semibold text-[var(--theme-ink)] tabular-nums shrink-0">
                        {order.currency} {(item.lineTotalSen / 100).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* WhatsApp Seller Helper */}
              {storeInfo?.pickupPhone?.trim() && (
                <a
                  href={buildWhatsAppUrl(
                    `Hi ${storeInfo.name}, checking on my order #${order.queueNumber}.`,
                    storeInfo.pickupPhone
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-9.5 rounded-xl bg-white hover:bg-[var(--theme-rail)] border border-[var(--theme-border-strong)] text-[var(--theme-ink)] text-[12px] font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0" />
                  <span>Message Seller about #{order.queueNumber}</span>
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
