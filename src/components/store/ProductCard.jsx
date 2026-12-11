'use client';

import React, { useState } from 'react';
import { Check, Plus, ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedField } from '@/lib/i18n';
import ProductArtwork from '@/components/ui/ProductArtwork';
import { cn, formatPrice, resolveProductMerchandising } from '@/lib/utils';

function translateBadgeLabel(badge, badgeDict) {
  if (badge.key === 'discount') return badge.label;
  if (badge.key === 'featured' || badge.label === 'Featured') {
    return badgeDict.featured || 'Featured';
  }
  if (badge.label === 'New') return badgeDict.new;
  if (badge.label === 'In Stock') return badgeDict.inStock;
  if (badge.label === 'Sold Out') return badgeDict.soldOut;
  return badge.label;
}

export default function ProductCard({
  product,
  index = 0,
  currency = 'DZD',
}) {
  const { items, addItem, openCart } = useCart();
  const { locale, t } = useLanguage();
  const [justAdded, setJustAdded] = useState(false);

  const { badges, inStock, hasDiscount, originalPrice, visualKey } =
    resolveProductMerchandising(product, index);

  const productName = getLocalizedField(product, 'name', locale) || product.nameEn;
  const productDescription =
    getLocalizedField(product, 'description', locale) ||
    t.product.fallbackDescription;
  const categoryName =
    getLocalizedField(product.category, 'name', locale) ||
    t.product.fallbackCategory;

  const cartEntry = items.find((item) => item.id === product.id);
  const inCartQty = cartEntry?.quantity || 0;
  const reachedMaxStock = inCartQty >= Number(product.quantity ?? 0);

  const handleAddToCart = () => {
    if (!inStock || reachedMaxStock) {
      if (inCartQty > 0) openCart();
      return;
    }
    addItem({ ...product, visualKey }, 1);
    setJustAdded(true);
    window.setTimeout(() => {
      setJustAdded(false);
    }, 1200);
  };

  return (
    <article className="liquid-card group relative flex flex-col overflow-hidden rounded-2xl">
      {/* Sharp 4:3 Aspect-Ratio Image Frame with Subtle Hover Zoom */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line-subtle bg-elevated">
        <ProductArtwork
          image={product.image}
          visualKey={visualKey}
          alt={productName}
        />

        {/* Minimal Overlaid Status Badges ("-X%", "Featured", "New", "In Stock") */}
        <div className="pointer-events-none absolute start-3.5 top-3.5 z-20 flex flex-wrap items-center gap-1.5">
          {badges.map((badge) => (
            <span
              key={badge.label}
              className={cn(
                'num-tabular inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight backdrop-blur-md',
                badge.tone === 'accent' &&
                  'border border-accent-border bg-accent text-accent-fg shadow-sm',
                badge.tone === 'neutral' &&
                  'border border-line-subtle bg-surface/85 text-ink-primary',
                badge.tone === 'muted' &&
                  'border border-line-subtle bg-elevated/90 text-ink-muted'
              )}
            >
              {translateBadgeLabel(badge, t.product.badges)}
            </span>
          ))}
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              {categoryName}
            </span>
            <span className="num-tabular text-[11px] text-ink-muted">
              {inStock
                ? `${product.quantity} ${t.product.inStockSuffix}`
                : t.product.unavailable}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-1 text-base font-semibold tracking-tight text-ink-primary transition-colors duration-200 group-hover:text-accent">
            {productName}
          </h3>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
            {productDescription}
          </p>
        </div>

        {/* Bold Tabular Pricing (with Strikethrough Original Price when discounted) + "Add to Cart" */}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-line-subtle pt-4">
          <div className="flex min-w-0 flex-col">
            {hasDiscount ? (
              <span className="num-tabular text-xs font-medium text-ink-muted line-through">
                {formatPrice(originalPrice, currency)}
              </span>
            ) : (
              <span className="text-[11px] text-ink-muted">
                {t.product.instantAccess}
              </span>
            )}
            <span className="num-tabular text-lg font-bold tracking-tight text-ink-primary">
              {formatPrice(product.price, currency)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!inStock}
            aria-label={
              !inStock
                ? `${productName} — ${t.product.soldOut}`
                : `${t.product.addToCart}: ${productName}`
            }
            className={cn(
              'focus-ring inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-medium transition-all duration-200 ease-executive sm:min-h-[40px] sm:px-3.5',
              !inStock
                ? 'cursor-not-allowed border border-line-subtle bg-elevated text-ink-muted opacity-60'
                : justAdded
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : inCartQty > 0
                    ? 'border border-accent-border bg-accent-soft text-accent hover:bg-accent hover:text-accent-fg'
                    : 'bg-accent text-accent-fg shadow-sm hover:bg-accent-hover active:scale-[0.98]'
            )}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{t.product.added}</span>
              </>
            ) : !inStock ? (
              <span>{t.product.soldOut}</span>
            ) : reachedMaxStock ? (
              <>
                <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span className="num-tabular">
                  {t.product.inCart} ({inCartQty})
                </span>
              </>
            ) : inCartQty > 0 ? (
              <>
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span className="num-tabular">
                  {t.product.addMore} ({inCartQty})
                </span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>{t.product.addToCart}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
