'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
  ShoppingBag,
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import UserGrowthChart from './UserGrowthChart';
import { cn } from '@/lib/utils';

const RANGE_OPTIONS = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'all', label: 'All Time' },
];

function GrowthBadge({ percent = 0, suffix = '' }) {
  const numeric = Number(percent) || 0;
  const isPositive = numeric > 0;
  const isNegative = numeric < 0;

  return (
    <span
      className={cn(
        'num-tabular inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
        isPositive
          ? 'border border-accent-border bg-accent-soft text-accent'
          : 'border border-line-subtle bg-elevated text-ink-muted'
      )}
    >
      {isPositive ? (
        <TrendingUp className="h-3 w-3" strokeWidth={2} />
      ) : isNegative ? (
        <TrendingDown className="h-3 w-3" strokeWidth={2} />
      ) : (
        <Minus className="h-3 w-3" strokeWidth={2} />
      )}
      <span>
        {isPositive ? `+${numeric}%` : `${numeric}%`}
        {suffix ? ` ${suffix}` : ''}
      </span>
    </span>
  );
}

export default function AnalyticsSection() {
  const [range, setRange] = useState('30d');
  const [metric, setMetric] = useState('cumulativeUsers'); // 'cumulativeUsers' | 'newUsers'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchAnalytics = useCallback(async (selectedRange) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `/api/analytics/users?range=${encodeURIComponent(selectedRange)}`,
        { cache: 'no-store' }
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to load user analytics.');
      }
      setData(payload);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load analytics data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(range);
  }, [range, fetchAnalytics]);

  const summary = data?.summary || {
    totalUsers: 0,
    totalVisitors: 0,
    registeredAccounts: 0,
    uniqueClients: 0,
    totalOrders: 0,
    newUsersToday: 0,
    activeToday: 0,
    dailyGrowthPercent: 0,
    newUsersThisMonth: 0,
    monthlyGrowthPercent: 0,
  };

  const kpiCards = [
    {
      label: 'Total Users & Visitors',
      value: summary.totalUsers,
      Icon: Users,
      badge: (
        <GrowthBadge
          percent={summary.monthlyGrowthPercent}
          suffix="30d"
        />
      ),
      caption: `${summary.totalVisitors} visitors · ${summary.registeredAccounts} staff · ${summary.uniqueClients} clients`,
    },
    {
      label: 'New Users Today',
      value: summary.newUsersToday,
      Icon: UserPlus,
      badge: (
        <GrowthBadge
          percent={summary.dailyGrowthPercent}
          suffix="vs yesterday"
        />
      ),
      caption: `${summary.activeToday} active on storefront today`,
    },
    {
      label: 'New This Month',
      value: summary.newUsersThisMonth,
      Icon: Activity,
      badge: (
        <GrowthBadge
          percent={summary.monthlyGrowthPercent}
        />
      ),
      caption: 'Tracked over rolling 30-day window',
    },
    {
      label: 'Total Orders',
      value: summary.totalOrders,
      Icon: ShoppingBag,
      badge: (
        <span className="rounded-full border border-navy-border bg-navy px-2 py-0.5 font-mono text-[10px] font-medium text-[#F8F7F4]">
          LIVE DB
        </span>
      ),
      caption: 'All client orders placed',
    },
  ];

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-line-strong bg-elevated px-4 py-3 text-xs text-ink-primary"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.8} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map(({ label, value, Icon, badge, caption }) => (
          <div
            key={label}
            className="liquid-card flex flex-col justify-between rounded-2xl p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-secondary">
                {label}
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
                <Icon className="h-4 w-4" strokeWidth={1.85} />
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
              {loading && !data ? (
                <div className="h-8 w-20 rounded-lg skeleton-shimmer" />
              ) : (
                <span className="num-tabular text-3xl font-semibold tracking-tight text-ink-primary">
                  {Number(value).toLocaleString('en-US')}
                </span>
              )}
              {badge}
            </div>

            <p className="num-tabular mt-3 truncate border-t border-line-subtle pt-2.5 text-[11px] text-ink-muted">
              {caption}
            </p>
          </div>
        ))}
      </div>

      {/* Interactive Smooth Area/Line Growth Curve */}
      <section className="liquid-glass rounded-2xl p-5 sm:p-6">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-accent">
              REAL-TIME GROWTH CURVE
            </span>
            <h2 className="mt-1 text-base font-semibold tracking-tight text-ink-primary">
              Users &amp; Visitors Over Time
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Hover or tap any point on the curve to inspect exact date totals
              and new acquisitions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric Mode Toggle */}
            <div className="inline-flex items-center rounded-xl border border-line-subtle bg-elevated/70 p-1">
              <button
                type="button"
                onClick={() => setMetric('cumulativeUsers')}
                className={cn(
                  'focus-ring rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors duration-200',
                  metric === 'cumulativeUsers'
                    ? 'bg-navy text-[#F8F7F4] shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                Cumulative
              </button>
              <button
                type="button"
                onClick={() => setMetric('newUsers')}
                className={cn(
                  'focus-ring rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors duration-200',
                  metric === 'newUsers'
                    ? 'bg-navy text-[#F8F7F4] shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                New / Period
              </button>
            </div>

            {/* Range Filter Pills: 7 Days | 30 Days | All Time */}
            <div
              role="tablist"
              aria-label="Analytics time range"
              className="inline-flex items-center gap-1 rounded-xl border border-line-subtle bg-elevated/70 p-1"
            >
              {RANGE_OPTIONS.map((opt) => {
                const active = range === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRange(opt.id)}
                    className={cn(
                      'focus-ring rounded-lg px-3 py-1 text-xs font-medium transition-all duration-200',
                      active
                        ? 'bg-accent text-accent-fg shadow-sm'
                        : 'text-ink-secondary hover:text-ink-primary'
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => fetchAnalytics(range)}
              disabled={loading}
              aria-label="Refresh analytics"
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-xl border border-line-subtle bg-elevated/70 text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary"
            >
              <RefreshCw
                className={cn(
                  'h-3.5 w-3.5',
                  loading ? 'animate-spin text-accent' : ''
                )}
                strokeWidth={1.8}
              />
            </button>
          </div>
        </div>

        {loading && !data ? (
          <div className="h-64 w-full rounded-xl skeleton-shimmer sm:h-72" />
        ) : (
          <div className="w-full overflow-x-auto">
            <UserGrowthChart
              series={data?.series || []}
              metric={metric}
            />
          </div>
        )}
      </section>
    </div>
  );
}
