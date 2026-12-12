'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileDown,
  Loader2,
  MessageSquare,
  Phone,
  RefreshCw,
  Send,
  UserCheck,
  X,
  XCircle,
  Paperclip,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import ChatAttachmentView from '@/components/ui/ChatAttachmentView';
import { prepareChatAttachment } from '@/lib/chatAttachments';
import { cn, formatPrice } from '@/lib/utils';

function formatRelativeTime(isoDate) {
  try {
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return '';
  }
}

function formatClockTime(isoDate) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return '';
  }
}

function StatusPill({ status }) {
  if (status === 'PENDING') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
        <Clock className="h-3 w-3" strokeWidth={2} />
        <span>Pending</span>
      </span>
    );
  }
  if (status === 'ACCEPTED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-400">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-400" />
        <span>Active Chat</span>
      </span>
    );
  }
  if (status === 'COMPLETED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        <span>Order Completed</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-rose-400">
      <XCircle className="h-3 w-3" strokeWidth={2} />
      <span>{status}</span>
    </span>
  );
}

export default function SellerOrdersManager({
  currentUser,
  currency = 'DZD',
  onPendingCountChange,
  externalSelectedOrderId = null,
  onClearExternalOrder,
}) {
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [filter, setFilter] = useState('PENDING'); // 'PENDING' | 'ACCEPTED' | 'COMPLETED' | 'ALL'
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  // Active order chat state
  const [chatOrder, setChatOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingChat, setLoadingChat] = useState(false);

  // Actions
  const [acceptingId, setAcceptingId] = useState(null);
  const [completing, setCompleting] = useState(false);
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [preparingFile, setPreparingFile] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const prevMsgCountRef = useRef(0);

  useEffect(() => {
    if (externalSelectedOrderId) {
      setFilter('ALL');
      setSelectedOrderId(externalSelectedOrderId);
      onClearExternalOrder?.();
    }
  }, [externalSelectedOrderId, onClearExternalOrder]);

  const flashNotice = (text) => {
    setNoticeMsg(text);
    window.setTimeout(() => setNoticeMsg(''), 3500);
  };

  const fetchOrders = useCallback(
    async (isInitial = false) => {
      try {
        const res = await fetch('/api/orders', {
          credentials: 'include',
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) {
          setOrders(data);
          const pendingCount = data.filter((o) => o.status === 'PENDING').length;
          onPendingCountChange?.(pendingCount);
        }
      } catch {
        // Keep current list on transient polling errors
      } finally {
        if (isInitial) setLoadingOrders(false);
      }
    },
    [onPendingCountChange]
  );

  // Poll incoming orders every 5 seconds
  useEffect(() => {
    let active = true;
    fetchOrders(true);

    const intervalId = window.setInterval(() => {
      if (active) {
        fetchOrders(false);
      }
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [fetchOrders]);

  const fetchSelectedChat = useCallback(
    async (orderId, isInitial = false) => {
      if (!orderId) return;
      if (isInitial) setLoadingChat(true);
      try {
        const res = await fetch(
          `/api/orders/${orderId}/messages?viewer=seller`,
          { credentials: 'include', cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data?.order) setChatOrder(data.order);
        if (Array.isArray(data?.messages)) setMessages(data.messages);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('star-notifications-sync'));
        }
      } catch {
        // Ignore transient errors
      } finally {
        if (isInitial) setLoadingChat(false);
      }
    },
    []
  );

  // Poll active order chat messages every 3 seconds when an order is selected
  useEffect(() => {
    if (!selectedOrderId) {
      setChatOrder(null);
      setMessages([]);
      prevMsgCountRef.current = 0;
      return;
    }

    let active = true;
    prevMsgCountRef.current = 0;
    fetchSelectedChat(selectedOrderId, true);

    const intervalId = window.setInterval(() => {
      if (active) {
        fetchSelectedChat(selectedOrderId, false);
      }
    }, 3000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [selectedOrderId, fetchSelectedChat]);

  // Auto-scroll chat when new messages arrive
  useEffect(() => {
    if (messages.length > prevMsgCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length]);

  const counts = useMemo(() => {
    let pending = 0;
    let accepted = 0;
    let completed = 0;
    for (const o of orders) {
      if (o.status === 'PENDING') pending += 1;
      else if (o.status === 'ACCEPTED') accepted += 1;
      else if (o.status === 'COMPLETED') completed += 1;
    }
    return { pending, accepted, completed, all: orders.length };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (filter === 'ALL') return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const handleAcceptOrder = async (orderId) => {
    setErrorMsg('');
    setAcceptingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/accept`, {
        method: 'POST',
        credentials: 'include',
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload?.error || 'Unable to accept order.');
      }

      flashNotice(`Order #${orderId.slice(-8).toUpperCase()} accepted. Live chat is now open.`);
      setFilter('ACCEPTED');
      setSelectedOrderId(orderId);
      setChatOrder(payload);
      setMessages(Array.isArray(payload.messages) ? payload.messages : []);
      fetchOrders(false);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to accept order.');
      fetchOrders(false);
    } finally {
      setAcceptingId(null);
    }
  };

  const handleCompleteOrder = async () => {
    if (!chatOrder?.id || completing) return;
    setErrorMsg('');
    setCompleting(true);
    try {
      const res = await fetch(`/api/orders/${chatOrder.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'COMPLETED' }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to complete order.');
      }

      setChatOrder(payload);
      flashNotice(`Order #${chatOrder.id.slice(-8).toUpperCase()} marked as completed.`);
      fetchOrders(false);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not complete order.');
    } finally {
      setCompleting(false);
    }
  };

  const handleSelectFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setPreparingFile(true);
    try {
      const prepared = await prepareChatAttachment(file);
      setAttachment(prepared);
    } catch (err) {
      setErrorMsg(err?.message || 'Unsupported attachment');
    } finally {
      setPreparingFile(false);
    }
  };

  const handleSendSellerMessage = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (
      (!content && !attachment) ||
      !chatOrder?.id ||
      sending ||
      chatOrder.status !== 'ACCEPTED'
    ) {
      return;
    }

    setErrorMsg('');
    setSending(true);
    try {
      const res = await fetch(`/api/orders/${chatOrder.id}/messages`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          senderRole: 'SELLER',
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
        throw new Error(payload?.error || 'Failed to send message.');
      }

      setDraft('');
      setAttachment(null);
      setMessages((prev) =>
        prev.some((m) => m.id === payload.id) ? prev : [...prev, payload]
      );
      fetchSelectedChat(chatOrder.id, false);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const hasMessagesAccess =
    currentUser?.role === 'OWNER' || currentUser?.canHandleMessages === true;

  const canChatInSelected =
    hasMessagesAccess &&
    chatOrder?.status === 'ACCEPTED' &&
    (!chatOrder.assignedToId ||
      chatOrder.assignedToId === currentUser?.id ||
      currentUser?.role === 'OWNER');

  if (!hasMessagesAccess) {
    return null;
  }

  return (
    <div className="space-y-5">
      {/* Status Alerts */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-line-strong bg-elevated px-4 py-3 text-xs text-ink-primary"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.8} />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="text-ink-muted hover:text-ink-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {noticeMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-4 py-2.5 text-xs font-medium text-ink-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} />
          <span>{noticeMsg}</span>
        </div>
      )}

      {/* Filter Bar + Live Polling Indicator */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="w-full overflow-x-auto no-scrollbar sm:w-auto">
          <div className="liquid-glass inline-flex min-w-max items-center gap-1 rounded-2xl p-1.5">
            {[
              { key: 'PENDING', label: 'Incoming', count: counts.pending },
              { key: 'ACCEPTED', label: 'Active Chats', count: counts.accepted },
              { key: 'COMPLETED', label: 'Completed', count: counts.completed },
              { key: 'ALL', label: 'All Orders', count: counts.all },
            ].map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    'focus-ring inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-all duration-200 sm:min-h-[34px]',
                    active
                      ? 'bg-accent text-accent-fg shadow-sm'
                      : 'text-ink-secondary hover:bg-elevated hover:text-ink-primary'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'num-tabular inline-flex h-4 min-w-[1.1rem] items-center justify-center rounded-full px-1 text-[10px] font-semibold',
                      active
                        ? 'bg-navy text-[#F8F7F4]'
                        : tab.key === 'PENDING' && tab.count > 0
                          ? 'bg-accent text-accent-fg'
                          : 'bg-elevated text-ink-muted'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line-subtle bg-elevated/60 px-3 py-1.5 text-[11px] text-ink-secondary">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
            <span>Auto-sync 5s</span>
          </span>

          <button
            type="button"
            onClick={() => fetchOrders(false)}
            className="focus-ring liquid-glass inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary sm:min-h-[34px]"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Split-Pane: Orders Queue + Live Seller Chat */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Orders List */}
        <div
          className={cn(
            'min-w-0 space-y-3 lg:col-span-5',
            selectedOrderId ? 'hidden lg:block' : 'block'
          )}
        >
          {loadingOrders ? (
            <div className="liquid-card flex min-h-[340px] items-center justify-center rounded-3xl">
              <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
                <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={2} />
                <span>Loading orders queue...</span>
              </div>
            </div>
          ) : visibleOrders.length === 0 ? (
            <div className="liquid-card flex min-h-[340px] flex-col items-center justify-center rounded-3xl p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line-strong bg-elevated text-ink-muted">
                <MessageSquare className="h-5 w-5" strokeWidth={1.8} />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink-primary">
                No {filter === 'ALL' ? '' : filter.toLowerCase()} orders right now
              </h3>
              <p className="mt-1.5 max-w-xs text-xs text-ink-secondary">
                New client orders appear here automatically every 5 seconds.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleOrders.map((order) => {
                const isSelected = selectedOrderId === order.id;
                const isAccepting = acceptingId === order.id;
                const lastMessage = order.messages?.[0];
                const itemCount = (order.items || []).reduce(
                  (sum, it) => sum + Number(it.quantity || 0),
                  0
                );

                return (
                  <div
                    key={order.id}
                    className={cn(
                      'liquid-card rounded-2xl p-4 transition-all duration-200',
                      isSelected && 'border-accent-border ring-1 ring-accent-border'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className="focus-ring min-w-0 flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="num-tabular font-mono text-xs font-semibold text-ink-primary">
                            #{order.id.slice(-8).toUpperCase()}
                          </span>
                          <StatusPill status={order.status} />
                          <span className="text-[10px] text-ink-muted">
                            {formatRelativeTime(order.createdAt)}
                          </span>
                        </div>

                        <p className="mt-2 truncate text-sm font-semibold text-ink-primary">
                          {order.customerName}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-secondary">
                          <span className="num-tabular inline-flex items-center gap-1">
                            <Phone className="h-3 w-3 text-ink-muted" strokeWidth={1.8} />
                            {order.customerPhone}
                          </span>
                          <span className="num-tabular">
                            {itemCount} {itemCount === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                      </button>

                      <div className="shrink-0 text-right">
                        <span className="num-tabular block text-sm font-bold text-accent">
                          {formatPrice(order.totalAmount, currency)}
                        </span>
                        {order.assignedTo?.name && (
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-ink-muted">
                            <UserCheck className="h-3 w-3 text-accent" strokeWidth={1.8} />
                            {order.assignedTo.name}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Items preview */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(order.items || []).slice(0, 3).map((item) => (
                        <span
                          key={item.id}
                          className="rounded-lg border border-line-subtle bg-elevated/70 px-2 py-0.5 text-[11px] text-ink-secondary"
                        >
                          {item.product?.nameEn || 'Product'} x{item.quantity}
                        </span>
                      ))}
                      {(order.items || []).length > 3 && (
                        <span className="rounded-lg border border-line-subtle bg-elevated/70 px-2 py-0.5 text-[11px] text-ink-muted">
                          +{order.items.length - 3} more
                        </span>
                      )}
                    </div>

                    {lastMessage && order.status !== 'PENDING' && (
                      <p className="mt-2.5 truncate rounded-lg border border-line-subtle bg-surface/70 px-2.5 py-1.5 text-[11px] text-ink-secondary">
                        <strong className="font-semibold text-ink-primary">
                          {lastMessage.senderRole === 'SELLER' ? 'Seller' : 'Client'}:
                        </strong>{' '}
                        {lastMessage.content}
                      </p>
                    )}

                    {/* Action Row */}
                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line-subtle pt-3">
                      {order.status === 'PENDING' ? (
                        <button
                          type="button"
                          disabled={Boolean(acceptingId)}
                          onClick={() => handleAcceptOrder(order.id)}
                          className="focus-ring inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-fg shadow-sm transition-all duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isAccepting ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                              <span>Accepting Order...</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                              <span>Accept Order</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(order.id)}
                          className={cn(
                            'focus-ring inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors duration-200',
                            isSelected
                              ? 'border border-accent-border bg-accent-soft text-accent'
                              : 'border border-line-strong bg-elevated text-ink-primary hover:border-accent-border hover:text-accent'
                          )}
                        >
                          <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.9} />
                          <span>
                            {order.status === 'ACCEPTED'
                              ? 'Open Live Chat'
                              : 'View Chat History'}
                          </span>
                          {order._count?.messages > 0 && (
                            <span className="num-tabular rounded-full bg-surface px-1.5 py-0.5 text-[10px]">
                              {order._count.messages}
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Seller Chat Workspace */}
        <div
          className={cn(
            'min-w-0 lg:col-span-7',
            selectedOrderId ? 'block' : 'hidden lg:block'
          )}
        >
          {!selectedOrderId ? (
            <div className="liquid-card flex min-h-[540px] flex-col items-center justify-center rounded-3xl p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line-strong bg-elevated text-accent">
                <MessageSquare className="h-6 w-6" strokeWidth={1.8} />
              </div>
              <h3 className="mt-4 text-base font-semibold text-ink-primary">
                Select an order or accept an incoming request
              </h3>
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-ink-secondary">
                Accept any incoming PENDING order to claim it atomically and open
                a real-time chat with the client.
              </p>
            </div>
          ) : loadingChat && !chatOrder ? (
            <div className="liquid-card flex min-h-[540px] items-center justify-center rounded-3xl">
              <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
                <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={2} />
                <span>Loading order conversation...</span>
              </div>
            </div>
          ) : chatOrder ? (
            <div className="liquid-card flex min-h-[580px] flex-col overflow-hidden rounded-3xl">
              {/* Seller Chat Header */}
              <div className="border-b border-line-subtle bg-elevated/60 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(null)}
                      aria-label="Back to orders list"
                      className="focus-ring flex h-8 w-8 items-center justify-center rounded-lg border border-line-subtle bg-surface text-ink-secondary hover:text-ink-primary lg:hidden"
                    >
                      <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
                    </button>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-ink-primary">
                          {chatOrder.customerName}
                        </h3>
                        <span className="num-tabular font-mono text-[11px] text-ink-muted">
                          #{chatOrder.id.slice(-8).toUpperCase()}
                        </span>
                        <StatusPill status={chatOrder.status} />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-secondary">
                        {chatOrder.customerPhone && (
                          <span className="num-tabular inline-flex items-center gap-1">
                            <Phone className="h-3 w-3 text-accent" strokeWidth={1.8} />
                            {chatOrder.customerPhone}
                          </span>
                        )}
                        <span className="num-tabular font-semibold text-accent">
                          {formatPrice(chatOrder.totalAmount, currency)}
                        </span>
                        {chatOrder.assignedTo?.name && (
                          <span className="inline-flex items-center gap-1">
                            <UserCheck className="h-3 w-3 text-accent" strokeWidth={1.8} />
                            Assigned: {chatOrder.assignedTo.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Header Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/orders/${chatOrder.id}`}
                      target="_blank"
                      title="Open client order page"
                      className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-line-subtle bg-surface px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary"
                    >
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
                      <span className="hidden sm:inline">Client View</span>
                    </Link>

                    <a
                      href={`/api/orders/${chatOrder.id}/receipt?download=1`}
                      target="_blank"
                      rel="noreferrer"
                      title="Download PDF Receipt"
                      className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-line-subtle bg-surface px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary"
                    >
                      <FileDown className="h-3.5 w-3.5" strokeWidth={1.8} />
                      <span className="hidden sm:inline">PDF</span>
                    </a>

                    {chatOrder.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={Boolean(acceptingId)}
                        onClick={() => handleAcceptOrder(chatOrder.id)}
                        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>Accept Order</span>
                      </button>
                    )}

                    {chatOrder.status === 'ACCEPTED' && canChatInSelected && (
                      <button
                        type="button"
                        disabled={completing}
                        onClick={handleCompleteOrder}
                        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-400 transition-colors hover:bg-emerald-500/25 disabled:opacity-60"
                      >
                        {completing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                        )}
                        <span>Complete Order</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Compact Order Items Strip */}
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line-subtle pt-3">
                  {(chatOrder.items || []).map((item) => (
                    <span
                      key={item.id}
                      className="num-tabular inline-flex items-center gap-1.5 rounded-lg border border-line-subtle bg-surface/80 px-2.5 py-1 text-[11px] text-ink-primary"
                    >
                      <span>{item.product?.nameEn || 'Product'}</span>
                      <span className="text-ink-muted">x{item.quantity}</span>
                      <span className="font-semibold text-accent">
                        {formatPrice(item.price * item.quantity, currency)}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Chat Body */}
              {chatOrder.status === 'PENDING' ? (
                <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent">
                    <Clock className="h-6 w-6" strokeWidth={1.8} />
                  </div>
                  <h4 className="mt-4 text-sm font-semibold text-ink-primary">
                    Pending Acceptance
                  </h4>
                  <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-secondary">
                    Click &ldquo;Accept Order&rdquo; to claim this order and unlock
                    the live chat for both you and {chatOrder.customerName}.
                  </p>
                </div>
              ) : (
                <>
                  {chatOrder.status === 'COMPLETED' && (
                    <div className="flex items-center gap-2 border-b border-emerald-500/25 bg-emerald-500/10 px-5 py-2.5 text-xs font-medium text-emerald-300">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-emerald-400"
                        strokeWidth={2}
                      />
                      <span>Order Completed — chat is now closed and read-only.</span>
                    </div>
                  )}

                  {chatOrder.status === 'ACCEPTED' && !canChatInSelected && (
                    <div className="flex items-center gap-2 border-b border-line-subtle bg-elevated/70 px-5 py-2.5 text-xs text-ink-secondary">
                      <AlertCircle className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.8} />
                      <span>
                        Assigned to {chatOrder.assignedTo?.name || 'another seller'} (view-only).
                      </span>
                    </div>
                  )}

                  <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-5">
                    {messages.length === 0 ? (
                      <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent">
                          <MessageSquare className="h-5 w-5" strokeWidth={1.8} />
                        </div>
                        <p className="mt-3 text-xs font-medium text-ink-primary">
                          No messages yet
                        </p>
                        <p className="mt-1 max-w-xs text-[11px] text-ink-secondary">
                          Greet {chatOrder.customerName} and share delivery or
                          activation instructions here.
                        </p>
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isSellerMsg = msg.senderRole === 'SELLER';
                        return (
                          <div
                            key={msg.id}
                            className={cn(
                              'flex flex-col',
                              isSellerMsg ? 'items-end' : 'items-start'
                            )}
                          >
                            <div className="mb-1 flex items-center gap-2 px-1 text-[10px] text-ink-muted">
                              <span className="font-semibold text-ink-secondary">
                                {isSellerMsg
                                  ? `${msg.senderName || 'Seller'} (Seller)`
                                  : `${msg.senderName || 'Client'} (Client)`}
                              </span>
                              <span className="num-tabular">
                                {formatClockTime(msg.createdAt)}
                              </span>
                            </div>

                            <div
                              className={cn(
                                'max-w-[82%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm sm:max-w-[75%] sm:text-[13px]',
                                isSellerMsg
                                  ? 'rounded-ee-sm bg-accent text-accent-fg'
                                  : 'rounded-es-sm border border-line-strong bg-elevated text-ink-primary'
                              )}
                            >
                              {msg.content && <div>{msg.content}</div>}
                              <ChatAttachmentView
                                attachmentData={msg.attachmentData}
                                attachmentName={msg.attachmentName}
                                attachmentType={msg.attachmentType}
                                isAccentBubble={isSellerMsg}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Seller Message Composer */}
                  {chatOrder.status === 'ACCEPTED' && canChatInSelected && (
                    <div className="border-t border-line-subtle bg-elevated/50 p-4">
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
                            aria-label="Remove attachment"
                            className="focus-ring rounded-lg p-1 text-ink-secondary hover:text-ink-primary"
                          >
                            <X className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                        </div>
                      )}

                      <form
                        onSubmit={handleSendSellerMessage}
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
                          aria-label="Attach Image or PDF (max 3MB)"
                          title="Attach Image or PDF (max 3MB)"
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
                          placeholder={`Reply to ${chatOrder.customerName}...`}
                          disabled={sending}
                          maxLength={2000}
                          className="focus-ring h-11 min-w-0 flex-1 rounded-xl border border-line-subtle bg-surface/90 px-4 text-xs text-ink-primary placeholder:text-ink-muted"
                        />
                        <button
                          type="submit"
                          disabled={sending || (!draft.trim() && !attachment)}
                          className="focus-ring inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
                        >
                          {sending ? (
                            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                          ) : (
                            <Send className="h-4 w-4" strokeWidth={1.9} />
                          )}
                          <span className="hidden sm:inline">Send</span>
                        </button>
                      </form>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
