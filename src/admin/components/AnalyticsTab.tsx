import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  BarChart3,
  Bike,
  Coins,
  Package,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Store,
  TrendingUp,
} from 'lucide-react';
import { adminApi, type AnalyticsRange, type AnalyticsResponse } from '../adminApi';

const RANGES: Array<{ id: AnalyticsRange; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'all', label: 'All Time' },
];

type ProductView = 'units' | 'revenue' | 'profit' | 'watchlist';

function formatMoney(sen: number, currency: string): string {
  const sign = sen < 0 ? '-' : '';
  return `${sign}${currency} ${(Math.abs(sen) / 100).toFixed(2)}`;
}

export const AnalyticsTab: React.FC<{ currency: string }> = ({ currency }) => {
  const [range, setRange] = useState<AnalyticsRange>('7d');
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [productView, setProductView] = useState<ProductView>('units');

  const loadAnalytics = useCallback(async (r: AnalyticsRange) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await adminApi.getAnalytics(r);
      setData(res);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(range);
  }, [range, loadAnalytics]);

  const watchlistProducts = useMemo(() => {
    if (!data) return [];
    const lowMargin = data.byProduct
      .filter((p) => p.hasCost && p.marginPct !== null && p.marginPct < 25)
      .sort((a, b) => (a.marginPct ?? 0) - (b.marginPct ?? 0));
    const missingCost = data.byProduct
      .filter((p) => !p.hasCost)
      .sort((a, b) => b.revenueSen - a.revenueSen);
    return [...lowMargin, ...missingCost];
  }, [data]);

  const rankedProducts = useMemo(() => {
    if (!data) return [];
    if (productView === 'profit') {
      return data.byProduct
        .filter((p) => p.hasCost && p.profitSen !== null)
        .sort((a, b) => (b.profitSen ?? 0) - (a.profitSen ?? 0));
    }
    const list = [...data.byProduct];
    if (productView === 'revenue') {
      list.sort((a, b) => b.revenueSen - a.revenueSen || b.unitsSold - a.unitsSold);
    } else {
      list.sort((a, b) => b.unitsSold - a.unitsSold || b.revenueSen - a.revenueSen);
    }
    return list;
  }, [data, productView]);

  const maxMetric = useMemo(() => {
    if (rankedProducts.length === 0) return 1;
    if (productView === 'profit') {
      return Math.max(1, ...rankedProducts.map((p) => Math.abs(p.profitSen ?? 0)));
    }
    return Math.max(
      1,
      ...rankedProducts.map((p) => (productView === 'revenue' ? p.revenueSen : p.unitsSold))
    );
  }, [rankedProducts, productView]);

  return (
    <div className="space-y-5">
      {/* Range Selector Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`h-9 px-3.5 rounded-xl text-[12px] font-semibold transition-colors cursor-pointer ${
                range === r.id
                  ? 'bg-[#18181B] text-white'
                  : 'bg-white border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => loadAnalytics(range)}
          className="h-9 px-3 rounded-xl bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[12px] font-medium text-[#18181B] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading && !data ? (
        <div className="py-16 text-center text-[13px] text-[#71717A]">Loading sales statistics...</div>
      ) : !data ? (
        <div className="py-16 text-center space-y-2.5">
          <p className="text-[13px] text-rose-600 font-medium">
            {loadError || 'Unable to load sales statistics.'}
          </p>
          <button
            type="button"
            onClick={() => loadAnalytics(range)}
            className="h-9 px-4 rounded-xl bg-[#18181B] text-white text-[12px] font-semibold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4">
              <div className="flex items-center justify-between text-[#71717A] text-[11.5px] font-medium">
                <span>Total Sales</span>
                <TrendingUp className="w-4 h-4 text-[#18181B]" />
              </div>
              <p className="font-display text-[22px] font-extrabold text-[#18181B] mt-1.5 tabular-nums">
                {formatMoney(data.summary.totalRevenueSen, currency)}
              </p>
              <p className="text-[11px] text-[#71717A] mt-1 tabular-nums">
                Paid: {formatMoney(data.summary.paidRevenueSen, currency)}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4">
              <div className="flex items-center justify-between text-[#71717A] text-[11.5px] font-medium">
                <span>Est. Net Profit</span>
                <Coins className="w-4 h-4 text-[#18181B]" />
              </div>
              {data.summary.estimatedProfitSen !== null ? (
                <>
                  <div className="flex items-baseline gap-2 mt-1.5">
                    <p
                      className={`font-display text-[22px] font-extrabold tabular-nums ${
                        data.summary.estimatedProfitSen < 0 ? 'text-rose-600' : 'text-[#059669]'
                      }`}
                    >
                      {formatMoney(data.summary.estimatedProfitSen, currency)}
                    </p>
                    {data.summary.profitMarginPct !== null && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums ${
                          data.summary.profitMarginPct < 25
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-[#ECFDF5] text-[#047857]'
                        }`}
                      >
                        {data.summary.profitMarginPct}%
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#71717A] mt-1 tabular-nums">
                    COGS {formatMoney(data.summary.totalCostSen, currency)} ·{' '}
                    {data.summary.costCoveragePct}% tracked
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display text-[18px] font-bold text-[#A1A1AA] mt-2">
                    Not set yet
                  </p>
                  <p className="text-[11px] text-[#71717A] mt-1">
                    Add Unit Cost in Products
                  </p>
                </>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4">
              <div className="flex items-center justify-between text-[#71717A] text-[11.5px] font-medium">
                <span>Orders &amp; Units</span>
                <ShoppingBag className="w-4 h-4 text-[#18181B]" />
              </div>
              <p className="font-display text-[22px] font-extrabold text-[#18181B] mt-1.5 tabular-nums">
                {data.summary.totalOrders}{' '}
                <span className="text-[13px] font-semibold text-[#71717A]">
                  ({data.summary.totalUnitsSold} units)
                </span>
              </p>
              <p className="text-[11px] text-[#71717A] mt-1 tabular-nums">
                Avg {formatMoney(data.summary.avgOrderValueSen, currency)}
                {data.summary.cancelledOrders > 0 && ` · ${data.summary.cancelledOrders} cancelled`}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4">
              <div className="flex items-center justify-between text-[#71717A] text-[11.5px] font-medium">
                <span>Payment &amp; Channel</span>
                <BarChart3 className="w-4 h-4 text-[#18181B]" />
              </div>
              <div className="mt-2 space-y-1 text-[12px] tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[#52525B]">
                    <QrCode className="w-3.5 h-3.5" /> DuitNow
                  </span>
                  <span className="font-semibold text-[#18181B]">
                    {data.summary.paymentBreakdown.duitnow_qr.orders} (
                    {formatMoney(data.summary.paymentBreakdown.duitnow_qr.revenueSen, currency)})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[#52525B]">
                    <Banknote className="w-3.5 h-3.5" /> Cash / Pickup
                  </span>
                  <span className="font-semibold text-[#18181B]">
                    {data.summary.paymentBreakdown.counter.orders} (
                    {formatMoney(data.summary.paymentBreakdown.counter.revenueSen, currency)})
                  </span>
                </div>
                {data.summary.channelBreakdown && (
                  <div className="pt-1.5 mt-1.5 border-t border-[#F4F4F5] flex items-center justify-between text-[11px]">
                    <span className="text-sky-700 font-semibold">
                      Online: {data.summary.channelBreakdown.online.orders}
                    </span>
                    <span className="text-violet-700 font-semibold">
                      POS: {data.summary.channelBreakdown.pos.orders}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Daily Trend (shown when multiple days exist) */}
          {data.byDay.length > 1 && (
            <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5">
              <h2 className="font-display text-[15px] font-bold text-[#18181B] mb-3">
                Daily Sales Breakdown
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                {data.byDay.slice(-14).map((day) => (
                  <div
                    key={day.date}
                    className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-2.5 text-center"
                  >
                    <p className="text-[11px] font-mono text-[#71717A]">{day.date.slice(5)}</p>
                    <p className="text-[13px] font-bold text-[#18181B] mt-1 tabular-nums">
                      {formatMoney(day.revenueSen, currency)}
                    </p>
                    <p className="text-[10.5px] text-[#52525B] tabular-nums">
                      {day.units} units · {day.orders} ord
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Unified Sales & Profitability Section with Switcher */}
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#F4F4F5]">
              <div>
                <h2 className="font-display text-[16px] font-bold text-[#18181B]">
                  Product Sales &amp; Profitability
                </h2>
                <p className="text-[11.5px] text-[#71717A] mt-0.5">
                  {productView === 'units' && 'Ranked by units sold across orders'}
                  {productView === 'revenue' && 'Ranked by gross product revenue'}
                  {productView === 'profit' && 'Ranked by net profit after product cost'}
                  {productView === 'watchlist' && 'Low-margin items (< 25%) and products missing unit cost'}
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F5]">
                {(
                  [
                    { id: 'units', label: 'Units' },
                    { id: 'revenue', label: 'Revenue' },
                    { id: 'profit', label: 'Profit' },
                    { id: 'watchlist', label: 'Watchlist' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setProductView(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11.5px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                      productView === tab.id
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.id === 'watchlist' && watchlistProducts.length > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold tabular-nums">
                        {watchlistProducts.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Profit vs Cost vs Discounts Bar (shown in Profit mode when cost data exists) */}
            {productView === 'profit' &&
              data.summary.estimatedProfitSen !== null &&
              data.summary.totalProductRevenueSen > 0 && (
                <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
                  {(() => {
                    const total = Math.max(1, data.summary.totalProductRevenueSen);
                    const costPct = Math.min(100, Math.round((data.summary.totalCostSen / total) * 100));
                    const discPct = Math.min(
                      100 - costPct,
                      Math.round((data.summary.totalDiscountSen / total) * 100)
                    );
                    const profitPct = Math.max(0, 100 - costPct - discPct);
                    return (
                      <>
                        <div className="h-2.5 w-full rounded-full bg-[#E4E4E7] overflow-hidden flex">
                          <div
                            className="h-full bg-[#18181B]"
                            style={{ width: `${profitPct}%` }}
                            title={`Net Profit: ${formatMoney(data.summary.estimatedProfitSen, currency)}`}
                          />
                          <div
                            className="h-full bg-stone-400"
                            style={{ width: `${costPct}%` }}
                            title={`Product Cost: ${formatMoney(data.summary.totalCostSen, currency)}`}
                          />
                          {discPct > 0 && (
                            <div
                              className="h-full bg-amber-400"
                              style={{ width: `${discPct}%` }}
                              title={`Discounts: ${formatMoney(data.summary.totalDiscountSen, currency)}`}
                            />
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] tabular-nums">
                          <span className="flex items-center gap-1.5 text-[#18181B] font-semibold">
                            <span className="w-2 h-2 rounded-full bg-[#18181B]" />
                            Net Profit {formatMoney(data.summary.estimatedProfitSen, currency)}
                          </span>
                          <span className="flex items-center gap-1.5 text-[#52525B]">
                            <span className="w-2 h-2 rounded-full bg-stone-400" />
                            Cost (COGS) {formatMoney(data.summary.totalCostSen, currency)}
                          </span>
                          {data.summary.totalDiscountSen > 0 && (
                            <span className="flex items-center gap-1.5 text-amber-800">
                              <span className="w-2 h-2 rounded-full bg-amber-400" />
                              Discounts {formatMoney(data.summary.totalDiscountSen, currency)}
                            </span>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

            {/* List Body */}
            {productView === 'watchlist' ? (
              watchlistProducts.length === 0 ? (
                <div className="py-10 text-center text-[12.5px] text-emerald-700 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  All sold products have costs recorded with healthy margins (≥ 25%).
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {watchlistProducts.map((prod) => (
                    <div
                      key={prod.menuItemId}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] text-[12px]"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#18181B] truncate">{prod.title}</p>
                        <p className="text-[11px] text-[#71717A] tabular-nums">
                          {prod.unitsSold} sold · {formatMoney(prod.revenueSen, currency)} sales
                        </p>
                      </div>
                      {!prod.hasCost ? (
                        <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-stone-200 text-stone-700 text-[10.5px] font-semibold">
                          Missing cost
                        </span>
                      ) : (
                        <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10.5px] font-bold flex items-center gap-1 tabular-nums">
                          <AlertTriangle className="w-3 h-3" />
                          {prod.marginPct}% margin
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )
            ) : rankedProducts.length === 0 ? (
              productView === 'profit' ? (
                <div className="py-10 px-4 text-center rounded-xl bg-[#FAFAFA] border border-dashed border-[#D4D4D8]">
                  <Coins className="w-6 h-6 text-[#A1A1AA] mx-auto mb-2" />
                  <p className="text-[13px] font-semibold text-[#18181B]">
                    No product costs recorded yet
                  </p>
                  <p className="text-[11.5px] text-[#71717A] mt-1 max-w-sm mx-auto">
                    Open any product in the <strong>Products</strong> tab and enter its{' '}
                    <strong>Unit Cost</strong> to see your most profitable items and margins.
                  </p>
                </div>
              ) : (
                <div className="py-12 text-center text-[12.5px] text-[#71717A]">
                  No product sales recorded for this period yet.
                </div>
              )
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-[440px] pr-1">
                {rankedProducts.map((prod, idx) => {
                  const metric =
                    productView === 'profit'
                      ? Math.abs(prod.profitSen ?? 0)
                      : productView === 'revenue'
                      ? prod.revenueSen
                      : prod.unitsSold;
                  const pct = Math.max(4, Math.round((metric / maxMetric) * 100));
                  const profitSen = prod.profitSen ?? 0;
                  const margin = prod.marginPct ?? 0;
                  const isNegativeProfit = productView === 'profit' && profitSen < 0;

                  return (
                    <div key={prod.menuItemId} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                        <div className="min-w-0 flex items-baseline gap-2">
                          <span className="font-mono text-[11px] text-[#71717A] tabular-nums w-5 shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-semibold text-[#18181B] truncate">
                            {prod.title}
                          </span>
                        </div>
                        <div className="shrink-0 flex items-center gap-2 tabular-nums">
                          {productView === 'profit' ? (
                            <>
                              <span
                                className={`font-bold ${
                                  profitSen < 0 ? 'text-rose-600' : 'text-[#18181B]'
                                }`}
                              >
                                {formatMoney(profitSen, currency)}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                                  margin <= 0
                                    ? 'bg-rose-100 text-rose-700'
                                    : margin < 25
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-[#ECFDF5] text-[#047857]'
                                }`}
                              >
                                {margin}%
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="font-bold text-[#18181B]">
                                {productView === 'revenue'
                                  ? formatMoney(prod.revenueSen, currency)
                                  : `${prod.unitsSold} ${prod.unitsSold === 1 ? 'unit' : 'units'}`}
                              </span>
                              <span className="text-[11px] text-[#71717A]">
                                {productView === 'revenue'
                                  ? `${prod.unitsSold} sold`
                                  : formatMoney(prod.revenueSen, currency)}
                              </span>
                              {prod.hasCost && prod.marginPct !== null && (
                                <span
                                  className={`hidden sm:inline-block px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                                    prod.marginPct <= 0
                                      ? 'bg-rose-100 text-rose-700'
                                      : prod.marginPct < 25
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-[#ECFDF5] text-[#047857]'
                                  }`}
                                >
                                  {prod.marginPct}%
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 pl-7">
                        <div className="flex-1 h-2 rounded-full bg-[#F4F4F5] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isNegativeProfit ? 'bg-rose-500' : 'bg-[#18181B]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10.5px] text-[#71717A] tabular-nums shrink-0">
                          {productView === 'profit'
                            ? `${
                                prod.avgUnitProfitSen !== null
                                  ? `${formatMoney(prod.avgUnitProfitSen, currency)}/unit · `
                                  : ''
                              }${prod.unitsSold} sold`
                            : `${prod.orderCount} ${prod.orderCount === 1 ? 'order' : 'orders'} · ${
                                prod.unitSharePct
                              }%`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Compact Fulfillment Mix Footer */}
            {data.summary.fulfillmentBreakdown && (
              <div className="pt-3 border-t border-[#F4F4F5] flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-[#52525B] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#18181B]" />
                  Postage:{' '}
                  <strong className="text-[#18181B]">
                    {data.summary.fulfillmentBreakdown.postage.orders}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Bike className="w-3.5 h-3.5 text-[#18181B]" />
                  Delivery:{' '}
                  <strong className="text-[#18181B]">
                    {data.summary.fulfillmentBreakdown.delivery.orders}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-[#18181B]" />
                  Pickup:{' '}
                  <strong className="text-[#18181B]">
                    {data.summary.fulfillmentBreakdown.pickup.orders}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-violet-700" />
                  POS:{' '}
                  <strong className="text-[#18181B]">
                    {data.summary.fulfillmentBreakdown.pos.orders}
                  </strong>
                </span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
