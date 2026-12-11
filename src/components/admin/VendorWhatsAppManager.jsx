'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  MessageSquare,
  Plus,
  Trash2,
  Loader2,
  Check,
  AlertCircle,
  AlertTriangle,
  Phone,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/** Client-side mirror of the server normalizer for instant feedback. */
function normalizePhone(raw) {
  let value = String(raw || '').trim().replace(/[\s\-().]/g, '');
  if (value.startsWith('00')) value = `+${value.slice(2)}`;
  if (value && !value.startsWith('+')) value = `+${value}`;
  return /^\+[1-9]\d{6,14}$/.test(value) ? value : '';
}

export default function VendorWhatsAppManager({ canManage = false }) {
  const [recipients, setRecipients] = useState([]);
  const [apiConfigured, setApiConfigured] = useState(true);
  const [apiProblems, setApiProblems] = useState([]);
  const [maxRecipients, setMaxRecipients] = useState(20);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const [labelInput, setLabelInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text }

  const showFeedback = useCallback((type, text) => {
    setFeedback({ type, text });
    if (type === 'success') {
      window.setTimeout(() => {
        setFeedback((current) => (current?.text === text ? null : current));
      }, 3500);
    }
  }, []);

  const applyPayload = (payload) => {
    setRecipients(Array.isArray(payload?.recipients) ? payload.recipients : []);
    setApiConfigured(Boolean(payload?.apiConfigured));
    setApiProblems(Array.isArray(payload?.apiProblems) ? payload.apiProblems : []);
    if (payload?.maxRecipients) setMaxRecipients(payload.maxRecipients);
  };

  const loadRecipients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/whatsapp', { cache: 'no-store' });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Failed to load WhatsApp numbers.');
      applyPayload(payload);
    } catch (err) {
      showFeedback('error', err?.message || 'Failed to load WhatsApp numbers.');
    } finally {
      setLoading(false);
    }
  }, [showFeedback]);

  useEffect(() => {
    loadRecipients();
  }, [loadRecipients]);

  const persist = async (nextList, successText) => {
    const res = await fetch('/api/settings/whatsapp', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipients: nextList }),
    });
    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload?.error || 'Failed to save WhatsApp numbers.');
    }
    applyPayload(payload);
    showFeedback('success', successText);
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    setFeedback(null);

    const phone = normalizePhone(phoneInput);
    if (!phone) {
      showFeedback(
        'error',
        'Enter a valid international number with country code, e.g. +213 555 12 34 56.'
      );
      return;
    }
    if (recipients.some((r) => r.phone === phone)) {
      showFeedback('error', `${phone} is already in the list.`);
      return;
    }
    if (recipients.length >= maxRecipients) {
      showFeedback('error', `A maximum of ${maxRecipients} numbers is allowed.`);
      return;
    }

    setSaving(true);
    try {
      await persist(
        [...recipients, { label: labelInput.trim(), phone }],
        'Saved successfully'
      );
      setLabelInput('');
      setPhoneInput('');
    } catch (err) {
      showFeedback('error', err?.message || 'Failed to save WhatsApp number.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (recipient) => {
    setFeedback(null);
    setRemovingId(recipient.id);
    try {
      await persist(
        recipients.filter((r) => r.id !== recipient.id),
        `Removed ${recipient.label || recipient.phone}`
      );
    } catch (err) {
      showFeedback('error', err?.message || 'Failed to remove WhatsApp number.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section className="liquid-glass space-y-4 rounded-2xl p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
          <MessageSquare className="h-4 w-4" strokeWidth={1.8} />
        </span>
        <div className="flex-1">
          <h3 className="text-xs font-semibold text-ink-primary">
            Vendor WhatsApp Order Destination
          </h3>
          <p className="text-[11px] text-ink-secondary">
            Every new order and its PDF receipt ticket is sent automatically to
            all numbers below.
          </p>
        </div>
        <span className="num-tabular rounded-full border border-line-subtle bg-elevated px-2.5 py-0.5 text-[11px] text-ink-muted">
          {recipients.length}/{maxRecipients}
        </span>
      </div>

      {!loading && !apiConfigured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-line-strong bg-elevated px-3.5 py-2.5 text-[11px] text-ink-secondary">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.8} />
          <span>
            Numbers are saved, but Green-API is not configured on the server, so
            orders will not be delivered yet: {apiProblems.join('; ')}.
          </span>
        </div>
      )}

      {/* Saved numbers list */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-12 rounded-xl skeleton-shimmer" />
          ))}
        </div>
      ) : recipients.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong px-4 py-5 text-center text-xs text-ink-muted">
          No WhatsApp numbers saved yet. Orders will not be sent anywhere until you
          add at least one.
        </div>
      ) : (
        <ul className="space-y-2">
          {recipients.map((recipient) => (
            <li
              key={recipient.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-line-subtle bg-surface/80 px-3.5 py-2.5 transition-colors duration-200 hover:border-line-strong"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Phone className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.8} />
                <div className="min-w-0">
                  <span className="num-tabular block truncate text-xs font-semibold text-ink-primary">
                    {recipient.phone}
                  </span>
                  <span className="block truncate text-[11px] text-ink-muted">
                    {recipient.label || 'No label'}
                  </span>
                </div>
              </div>

              {canManage && (
                <button
                  type="button"
                  onClick={() => handleRemove(recipient)}
                  disabled={removingId !== null || saving}
                  aria-label={`Remove ${recipient.label || recipient.phone}`}
                  className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-subtle bg-elevated/70 px-2.5 text-[11px] font-medium text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary disabled:opacity-50"
                >
                  {removingId === recipient.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.8} />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                  )}
                  <span>Remove</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Add number form */}
      {canManage && (
        <form
          onSubmit={handleAdd}
          className="flex flex-col gap-2 border-t border-line-subtle pt-4 sm:flex-row"
        >
          <input
            type="text"
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            maxLength={40}
            placeholder="Label (optional), e.g. Sales 1"
            aria-label="WhatsApp number label"
            className="focus-ring h-9 rounded-xl border border-line-subtle bg-elevated/80 px-3 text-xs text-ink-primary placeholder:text-ink-muted sm:w-48"
          />
          <input
            type="tel"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="+213 555 12 34 56"
            aria-label="WhatsApp phone number"
            className="focus-ring num-tabular h-9 flex-1 rounded-xl border border-line-subtle bg-elevated/80 px-3 text-xs text-ink-primary placeholder:text-ink-muted"
          />
          <button
            type="submit"
            disabled={saving || !phoneInput.trim()}
            className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-medium text-accent-fg transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.8} />
            ) : (
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            )}
            <span>Add Number</span>
          </button>
        </form>
      )}

      {/* Inline save confirmation / error */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={cn(
            'flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium',
            feedback.type === 'success'
              ? 'border border-accent-border bg-accent-soft text-ink-primary'
              : 'border border-line-strong bg-elevated text-ink-primary'
          )}
        >
          {feedback.type === 'success' ? (
            <Check className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.8} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </section>
  );
}
