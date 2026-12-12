'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, MessageSquare, X, ArrowUpRight, Paperclip } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function NotificationBell({
  scope = 'client', // 'client' | 'seller'
  enabled = true,
  onSelectOrder,
  labels = {},
}) {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const containerRef = useRef(null);
  const seenMsgIdsRef = useRef(new Set());
  const initializedRef = useRef(false);

  const text = {
    notifications: labels.notifications || 'Notifications',
    noUnread: labels.noUnread || 'No unread messages',
    newMessageToast: labels.newMessageToast || 'New message on Order',
    openChat: labels.openChat || 'Open Chat',
  };

  const pollUnread = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await fetch('/api/notifications/unread', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();

      const nextCount = Number(data?.unreadCount || 0);
      const nextItems = Array.isArray(data?.items) ? data.items : [];

      setUnreadCount(nextCount);
      setItems(nextItems);

      if (!initializedRef.current) {
        for (const msg of nextItems) {
          if (msg?.id) seenMsgIdsRef.current.add(msg.id);
        }
        initializedRef.current = true;
        return;
      }

      // Trigger subtle in-app toast when a genuinely new unread message arrives
      const freshMsg = nextItems.find(
        (msg) => msg?.id && !seenMsgIdsRef.current.has(msg.id)
      );
      for (const msg of nextItems) {
        if (msg?.id) seenMsgIdsRef.current.add(msg.id);
      }

      if (freshMsg) {
        setToast(freshMsg);
      }
    } catch {
      // Ignore transient polling failures
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setUnreadCount(0);
      setItems([]);
      setToast(null);
      initializedRef.current = false;
      seenMsgIdsRef.current.clear();
      return;
    }

    pollUnread();
    const timer = window.setInterval(pollUnread, 5000);

    const handleImmediateSync = () => {
      pollUnread();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        pollUnread();
      }
    };

    window.addEventListener('star-notifications-sync', handleImmediateSync);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('star-notifications-sync', handleImmediateSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, pollUnread]);

  // Auto-dismiss toast after 7 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 7000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (
        open &&
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (!enabled) return null;

  const handleNavigateToOrder = (orderId) => {
    setOpen(false);
    setToast(null);
    if (onSelectOrder) {
      onSelectOrder(orderId);
    } else {
      router.push(`/orders/${orderId}`);
    }
  };

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={`${text.notifications}${unreadCount > 0 ? ` (${unreadCount})` : ''}`}
          title={text.notifications}
          className={cn(
            'focus-ring relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-all duration-200 sm:min-h-[40px] sm:min-w-[40px]',
            unreadCount > 0
              ? 'border-accent-border bg-accent-soft text-accent'
              : 'border-line-subtle bg-elevated/60 text-ink-secondary hover:border-line-strong hover:text-ink-primary'
          )}
        >
          <Bell className="h-4 w-4" strokeWidth={1.85} />
          {unreadCount > 0 && (
            <span className="num-tabular absolute -end-1 -top-1 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-fg shadow-sm">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="liquid-glass-strong absolute end-0 z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-line-strong shadow-2xl sm:w-80">
            <div className="flex items-center justify-between border-b border-line-subtle bg-elevated/60 px-4 py-3">
              <span className="text-xs font-semibold text-ink-primary">
                {text.notifications}
              </span>
              {unreadCount > 0 && (
                <span className="num-tabular rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-fg">
                  {unreadCount}
                </span>
              )}
            </div>

            {items.length === 0 ? (
              <div className="px-4 py-7 text-center text-xs text-ink-muted">
                {text.noUnread}
              </div>
            ) : (
              <ul className="max-h-72 divide-y divide-line-subtle overflow-y-auto">
                {items.map((msg) => (
                  <li key={msg.id}>
                    <button
                      type="button"
                      onClick={() => handleNavigateToOrder(msg.orderId)}
                      className="focus-ring flex w-full items-start justify-between gap-2.5 px-4 py-3 text-start transition-colors hover:bg-elevated/80"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-ink-primary">
                            {msg.senderName}
                          </span>
                          <span className="num-tabular font-mono text-[10px] text-accent">
                            #{msg.orderId.slice(-6).toUpperCase()}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-ink-secondary">
                          {msg.content ||
                            (msg.attachmentName
                              ? `[File] ${msg.attachmentName}`
                              : 'Sent an attachment')}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                        strokeWidth={2}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Subtle Floating In-App Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="liquid-glass-strong fixed bottom-4 end-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm items-start gap-3 rounded-2xl border border-accent-border p-4 shadow-2xl"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-fg shadow-sm">
            {toast.attachmentType ? (
              <Paperclip className="h-4 w-4" strokeWidth={1.9} />
            ) : (
              <MessageSquare className="h-4 w-4" strokeWidth={1.9} />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink-primary">
              {text.newMessageToast} #{toast.orderId.slice(-6).toUpperCase()}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-ink-secondary">
              {toast.senderName}:{' '}
              {toast.content || toast.attachmentName || 'Attachment'}
            </p>
            <button
              type="button"
              onClick={() => handleNavigateToOrder(toast.orderId)}
              className="focus-ring mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline"
            >
              <span>{text.openChat}</span>
              <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="focus-ring rounded-lg p-1 text-ink-muted hover:text-ink-primary"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.9} />
          </button>
        </div>
      )}
    </>
  );
}
