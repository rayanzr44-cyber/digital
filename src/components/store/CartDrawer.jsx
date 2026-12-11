'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useClientAuth } from '@/context/ClientAuthContext';
import { getLocalizedField } from '@/lib/i18n';
import ProductArtwork from '@/components/ui/ProductArtwork';
import { cn, formatPrice } from '@/lib/utils';

export default function CartDrawer({
  currency = 'DZD',
  onOrderCompleted,
}) {
  const router = useRouter();
  const {
    items,
    isOpen,
    totalItems,
    subtotal,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { locale, isRtl, t } = useLanguage();
  const { client } = useClientAuth();

  const [view, setView] = useState('cart'); // 'cart' | 'checkout'
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeCart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeCart]);

  useEffect(() => {
    if (client?.username && !customerName) {
      setCustomerName(client.username);
    }
  }, [client?.username, customerName]);

  useEffect(() => {
    if (view === 'checkout' && items.length === 0) {
      setView('cart');
    }
  }, [view, items.length]);

  const handleCheckoutSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg(t.cart.form.validationMissingFields);
      return;
    }

    if (items.length === 0) {
      setErrorMsg(t.cart.form.validationEmptyCart);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          items: items.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || t.cart.form.submitFailed);
      }

      clearCart();
      setView('cart');
      closeCart();
      onOrderCompleted?.(payload);
      router.push(`/orders/${payload.id}`);
    } catch (err) {
      setErrorMsg(err?.message || t.cart.form.submitFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      aria-hidden={!isOpen}
      className={cn(
        'fixed inset-0 z-50 transition-all duration-300 ease-executive',
        isOpen ? 'pointer-events-auto' : 'pointer-events-none'
      )}
    >
      {/* Smooth Blurred Backdrop */}
      <div
        onClick={closeCart}
        className={cn(
          'fixed inset-0 bg-canvas/65 backdrop-blur-md transition-opacity duration-300 ease-executive',
          isOpen ? 'opacity-100' : 'opacity-0'
        )}
      />

      {/* Responsive Container: Full-width centered modal (w-[95%] max-w-lg max-h-[90vh]) on mobile, Slide-Over Drawer on sm+ */}
      <div
        className={cn(
          'fixed inset-0 flex items-center justify-center p-2.5 sm:block sm:p-0',
          isOpen ? 'pointer-events-auto' : 'pointer-events-none'
        )}
      >
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={t.cart.drawerAria}
          className={cn(
            'liquid-glass-strong relative flex max-h-[90vh] w-[95%] max-w-lg flex-col overflow-hidden rounded-2xl border border-line-strong shadow-2xl transition-all duration-300 ease-executive sm:fixed sm:inset-y-0 sm:end-0 sm:h-full sm:max-h-none sm:w-full sm:max-w-md sm:rounded-none sm:border-0 sm:border-s sm:border-line-subtle',
            isOpen
              ? 'scale-100 opacity-100 sm:translate-x-0'
              : cn(
                  'scale-95 opacity-0 sm:scale-100 sm:opacity-100',
                  isRtl ? 'sm:-translate-x-full' : 'sm:translate-x-full'
                )
          )}
        >
        {/* Drawer Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-line-subtle px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            {view === 'checkout' ? (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setView('cart');
                }}
                aria-label={t.cart.backToCartAria}
                className="focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line-subtle bg-elevated text-ink-secondary transition-colors duration-200 hover:text-ink-primary sm:h-8 sm:w-8 sm:rounded-lg"
              >
                <ArrowLeft
                  className={cn('h-4 w-4', isRtl && 'rotate-180')}
                  strokeWidth={1.8}
                />
              </button>
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-elevated text-ink-primary sm:h-8 sm:w-8 sm:rounded-lg">
                <ShoppingBag className="h-4 w-4" strokeWidth={1.8} />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold tracking-tight text-ink-primary">
                {view === 'checkout'
                  ? t.cart.titles.checkout
                  : t.cart.titles.cart}
              </h2>
              {view === 'cart' && (
                <p className="num-tabular text-[11px] text-ink-muted">
                  {totalItems}{' '}
                  {totalItems === 1 ? t.cart.itemSingular : t.cart.itemPlural}{' '}
                  {t.cart.selectedSuffix}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={closeCart}
            aria-label={t.cart.closeCartAria}
            className="focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line-subtle bg-elevated/70 text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary sm:h-8 sm:w-8 sm:rounded-lg"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Drawer Body (Vertically scrollable on mobile & desktop) */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {view === 'checkout' ? (
            <form
              id="drawer-checkout-form"
              onSubmit={handleCheckoutSubmit}
              className="space-y-4"
            >
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-line-strong bg-elevated p-3.5 text-xs text-ink-primary"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    strokeWidth={1.8}
                  />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  {t.cart.form.nameLabel}
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t.cart.form.namePlaceholder}
                  className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted sm:h-10"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  {t.cart.form.phoneLabel}
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  dir="ltr"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={t.cart.form.phonePlaceholder}
                  className="focus-ring num-tabular h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted sm:h-10"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-email"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  {t.cart.form.emailLabel}
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  dir="ltr"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder={t.cart.form.emailPlaceholder}
                  className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted sm:h-10"
                />
              </div>

              {/* Direct In-App Order Chat Notice */}
              <div className="space-y-2 rounded-xl border border-accent-border bg-accent-soft p-4 text-[11px] leading-relaxed text-ink-secondary">
                <div className="flex items-center gap-2 font-semibold text-ink-primary">
                  <MessageSquare
                    className="h-3.5 w-3.5 shrink-0 text-accent"
                    strokeWidth={1.8}
                  />
                  <span>{t.cart.form.noticeTitle}</span>
                </div>
                <p>{t.cart.form.noticeBody}</p>
              </div>
            </form>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line-subtle bg-elevated text-ink-muted">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.6} />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink-primary">
                {t.cart.emptyTitle}
              </h3>
              <p className="mt-1.5 max-w-[230px] text-xs leading-relaxed text-ink-secondary">
                {t.cart.emptyDescription}
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="focus-ring mt-6 inline-flex items-center gap-2 rounded-xl border border-line-strong bg-elevated px-4 py-2.5 text-xs font-medium text-ink-primary transition-colors duration-200 hover:border-accent-border"
              >
                <span>{t.cart.exploreCatalog}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const lineTotal = item.price * item.quantity;
                const atLimit = item.quantity >= (item.maxStock || 99);
                const localizedName =
                  getLocalizedField(item, 'name', locale) || item.nameEn;
                const localizedCategory =
                  getLocalizedField(item, 'categoryName', locale) ||
                  item.categoryName;

                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-3.5 rounded-2xl border border-line-subtle bg-surface/85 p-3.5 transition-colors duration-200 hover:border-line-strong"
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line-subtle">
                      <ProductArtwork
                        image={item.image}
                        visualKey={item.visualKey}
                        alt={localizedName}
                        compact
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-xs font-semibold text-ink-primary">
                            {localizedName}
                          </h3>
                          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                            {localizedCategory}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`${t.cart.removeItemAria}: ${localizedName}`}
                          className="focus-ring rounded-lg p-1 text-ink-muted transition-colors duration-150 hover:bg-elevated hover:text-ink-primary"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-line-subtle bg-elevated p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            aria-label={`${t.cart.decreaseQtyAria}: ${localizedName}`}
                            className="focus-ring flex h-6 w-6 items-center justify-center rounded-md text-ink-secondary transition-colors duration-150 hover:bg-surface hover:text-ink-primary"
                          >
                            <Minus className="h-3 w-3" strokeWidth={2} />
                          </button>

                          <span className="num-tabular w-7 text-center text-xs font-medium text-ink-primary">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            disabled={atLimit}
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            aria-label={`${t.cart.increaseQtyAria}: ${localizedName}`}
                            className={cn(
                              'focus-ring flex h-6 w-6 items-center justify-center rounded-md text-ink-secondary transition-colors duration-150',
                              atLimit
                                ? 'cursor-not-allowed opacity-40'
                                : 'hover:bg-surface hover:text-ink-primary'
                            )}
                          >
                            <Plus className="h-3 w-3" strokeWidth={2} />
                          </button>
                        </div>

                        <div className="text-end">
                          <span className="num-tabular text-xs font-semibold text-ink-primary">
                            {formatPrice(lineTotal, currency)}
                          </span>
                          {item.quantity > 1 && (
                            <span className="num-tabular block text-[10px] text-ink-muted">
                              {formatPrice(item.price, currency)}{' '}
                              {t.cart.eachShort}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Drawer Footer Summary & Order CTA */}
        {items.length > 0 && (
          <div className="shrink-0 border-t border-line-subtle bg-surface/90 px-4 py-4 backdrop-blur-xl sm:px-6 sm:py-5">
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-ink-secondary">
                <span>{t.cart.subtotal}</span>
                <span className="num-tabular font-medium text-ink-primary">
                  {formatPrice(subtotal, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between text-ink-secondary">
                <span>{t.cart.orderChannel}</span>
                <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                  {t.cart.channelValue}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-line-subtle pt-2.5 text-sm font-semibold text-ink-primary">
                <span>{t.cart.total}</span>
                <span className="num-tabular text-base">
                  {formatPrice(subtotal, currency)}
                </span>
              </div>
            </div>

            {view === 'cart' ? (
              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setView('checkout');
                  }}
                  className="focus-ring group flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-xs font-semibold text-accent-fg shadow-sm transition-all duration-200 ease-executive hover:bg-accent-hover active:scale-[0.99]"
                >
                  <span>{t.cart.proceedCheckout}</span>
                  <ArrowRight
                    className={cn(
                      'h-4 w-4 transition-transform duration-200',
                      isRtl
                        ? 'rotate-180 group-hover:-translate-x-0.5'
                        : 'group-hover:translate-x-0.5'
                    )}
                    strokeWidth={1.9}
                  />
                </button>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={closeCart}
                    className="focus-ring min-h-[36px] rounded-md px-1.5 py-1 text-[11px] text-ink-muted transition-colors hover:text-ink-primary"
                  >
                    {t.cart.continueShopping}
                  </button>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="focus-ring min-h-[36px] rounded-md px-1.5 py-1 text-[11px] text-ink-muted transition-colors hover:text-ink-primary"
                  >
                    {t.cart.clearCart}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="submit"
                form="drawer-checkout-form"
                disabled={submitting}
                className="focus-ring mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-xs font-semibold text-accent-fg shadow-sm transition-all duration-200 ease-executive hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      strokeWidth={1.9}
                    />
                    <span>{t.cart.form.placingOrder}</span>
                  </>
                ) : (
                  <>
                    <MessageSquare className="h-4 w-4" strokeWidth={1.9} />
                    <span>
                      {t.cart.form.placeOrder} ({formatPrice(subtotal, currency)})
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
        </aside>
      </div>
    </div>
  );
}
