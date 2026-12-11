'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  Eye,
  ShoppingBag,
  Wallet,
  Search,
  RefreshCw,
  X,
  Loader2,
  AlertCircle,
  MessageSquare,
  CheckCircle2,
  Clock,
  XCircle,
  ChevronRight,
} from 'lucide-react';
import { cn, formatPrice } from '@/lib/utils';

function formatDateTime(isoDate) {
  if (!isoDate) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return '—';
  }
}

function OrderStatusChip({ status }) {
  if (status === 'COMPLETED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        <span>Completed</span>
      </span>
    );
  }
  if (status === 'ACCEPTED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-accent-border bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
        <span>Active Chat</span>
      </span>
    );
  }
  if (status === 'CANCELLED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400">
        <XCircle className="h-3 w-3" strokeWidth={2} />
        <span>Cancelled</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-elevated px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
      <Clock className="h-3 w-3 text-accent" strokeWidth={2} />
      <span>Pending</span>
    </span>
  );
}

export default function ClientsAnalyticsManager({
  currency: defaultCurrency = 'DZD',
  canAccessMessages = false,
  onOpenOrderChat,
}) {
  const [clients, setClients] = useState([]);
  const [currency, setCurrency] = useState(defaultCurrency);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [query, setQuery] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/clients', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load registered clients');
      }
      if (Array.isArray(data?.clients)) {
        setClients(data.clients);
      }
      if (data?.currency) {
        setCurrency(data.currency);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load client accounts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => c.username.toLowerCase().includes(q));
  }, [clients, query]);

  const totals = useMemo(() => {
    let visits = 0;
    let orders = 0;
    let revenue = 0;
    for (const c of clients) {
      visits += Number(c.visitCount || 0);
      orders += Number(c.totalOrders || 0);
      revenue += Number(c.totalSpent || 0);
    }
    return {
      count: clients.length,
      visits,
      orders,
      revenue: Math.round(revenue * 100) / 100,
    };
  }, [clients]);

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

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Registered Clients', value: totals.count, Icon: Users },
          { label: 'Total Client Visits', value: totals.visits, Icon: Eye },
          { label: 'Client Orders', value: totals.orders, Icon: ShoppingBag },
          {
            label: 'Total Client Spend',
            value: formatPrice(totals.revenue, currency),
            Icon: Wallet,
            isFormatted: true,
          },
        ].map(({ label, value, Icon, isFormatted }) => (
          <div
            key={label}
            className="liquid-card flex items-center justify-between rounded-2xl p-5"
          >
            <div>
              <span className="text-xs font-medium text-ink-secondary">
                {label}
              </span>
              <p
                className={cn(
                  'num-tabular mt-1.5 text-2xl font-bold tracking-tight',
                  isFormatted ? 'text-accent' : 'text-ink-primary'
                )}
              >
                {isFormatted ? value : Number(value).toLocaleString('en-US')}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
              <Icon className="h-5 w-5" strokeWidth={1.85} />
            </span>
          </div>
        ))}
      </div>

      {/* Search & Refresh Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.8}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter clients by username..."
            className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 ps-10 pe-3.5 text-xs text-ink-primary placeholder:text-ink-muted sm:h-10"
          />
        </div>

        <button
          type="button"
          onClick={loadClients}
          disabled={loading}
          className="focus-ring liquid-glass inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary sm:min-h-[40px]"
        >
          <RefreshCw
            className={cn('h-3.5 w-3.5', loading && 'animate-spin text-accent')}
            strokeWidth={1.8}
          />
          <span>Refresh Clients</span>
        </button>
      </div>

      {/* Clients Directory: Responsive Table on md+, Stacked Cards on Mobile */}
      {loading && clients.length === 0 ? (
        <div className="liquid-card flex min-h-[260px] items-center justify-center rounded-3xl">
          <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={2} />
            <span>Loading client accounts...</span>
          </div>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="liquid-card flex min-h-[260px] flex-col items-center justify-center rounded-3xl p-8 text-center">
          <Users className="h-8 w-8 text-ink-muted" strokeWidth={1.7} />
          <h3 className="mt-3 text-sm font-semibold text-ink-primary">
            No registered clients found
          </h3>
          <p className="mt-1 text-xs text-ink-secondary">
            Clients who register on the storefront will appear here with their visit and purchase metrics.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards (< md) */}
          <div className="space-y-3 md:hidden">
            {filteredClients.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedClient(c)}
                className="focus-ring liquid-card flex w-full flex-col gap-3 rounded-2xl p-4 text-start"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink-primary">
                    @{c.username}
                  </span>
                  <span className="num-tabular text-sm font-bold text-accent">
                    {formatPrice(c.totalSpent, currency)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-line-subtle pt-2.5 text-xs">
                  <div>
                    <span className="block text-[10px] text-ink-muted">
                      Total Visits
                    </span>
                    <span className="num-tabular font-semibold text-ink-primary">
                      {c.visitCount}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-ink-muted">
                      Orders Placed
                    </span>
                    <span className="num-tabular font-semibold text-ink-primary">
                      {c.totalOrders}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-[10px] text-ink-muted">
                      Last Visit
                    </span>
                    <span className="num-tabular text-[11px] text-ink-secondary">
                      {formatDateTime(c.lastVisitAt)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Desktop & Tablet Table (md+) */}
          <div className="liquid-card hidden overflow-hidden rounded-2xl md:block">
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-line-subtle bg-elevated/60 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                    <th className="px-5 py-3.5">Username</th>
                    <th className="px-5 py-3.5">Total Visits</th>
                    <th className="px-5 py-3.5">Last Visit</th>
                    <th className="px-5 py-3.5">Total Orders</th>
                    <th className="px-5 py-3.5">Total Spent</th>
                    <th className="px-5 py-3.5 text-right">History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {filteredClients.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedClient(c)}
                      className="cursor-pointer transition-colors hover:bg-elevated/50"
                    >
                      <td className="px-5 py-4 font-semibold text-ink-primary">
                        @{c.username}
                      </td>
                      <td className="num-tabular px-5 py-4 font-medium text-ink-primary">
                        {c.visitCount}
                      </td>
                      <td className="num-tabular px-5 py-4 text-ink-secondary">
                        {formatDateTime(c.lastVisitAt)}
                      </td>
                      <td className="num-tabular px-5 py-4 font-medium text-ink-primary">
                        {c.totalOrders}
                      </td>
                      <td className="num-tabular px-5 py-4 font-bold text-accent">
                        {formatPrice(c.totalSpent, currency)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="inline-flex items-center gap-1 rounded-lg border border-line-subtle bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
                          <span>View Orders</span>
                          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Client Order History Modal */}
      {selectedClient && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Order history for @${selectedClient.username}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/75 p-3 backdrop-blur-md"
        >
          <div
            onClick={() => setSelectedClient(null)}
            className="fixed inset-0"
            aria-hidden="true"
          />

          <div className="liquid-glass-strong relative z-10 flex max-h-[90vh] w-[95%] max-w-2xl flex-col overflow-hidden rounded-3xl border border-line-strong shadow-2xl">
            <div className="flex items-center justify-between border-b border-line-subtle bg-elevated/60 px-5 py-4 sm:px-6">
              <div>
                <h3 className="text-base font-semibold text-ink-primary">
                  @{selectedClient.username} — Order History
                </h3>
                <p className="num-tabular mt-0.5 text-xs text-ink-secondary">
                  {selectedClient.visitCount} visits · {selectedClient.totalOrders}{' '}
                  orders · {formatPrice(selectedClient.totalSpent, currency)} spent
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedClient(null)}
                aria-label="Close order history"
                className="focus-ring flex h-10 w-10 items-center justify-center rounded-xl border border-line-subtle bg-surface text-ink-secondary hover:text-ink-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5 sm:p-6">
              {(selectedClient.orders || []).length === 0 ? (
                <div className="py-12 text-center text-xs text-ink-muted">
                  This client has not placed any orders yet.
                </div>
              ) : (
                selectedClient.orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-line-subtle bg-surface/80 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="num-tabular font-mono text-xs font-semibold text-ink-primary">
                          #{order.id.slice(-10).toUpperCase()}
                        </span>
                        <OrderStatusChip status={order.status} />
                      </div>
                      <span className="num-tabular text-sm font-bold text-accent">
                        {formatPrice(order.totalAmount, currency)}
                      </span>
                    </div>

                    <p className="mt-1 text-[11px] text-ink-muted">
                      {formatDateTime(order.createdAt)}
                      {order.assignedTo?.name
                        ? ` · Assigned to ${order.assignedTo.name}`
                        : ''}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {(order.items || []).map((item) => (
                        <span
                          key={item.id}
                          className="rounded-lg border border-line-subtle bg-elevated px-2.5 py-1 text-[11px] text-ink-secondary"
                        >
                          {item.product?.nameEn || 'Product'} x{item.quantity}
                        </span>
                      ))}
                    </div>

                    {canAccessMessages && onOpenOrderChat && (
                      <div className="mt-3 border-t border-line-subtle pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            const idToOpen = order.id;
                            setSelectedClient(null);
                            onOpenOrderChat(idToOpen);
                          }}
                          className="focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-accent-border bg-accent-soft px-3.5 text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-fg"
                        >
                          <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.9} />
                          <span>Open in Order Chat</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
