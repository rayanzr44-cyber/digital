'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileDown,
  Globe,
  Loader2,
  Lock,
  MessageSquare,
  Moon,
  Send,
  ShieldCheck,
  Sun,
  UserCheck,
  XCircle,
  AlertCircle,
  Paperclip,
  FileText,
  Image as ImageIcon,
  X,
  User,
} from 'lucide-react';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import {
  ClientAuthProvider,
  useClientAuth,
} from '@/context/ClientAuthContext';
import NotificationBell from '@/components/ui/NotificationBell';
import ChatAttachmentView from '@/components/ui/ChatAttachmentView';
import { prepareChatAttachment } from '@/lib/chatAttachments';
import { getLocalizedField, LOCALE_OPTIONS } from '@/lib/i18n';
import { cn, formatPrice } from '@/lib/utils';

function formatMessageTime(isoDate, locale) {
  try {
    const langTag = locale === 'ar' ? 'ar-DZ' : locale === 'fr' ? 'fr-FR' : 'en-US';
    return new Intl.DateTimeFormat(langTag, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return '';
  }
}

function OrderStatusBadge({ status, t }) {
  const label = t.orderChat.statusLabels[status] || status;

  if (status === 'COMPLETED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'ACCEPTED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-[11px] font-semibold text-accent">
        <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'CANCELLED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1 text-[11px] font-semibold text-rose-400">
        <XCircle className="h-3.5 w-3.5" strokeWidth={2} />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-elevated px-3 py-1 text-[11px] font-semibold text-ink-secondary">
      <Clock className="h-3.5 w-3.5 text-accent" strokeWidth={2} />
      <span>{label}</span>
    </span>
  );
}

function OrderChatWorkspace({ orderId }) {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, isRtl, t } = useLanguage();
  const { client } = useClientAuth();

  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [storeName, setStoreName] = useState('Star Services');
  const [currency, setCurrency] = useState('DZD');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [preparingFile, setPreparingFile] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const prevMsgCountRef = useRef(0);

  const fetchOrderState = useCallback(
    async (isInitial = false) => {
      try {
        const res = await fetch(
          `/api/orders/${orderId}/messages?viewer=client`,
          { credentials: 'include', cache: 'no-store' }
        );
        if (res.status === 404) {
          setNotFound(true);
          return;
        }
        if (!res.ok) return;

        const data = await res.json();
        if (data?.order) setOrder(data.order);
        if (Array.isArray(data?.messages)) setMessages(data.messages);
        if (data?.storeName) setStoreName(data.storeName);
        if (data?.currency) setCurrency(data.currency);
        setNotFound(false);

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('star-notifications-sync'));
        }
      } catch {
        // Keep current UI state on transient polling failures
      } finally {
        if (isInitial) setLoading(false);
      }
    },
    [orderId]
  );

  // Initial fetch + 3-second polling (Vercel serverless friendly, zero WebSockets)
  useEffect(() => {
    let active = true;
    fetchOrderState(true);

    const intervalId = window.setInterval(() => {
      if (active) {
        fetchOrderState(false);
      }
    }, 3000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [fetchOrderState]);

  // Auto-scroll when new messages arrive
  useEffect(() => {
    if (messages.length > prevMsgCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length]);

  const handleSelectFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setSendError('');
    setPreparingFile(true);
    try {
      const prepared = await prepareChatAttachment(file, {
        invalidFileType: t.orderChat.invalidFileType,
        fileTooLarge: t.orderChat.fileTooLarge,
      });
      setAttachment(prepared);
    } catch (err) {
      setSendError(err?.message || t.orderChat.invalidFileType);
    } finally {
      setPreparingFile(false);
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if ((!content && !attachment) || sending || order?.status !== 'ACCEPTED') {
      return;
    }

    setSending(true);
    setSendError('');
    try {
      const res = await fetch(`/api/orders/${orderId}/messages`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          senderRole: 'CLIENT',
          ...(attachment
            ? {
                attachmentData: attachment.attachmentData,
                attachmentName: attachment.attachmentName,
                attachmentType: attachment.attachmentType,
              }
            : {}),
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || t.orderChat.sendError);
      }
      setDraft('');
      setAttachment(null);
      setMessages((prev) =>
        prev.some((m) => m.id === payload.id) ? prev : [...prev, payload]
      );
      fetchOrderState(false);
    } catch (err) {
      setSendError(err?.message || t.orderChat.sendError);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-canvas text-ink-primary">
      {/* Sticky Glassmorphic Header */}
      <header className="liquid-glass-strong sticky top-0 z-40 border-b border-line-subtle">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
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
              <div className="hidden flex-col sm:flex">
                <span className="text-sm font-semibold tracking-tight text-ink-primary">
                  {storeName}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                  {t.brand.subtitle}
                </span>
              </div>
            </Link>

            <Link
              href="/"
              className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line-subtle bg-elevated/60 px-3 text-xs font-medium text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary sm:min-h-[38px]"
            >
              <ArrowLeft
                className={cn('h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5', isRtl && 'rotate-180')}
                strokeWidth={1.8}
              />
              <span className="hidden xs:inline sm:inline">{t.orderChat.backToStore}</span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {client && (
              <>
                <NotificationBell
                  scope="client"
                  enabled={Boolean(client)}
                  labels={t.nav}
                />
                <Link
                  href="/account"
                  title={t.nav.myAccount}
                  className="focus-ring hidden min-h-[38px] items-center gap-1.5 rounded-xl border border-accent-border bg-accent-soft px-3 text-xs font-semibold text-accent md:inline-flex"
                >
                  <User className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span className="max-w-[90px] truncate">@{client.username}</span>
                </Link>
              </>
            )}

            {/* Compact AR/EN/FR Pills */}
            <div className="inline-flex items-center gap-0.5 rounded-xl border border-line-subtle bg-elevated/60 p-1">
              <Globe
                className="mx-1.5 hidden h-3.5 w-3.5 text-accent sm:block"
                strokeWidth={1.8}
              />
              {LOCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLocale(opt.code)}
                  className={cn(
                    'focus-ring min-h-[34px] min-w-[30px] rounded-lg px-2 py-1 font-mono text-[10px] font-semibold uppercase transition-colors duration-150 sm:min-h-[28px]',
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
              className="focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary sm:min-h-[38px] sm:min-w-[38px]"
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

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {loading ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="liquid-glass inline-flex items-center gap-3 rounded-2xl px-5 py-4 text-xs text-ink-secondary">
              <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={2} />
              <span>{t.orderChat.loadingOrder}</span>
            </div>
          </div>
        ) : notFound || !order ? (
          <div className="mx-auto max-w-md py-16">
            <div className="liquid-card flex flex-col items-center rounded-3xl p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line-strong bg-elevated text-accent">
                <AlertCircle className="h-6 w-6" strokeWidth={1.8} />
              </div>
              <h1 className="mt-4 text-lg font-semibold text-ink-primary">
                {t.orderChat.notFoundTitle}
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                {t.orderChat.notFoundBody}
              </p>
              <Link
                href="/"
                className="focus-ring mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
              >
                <ArrowLeft
                  className={cn('h-4 w-4', isRtl && 'rotate-180')}
                  strokeWidth={1.8}
                />
                <span>{t.orderChat.backToStore}</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Order Summary Card */}
            <aside className="space-y-4 lg:col-span-4">
              <div className="liquid-card overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between gap-2 bg-navy px-5 py-3.5 text-[#F8F7F4]">
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-widest text-[#CBD5E1]">
                      {t.orderChat.orderTicket}
                    </span>
                    <span className="num-tabular font-mono text-xs font-semibold">
                      #{order.id.slice(-10).toUpperCase()}
                    </span>
                  </div>
                  <ShieldCheck className="h-5 w-5 text-accent" strokeWidth={1.8} />
                </div>

                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-primary">
                      {t.orderChat.orderSummary}
                    </span>
                    <OrderStatusBadge status={order.status} t={t} />
                  </div>

                  <div className="space-y-2 border-t border-line-subtle pt-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ink-muted">{t.orderChat.client}</span>
                      <span className="font-medium text-ink-primary">
                        {order.customerName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ink-muted">
                        {t.orderChat.assignedSeller}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink-primary">
                        {order.assignedTo?.name ? (
                          <>
                            <UserCheck
                              className="h-3.5 w-3.5 text-accent"
                              strokeWidth={1.9}
                            />
                            <span>{order.assignedTo.name}</span>
                          </>
                        ) : (
                          <span className="text-ink-muted">
                            {t.orderChat.awaitingSeller}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-line-subtle pt-3">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      {t.orderChat.itemsHeading}
                    </span>
                    <ul className="mt-2.5 space-y-2 text-xs">
                      {(order.items || []).map((item) => {
                        const itemName =
                          getLocalizedField(item.product, 'name', locale) ||
                          item.product?.nameEn ||
                          'Product';
                        return (
                          <li
                            key={item.id}
                            className="flex items-start justify-between gap-2 rounded-xl border border-line-subtle bg-elevated/50 px-3 py-2"
                          >
                            <span className="min-w-0 flex-1 font-medium text-ink-primary">
                              {itemName}{' '}
                              <span className="num-tabular text-ink-muted">
                                x{item.quantity}
                              </span>
                            </span>
                            <span className="num-tabular shrink-0 font-semibold text-ink-primary">
                              {formatPrice(item.price * item.quantity, currency)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between border-t border-line-subtle pt-3.5">
                    <span className="text-xs font-semibold text-ink-secondary">
                      {t.orderChat.totalLabel}
                    </span>
                    <span className="num-tabular text-base font-bold text-accent">
                      {formatPrice(order.totalAmount, currency)}
                    </span>
                  </div>

                  <a
                    href={`/api/orders/${order.id}/receipt?download=1`}
                    target="_blank"
                    rel="noreferrer"
                    className="focus-ring flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-elevated/80 px-4 py-2.5 text-xs font-medium text-ink-primary transition-colors duration-200 hover:border-accent-border hover:text-accent"
                  >
                    <FileDown className="h-4 w-4" strokeWidth={1.8} />
                    <span>{t.orderChat.downloadReceipt}</span>
                  </a>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 text-[11px] text-ink-muted">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                <span>{t.orderChat.liveSyncNote}</span>
              </div>
            </aside>

            {/* Right Column: Waiting Screen / Live Chat / Read-Only Completed Chat */}
            <section className="liquid-card flex min-h-[460px] min-w-0 flex-col overflow-hidden rounded-3xl sm:min-h-[540px] lg:col-span-8">
              {/* Chat Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle bg-elevated/50 px-5 py-4">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-xl border',
                      order.status === 'ACCEPTED'
                        ? 'border-accent-border bg-accent text-accent-fg shadow-sm'
                        : order.status === 'COMPLETED'
                          ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400'
                          : 'border-line-strong bg-surface text-ink-muted'
                    )}
                  >
                    {order.status === 'PENDING' ? (
                      <Lock className="h-4 w-4" strokeWidth={1.9} />
                    ) : order.status === 'COMPLETED' ? (
                      <CheckCircle2 className="h-5 w-5" strokeWidth={1.9} />
                    ) : (
                      <MessageSquare className="h-4 w-4" strokeWidth={1.9} />
                    )}
                  </span>

                  <div>
                    <h1 className="text-sm font-semibold tracking-tight text-ink-primary">
                      {t.orderChat.chatHeaderTitle}
                    </h1>
                    <p className="text-[11px] text-ink-secondary">
                      {order.assignedTo?.name
                        ? `${t.orderChat.chatWithSeller} ${order.assignedTo.name}`
                        : t.orderChat.awaitingSeller}
                    </p>
                  </div>
                </div>

                <OrderStatusBadge status={order.status} t={t} />
              </div>

              {/* Status === PENDING: Locked Waiting Screen */}
              {order.status === 'PENDING' ? (
                <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
                  <div className="relative flex h-20 w-20 items-center justify-center">
                    <span className="absolute inset-0 animate-ping rounded-full bg-accent/20" />
                    <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent shadow-lg">
                      <Clock className="h-7 w-7" strokeWidth={1.8} />
                    </span>
                  </div>

                  <span className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-elevated px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary">
                    <Lock className="h-3 w-3 text-accent" strokeWidth={2} />
                    <span>{t.orderChat.pendingLockedBadge}</span>
                  </span>

                  <h2 className="mt-4 text-lg font-semibold tracking-tight text-ink-primary sm:text-xl">
                    {t.orderChat.pendingTitle}
                  </h2>

                  <p className="mt-2.5 max-w-md text-xs leading-relaxed text-ink-secondary sm:text-sm">
                    {t.orderChat.pendingMessage}
                  </p>
                </div>
              ) : (
                <>
                  {/* Completed / Cancelled Read-Only Banner */}
                  {order.status === 'COMPLETED' && (
                    <div className="flex items-center gap-2.5 border-b border-emerald-500/25 bg-emerald-500/10 px-5 py-3 text-xs font-medium text-emerald-300">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-emerald-400"
                        strokeWidth={2}
                      />
                      <span>{t.orderChat.completedBanner}</span>
                    </div>
                  )}

                  {order.status === 'CANCELLED' && (
                    <div className="flex items-center gap-2.5 border-b border-rose-500/25 bg-rose-500/10 px-5 py-3 text-xs font-medium text-rose-300">
                      <XCircle
                        className="h-4 w-4 shrink-0 text-rose-400"
                        strokeWidth={2}
                      />
                      <span>{t.orderChat.cancelledBanner}</span>
                    </div>
                  )}

                  {/* Message Stream */}
                  <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-5">
                    {messages.length === 0 ? (
                      <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent">
                          <MessageSquare className="h-5 w-5" strokeWidth={1.8} />
                        </div>
                        <h3 className="mt-3 text-sm font-semibold text-ink-primary">
                          {t.orderChat.emptyChatTitle}
                        </h3>
                        <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-secondary">
                          {t.orderChat.emptyChatBody}
                        </p>
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isClientMsg = msg.senderRole === 'CLIENT';
                        return (
                          <div
                            key={msg.id}
                            className={cn(
                              'flex flex-col',
                              isClientMsg ? 'items-end' : 'items-start'
                            )}
                          >
                            <div className="mb-1 flex items-center gap-2 px-1 text-[10px] text-ink-muted">
                              <span className="font-semibold text-ink-secondary">
                                {isClientMsg
                                  ? t.orderChat.roleClient
                                  : msg.senderName || t.orderChat.roleSeller}
                              </span>
                              <span className="num-tabular">
                                {formatMessageTime(msg.createdAt, locale)}
                              </span>
                            </div>

                            <div
                              className={cn(
                                'max-w-[82%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm sm:max-w-[75%] sm:text-[13px]',
                                isClientMsg
                                  ? 'rounded-ee-sm bg-accent text-accent-fg'
                                  : 'rounded-es-sm border border-line-strong bg-elevated text-ink-primary'
                              )}
                            >
                              {msg.content && <div>{msg.content}</div>}
                              <ChatAttachmentView
                                attachmentData={msg.attachmentData}
                                attachmentName={msg.attachmentName}
                                attachmentType={msg.attachmentType}
                                isAccentBubble={isClientMsg}
                                viewPdfLabel={t.orderChat.viewPdf}
                                fullImageAlt={t.orderChat.fullImageAlt}
                                closeLabel={t.orderChat.closePreview}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Message Composer (ONLY active when status === ACCEPTED) */}
                  {order.status === 'ACCEPTED' && (
                    <div className="border-t border-line-subtle bg-elevated/50 p-4">
                      {sendError && (
                        <div
                          role="alert"
                          className="mb-2.5 flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-3 py-2 text-[11px] text-accent"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                          <span>{sendError}</span>
                        </div>
                      )}

                      {attachment && (
                        <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-accent-border bg-accent-soft px-3 py-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            {attachment.attachmentType === 'pdf' ? (
                              <FileText className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.9} />
                            ) : (
                              <ImageIcon className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.9} />
                            )}
                            <span className="truncate font-medium text-ink-primary">
                              {attachment.attachmentName}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setAttachment(null)}
                            aria-label={t.orderChat.removeAttachment}
                            className="focus-ring rounded-lg p-1 text-ink-secondary hover:text-ink-primary"
                          >
                            <X className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                        </div>
                      )}

                      <form
                        onSubmit={handleSendMessage}
                        className="flex items-center gap-2"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,application/pdf"
                          onChange={handleSelectFile}
                          className="sr-only"
                        />
                        <button
                          type="button"
                          disabled={sending || preparingFile}
                          onClick={() => fileInputRef.current?.click()}
                          aria-label={t.orderChat.attachLabel}
                          title={t.orderChat.attachLabel}
                          className="focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line-subtle bg-surface/90 text-ink-secondary transition-colors hover:border-accent-border hover:text-accent disabled:opacity-50"
                        >
                          {preparingFile ? (
                            <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={2} />
                          ) : (
                            <Paperclip className="h-4 w-4" strokeWidth={1.85} />
                          )}
                        </button>

                        <input
                          type="text"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          placeholder={t.orderChat.messagePlaceholder}
                          disabled={sending}
                          maxLength={2000}
                          className="focus-ring h-11 min-w-0 flex-1 rounded-xl border border-line-subtle bg-surface/90 px-4 text-xs text-ink-primary placeholder:text-ink-muted"
                        />
                        <button
                          type="submit"
                          disabled={sending || (!draft.trim() && !attachment)}
                          className="focus-ring inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-accent-fg shadow-sm transition-all duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
                        >
                          {sending ? (
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              strokeWidth={2}
                            />
                          ) : (
                            <Send
                              className={cn('h-4 w-4', isRtl && 'rotate-180')}
                              strokeWidth={1.9}
                            />
                          )}
                          <span className="hidden sm:inline">
                            {sending ? t.orderChat.sending : t.orderChat.send}
                          </span>
                        </button>
                      </form>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default function OrderChatClient({ orderId }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ClientAuthProvider>
          <OrderChatWorkspace orderId={orderId} />
        </ClientAuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
