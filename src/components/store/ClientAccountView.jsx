'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  FileDown,
  Globe,
  Loader2,
  LogIn,
  LogOut,
  MessageSquare,
  Moon,
  ShoppingBag,
  Sun,
  User,
  UserPlus,
  Wallet,
  XCircle,
} from 'lucide-react';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import {
  ClientAuthProvider,
  useClientAuth,
} from '@/context/ClientAuthContext';
import ClientAuthModal from './ClientAuthModal';
import NotificationBell from '@/components/ui/NotificationBell';
import { getLocalizedField, LOCALE_OPTIONS } from '@/lib/i18n';
import { cn, formatPrice } from '@/lib/utils';

function formatShortDate(isoDate, locale) {
  try {
    const tag = locale === 'ar' ? 'ar-DZ' : locale === 'fr' ? 'fr-FR' : 'en-US';
    return new Intl.DateTimeFormat(tag, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return '';
  }
}

function StatusBadge({ status, t }) {
  const label = t.orderChat.statusLabels[status] || status;
  if (status === 'COMPLETED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'ACCEPTED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'CANCELLED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-400">
        <XCircle className="h-3 w-3" strokeWidth={2} />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-elevated px-2.5 py-0.5 text-[11px] font-semibold text-ink-secondary">
      <Clock className="h-3 w-3 text-accent" strokeWidth={2} />
      <span>{label}</span>
    </span>
  );
}

function AccountWorkspace() {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, isRtl, t } = useLanguage();
  const { client, loading: authLoading, openAuthModal, logout } = useClientAuth();

  const [orders, setOrders] = useState([]);
  const [storeName, setStoreName] = useState('Star Services');
  const [currency, setCurrency] = useState('DZD');
  const [loadingOrders, setLoadingOrders] = useState(false);

  const loadClientOrders = useCallback(async () => {
    if (!client) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    try {
      const res = await fetch('/api/client/orders', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.orders)) setOrders(data.orders);
      if (data?.storeName) setStoreName(data.storeName);
      if (data?.currency) setCurrency(data.currency);
    } catch {
      // Ignore transient errors
    } finally {
      setLoadingOrders(false);
    }
  }, [client]);

  useEffect(() => {
    loadClientOrders();
    if (!client) return;
    const timer = window.setInterval(loadClientOrders, 8000);
    return () => window.clearInterval(timer);
  }, [client, loadClientOrders]);

  const totalSpent = useMemo(
    () =>
      Math.round(
        orders
          .filter((o) => o.status !== 'CANCELLED')
          .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0) * 100
      ) / 100,
    [orders]
  );

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-canvas text-ink-primary">
      {/* Sticky Header */}
      <header className="liquid-glass-strong sticky top-0 z-40 border-b border-line-subtle">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="focus-ring flex shrink-0 items-center gap-2 rounded-xl py-1"
            >
              <img
                src="/star-services-logo.webp"
                alt={t.brand.logoAlt}
                width={38}
                height={38}
                className="h-9 w-9 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-line-strong"
              />
              <span className="hidden text-sm font-semibold tracking-tight text-ink-primary sm:inline">
                {storeName}
              </span>
            </Link>

            <Link
              href="/"
              className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line-subtle bg-elevated/60 px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary sm:min-h-[38px]"
            >
              <ArrowLeft
                className={cn('h-3.5 w-3.5', isRtl && 'rotate-180')}
                strokeWidth={1.8}
              />
              <span>{t.orderChat.backToStore}</span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <NotificationBell
              scope="client"
              enabled={Boolean(client)}
              labels={t.nav}
            />

            <div className="inline-flex items-center gap-0.5 rounded-xl border border-line-subtle bg-elevated/60 p-1">
              <Globe
                className="mx-1 hidden h-3.5 w-3.5 text-accent sm:block"
                strokeWidth={1.8}
              />
              {LOCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLocale(opt.code)}
                  className={cn(
                    'focus-ring min-h-[32px] rounded-lg px-2 py-1 font-mono text-[10px] font-semibold uppercase transition-colors',
                    locale === opt.code
                      ? 'bg-accent text-accent-fg'
                      : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark
              }
              className="focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-secondary transition-colors hover:text-ink-primary sm:min-h-[38px] sm:min-w-[38px]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" strokeWidth={1.8} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {authLoading ? (
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-accent" strokeWidth={2} />
          </div>
        ) : !client ? (
          <div className="mx-auto max-w-md py-12">
            <div className="liquid-card flex flex-col items-center rounded-3xl p-8 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent">
                <User className="h-6 w-6" strokeWidth={1.85} />
              </span>
              <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink-primary">
                {t.accountPage.title}
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                {t.clientAuth.subtitle}
              </p>
              <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="focus-ring inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover"
                >
                  <LogIn className="h-4 w-4" strokeWidth={1.85} />
                  <span>{t.nav.signIn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="focus-ring inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-line-strong bg-elevated px-4 py-2.5 text-xs font-semibold text-ink-primary transition-colors hover:border-accent-border hover:text-accent"
                >
                  <UserPlus className="h-4 w-4" strokeWidth={1.85} />
                  <span>{t.nav.register}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-7">
            {/* Profile Banner + Sign Out */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
                    <User className="h-5 w-5" strokeWidth={1.85} />
                  </span>
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
                      @{client.username}
                    </h1>
                    <p className="text-xs text-ink-secondary">
                      {t.accountPage.memberSince}{' '}
                      {formatShortDate(client.createdAt, locale)}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="focus-ring inline-flex min-h-[44px] items-center justify-center gap-2 self-start rounded-xl border border-line-strong bg-elevated px-4 py-2 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary sm:min-h-[40px] sm:self-auto"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.8} />
                <span>{t.accountPage.signOut}</span>
              </button>
            </div>

            {/* Client Metrics Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="liquid-card flex items-center justify-between rounded-2xl p-5">
                <div>
                  <span className="text-xs text-ink-secondary">
                    {t.accountPage.visitsLabel}
                  </span>
                  <p className="num-tabular mt-1 text-2xl font-bold text-ink-primary">
                    {client.visitCount}
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
                  <Eye className="h-5 w-5" strokeWidth={1.85} />
                </span>
              </div>

              <div className="liquid-card flex items-center justify-between rounded-2xl p-5">
                <div>
                  <span className="text-xs text-ink-secondary">
                    {t.accountPage.ordersLabel}
                  </span>
                  <p className="num-tabular mt-1 text-2xl font-bold text-ink-primary">
                    {orders.length}
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
                  <ShoppingBag className="h-5 w-5" strokeWidth={1.85} />
                </span>
              </div>

              <div className="liquid-card flex items-center justify-between rounded-2xl p-5">
                <div>
                  <span className="text-xs text-ink-secondary">
                    {t.accountPage.spentLabel}
                  </span>
                  <p className="num-tabular mt-1 text-2xl font-bold text-accent">
                    {formatPrice(totalSpent, currency)}
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
                  <Wallet className="h-5 w-5" strokeWidth={1.85} />
                </span>
              </div>
            </div>

            {/* Orders List */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                {t.accountPage.title}
              </h2>

              {loadingOrders && orders.length === 0 ? (
                <div className="liquid-card flex min-h-[200px] items-center justify-center rounded-2xl">
                  <Loader2 className="h-5 w-5 animate-spin text-accent" strokeWidth={2} />
                </div>
              ) : orders.length === 0 ? (
                <div className="liquid-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
                  <ShoppingBag className="h-8 w-8 text-ink-muted" strokeWidth={1.7} />
                  <h3 className="mt-3 text-base font-semibold text-ink-primary">
                    {t.accountPage.noOrdersTitle}
                  </h3>
                  <p className="mt-1.5 max-w-sm text-xs text-ink-secondary">
                    {t.accountPage.noOrdersBody}
                  </p>
                  <Link
                    href="/"
                    className="focus-ring mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover"
                  >
                    <span>{t.accountPage.browseStore}</span>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="liquid-card flex flex-col justify-between rounded-2xl p-5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="num-tabular font-mono text-xs font-semibold text-ink-primary">
                            #{order.id.slice(-10).toUpperCase()}
                          </span>
                          <StatusBadge status={order.status} t={t} />
                        </div>

                        <p className="mt-1 text-[11px] text-ink-muted">
                          {formatShortDate(order.createdAt, locale)}
                          {order.assignedTo?.name
                            ? ` · ${t.orderChat.assignedSeller}: ${order.assignedTo.name}`
                            : ''}
                        </p>

                        <ul className="mt-3 space-y-1.5 border-t border-line-subtle pt-3 text-xs">
                          {(order.items || []).map((item) => {
                            const itemName =
                              getLocalizedField(item.product, 'name', locale) ||
                              item.product?.nameEn ||
                              'Product';
                            return (
                              <li
                                key={item.id}
                                className="flex items-center justify-between gap-2"
                              >
                                <span className="truncate text-ink-secondary">
                                  {itemName} x{item.quantity}
                                </span>
                                <span className="num-tabular font-medium text-ink-primary">
                                  {formatPrice(item.price * item.quantity, currency)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      <div className="mt-4 space-y-3 border-t border-line-subtle pt-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-ink-secondary">
                            {t.orderChat.totalLabel}
                          </span>
                          <span className="num-tabular text-base font-bold text-accent">
                            {formatPrice(order.totalAmount, currency)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href={`/orders/${order.id}`}
                            className="focus-ring inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover"
                          >
                            <MessageSquare className="h-4 w-4" strokeWidth={1.9} />
                            <span>{t.accountPage.openOrderChat}</span>
                            {order.unreadCount > 0 && (
                              <span className="num-tabular rounded-full bg-navy px-2 py-0.5 text-[10px] font-bold text-[#F8F7F4]">
                                {order.unreadCount} {t.accountPage.unreadMessages}
                              </span>
                            )}
                          </Link>

                          <a
                            href={`/api/orders/${order.id}/receipt?download=1`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={t.orderChat.downloadReceipt}
                            title={t.orderChat.downloadReceipt}
                            className="focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line-strong bg-elevated text-ink-secondary transition-colors hover:border-accent-border hover:text-accent"
                          >
                            <FileDown className="h-4 w-4" strokeWidth={1.85} />
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <ClientAuthModal />
    </div>
  );
}

export default function ClientAccountView() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ClientAuthProvider>
          <AccountWorkspace />
        </ClientAuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
