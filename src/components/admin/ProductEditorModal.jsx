'use client';

import React, { useMemo } from 'react';
import {
  X,
  Upload,
  Loader2,
  Check,
  Tag,
  Percent,
  Eye,
  EyeOff,
  Star,
  ShoppingBag,
  Layers,
  Image as ImageIcon,
  Settings2,
} from 'lucide-react';
import ProductArtwork from '@/components/ui/ProductArtwork';
import {
  cn,
  formatPrice,
  resolveProductMerchandising,
} from '@/lib/utils';

function ToggleSwitch({ checked, onChange, label, description, id }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line-subtle bg-elevated/55 px-3.5 py-2.5">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block cursor-pointer text-xs font-medium text-ink-primary"
        >
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-[11px] text-ink-muted">{description}</p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'focus-ring relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200',
          checked
            ? 'border-accent bg-accent'
            : 'border-line-strong bg-surface'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200',
            checked ? 'translate-x-5' : 'translate-x-1'
          )}
        />
      </button>
    </div>
  );
}

export default function ProductEditorModal({
  product,
  categories = [],
  currency = 'DZD',
  saving = false,
  uploadingPhoto = false,
  onChange,
  onUploadPhoto,
  onSubmit,
  onClose,
}) {
  if (!product) return null;

  const regularNum = Number.isFinite(parseFloat(product.regularPrice))
    ? Math.max(0, parseFloat(product.regularPrice))
    : 0;
  const saleNum = Number.isFinite(parseFloat(product.salePrice))
    ? Math.max(0, parseFloat(product.salePrice))
    : 0;
  const pctNum = Number.isFinite(parseInt(product.discountPercent, 10))
    ? Math.max(0, Math.min(99, parseInt(product.discountPercent, 10)))
    : 0;

  const discountActive =
    Boolean(product.discountEnabled) &&
    regularNum > 0 &&
    saleNum >= 0 &&
    saleNum < regularNum;

  const effectiveFinalPrice = discountActive ? saleNum : regularNum;
  const effectiveOriginalPrice = discountActive ? regularNum : null;
  const effectiveDiscountPct = discountActive
    ? pctNum > 0
      ? pctNum
      : Math.max(1, Math.min(99, Math.round(((regularNum - saleNum) / regularNum) * 100)))
    : 0;

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === product.categoryId),
    [categories, product.categoryId]
  );

  const previewProduct = {
    nameEn: product.nameEn?.trim() || 'Untitled Digital Product',
    descriptionEn:
      product.descriptionEn?.trim() ||
      'Verified digital access with instant in-app order chat and live seller activation.',
    price: effectiveFinalPrice,
    originalPrice: effectiveOriginalPrice,
    discountPercent: effectiveDiscountPct,
    quantity: Math.max(0, parseInt(product.quantity, 10) || 0),
    isFeatured: Boolean(product.isFeatured),
    isActive: product.isActive !== false,
    image: product.image || '',
    category: selectedCategory || { nameEn: 'Digital Access' },
  };

  const previewMeta = resolveProductMerchandising(previewProduct, 1);

  const handleRegularPriceChange = (rawVal) => {
    const nextReg = parseFloat(rawVal);
    onChange((prev) => {
      if (!prev.discountEnabled) {
        return { ...prev, regularPrice: rawVal, salePrice: rawVal };
      }
      const currentPct = parseInt(prev.discountPercent, 10);
      if (Number.isFinite(nextReg) && nextReg > 0 && currentPct > 0 && currentPct < 100) {
        const computedSale = Math.round(nextReg * (1 - currentPct / 100) * 100) / 100;
        return {
          ...prev,
          regularPrice: rawVal,
          salePrice: String(computedSale),
        };
      }
      return { ...prev, regularPrice: rawVal };
    });
  };

  const handleToggleDiscount = (enabled) => {
    onChange((prev) => {
      const reg = parseFloat(prev.regularPrice);
      if (!enabled) {
        return {
          ...prev,
          discountEnabled: false,
          discountPercent: '0',
          salePrice: prev.regularPrice,
        };
      }
      const nextPct =
        parseInt(prev.discountPercent, 10) > 0 &&
        parseInt(prev.discountPercent, 10) < 100
          ? parseInt(prev.discountPercent, 10)
          : 15;
      const computedSale =
        Number.isFinite(reg) && reg > 0
          ? Math.round(reg * (1 - nextPct / 100) * 100) / 100
          : 0;
      return {
        ...prev,
        discountEnabled: true,
        discountPercent: String(nextPct),
        salePrice: String(computedSale),
      };
    });
  };

  const handleDiscountPercentChange = (rawPct) => {
    const cleaned = rawPct === '' ? '' : String(Math.max(0, Math.min(99, parseInt(rawPct, 10) || 0)));
    const pct = parseInt(cleaned, 10);
    onChange((prev) => {
      const reg = parseFloat(prev.regularPrice);
      if (Number.isFinite(reg) && reg > 0 && Number.isFinite(pct) && pct >= 0 && pct < 100) {
        const computedSale = Math.round(reg * (1 - pct / 100) * 100) / 100;
        return {
          ...prev,
          discountPercent: cleaned,
          salePrice: String(computedSale),
        };
      }
      return { ...prev, discountPercent: cleaned };
    });
  };

  const handleSalePriceChange = (rawSale) => {
    const nextSale = parseFloat(rawSale);
    onChange((prev) => {
      const reg = parseFloat(prev.regularPrice);
      if (Number.isFinite(reg) && reg > 0 && Number.isFinite(nextSale) && nextSale >= 0) {
        const computedPct =
          nextSale < reg
            ? Math.max(1, Math.min(99, Math.round(((reg - nextSale) / reg) * 100)))
            : 0;
        return {
          ...prev,
          salePrice: rawSale,
          discountPercent: String(computedPct),
        };
      }
      return { ...prev, salePrice: rawSale };
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.id ? 'Update Product' : 'Add New Product'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/75 p-2.5 backdrop-blur-md sm:p-4"
    >
      <div className="liquid-glass-strong flex max-h-[90vh] w-[95%] max-w-4xl flex-col overflow-hidden rounded-3xl border border-line-strong shadow-2xl sm:w-full">
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-line-subtle bg-elevated/60 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
              <Tag className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-ink-primary sm:text-base">
                {product.id ? 'Edit Product & Pricing' : 'Create New Product'}
              </h3>
              <p className="text-[11px] text-ink-secondary">
                Configure details, live discounts, and storefront visibility
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product editor"
            className="focus-ring flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-line-subtle bg-surface text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Scrollable 2-Column Workspace */}
        <form
          id="product-editor-form"
          onSubmit={onSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* LEFT COLUMN: Structured Form Sections */}
            <div className="space-y-5 lg:col-span-7">
              {/* Section 1: Basic Info */}
              <section className="space-y-4 rounded-2xl border border-line-subtle bg-surface/65 p-4 sm:p-5">
                <div className="flex items-center gap-2 border-b border-line-subtle pb-2.5">
                  <Layers className="h-4 w-4 text-accent" strokeWidth={1.85} />
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-primary">
                    Basic Info
                  </h4>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="prod-name"
                      className="block text-xs font-medium text-ink-secondary"
                    >
                      Product Name *
                    </label>
                    <input
                      id="prod-name"
                      type="text"
                      required
                      value={product.nameEn}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          nameEn: e.target.value,
                        }))
                      }
                      placeholder="Netflix Premium 4K (1 Month)"
                      className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted sm:h-10"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="prod-category"
                      className="block text-xs font-medium text-ink-secondary"
                    >
                      Category *
                    </label>
                    <select
                      id="prod-category"
                      required
                      value={product.categoryId}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          categoryId: e.target.value,
                        }))
                      }
                      className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated px-3.5 text-xs text-ink-primary sm:h-10"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="prod-desc"
                      className="block text-xs font-medium text-ink-secondary"
                    >
                      Short Description
                    </label>
                    <textarea
                      id="prod-desc"
                      rows={3}
                      value={product.descriptionEn}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          descriptionEn: e.target.value,
                        }))
                      }
                      placeholder="Private 4K profile, full warranty, instant delivery..."
                      className="focus-ring w-full rounded-xl border border-line-subtle bg-elevated/80 p-3 text-xs text-ink-primary placeholder:text-ink-muted"
                    />
                  </div>

                  {/* Image Upload + URL */}
                  <div className="space-y-2 sm:col-span-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                      <ImageIcon className="h-3.5 w-3.5 text-accent" strokeWidth={1.8} />
                      <span>Product Photo / Image URL</span>
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="focus-ring inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-elevated px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent">
                        {uploadingPhoto ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            strokeWidth={1.8}
                          />
                        ) : (
                          <Upload className="h-3.5 w-3.5" strokeWidth={1.8} />
                        )}
                        <span>
                          {uploadingPhoto ? 'Uploading...' : 'Upload Image'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                          onChange={onUploadPhoto}
                          disabled={uploadingPhoto}
                          className="sr-only"
                        />
                      </label>

                      {product.image && (
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({ ...prev, image: '' }))
                          }
                          className="focus-ring min-h-[40px] rounded-xl border border-line-subtle bg-surface px-3 py-2 text-xs text-ink-muted hover:text-ink-primary"
                        >
                          Reset to Default Icon
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={product.image}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, image: e.target.value }))
                      }
                      placeholder="https://... or /uploads/..."
                      className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
                    />
                  </div>
                </div>
              </section>

              {/* Section 2: Pricing & Discount */}
              <section className="space-y-4 rounded-2xl border border-line-subtle bg-surface/65 p-4 sm:p-5">
                <div className="flex items-center gap-2 border-b border-line-subtle pb-2.5">
                  <Percent className="h-4 w-4 text-accent" strokeWidth={1.85} />
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-primary">
                    Pricing &amp; Discount
                  </h4>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="prod-regular-price"
                      className="block text-xs font-medium text-ink-secondary"
                    >
                      Regular Price ({currency}) *
                    </label>
                    <input
                      id="prod-regular-price"
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={product.regularPrice}
                      onChange={(e) => handleRegularPriceChange(e.target.value)}
                      className="focus-ring num-tabular h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs font-semibold text-ink-primary sm:h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="prod-qty"
                      className="block text-xs font-medium text-ink-secondary"
                    >
                      Stock Quantity *
                    </label>
                    <input
                      id="prod-qty"
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={product.quantity}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          quantity: e.target.value,
                        }))
                      }
                      className="focus-ring num-tabular h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary sm:h-10"
                    />
                  </div>
                </div>

                <ToggleSwitch
                  id="prod-enable-discount"
                  checked={Boolean(product.discountEnabled)}
                  onChange={handleToggleDiscount}
                  label="Enable Discount"
                  description="Show strikethrough original price and orange -X% badge on the storefront"
                />

                {product.discountEnabled && (
                  <div className="grid grid-cols-1 gap-3.5 rounded-xl border border-accent-border bg-accent-soft p-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="prod-discount-pct"
                        className="block text-xs font-medium text-ink-primary"
                      >
                        Discount Percentage (%)
                      </label>
                      <div className="relative">
                        <input
                          id="prod-discount-pct"
                          type="number"
                          min="1"
                          max="99"
                          step="1"
                          value={product.discountPercent}
                          onChange={(e) =>
                            handleDiscountPercentChange(e.target.value)
                          }
                          className="focus-ring num-tabular h-11 w-full rounded-xl border border-accent-border bg-surface px-3.5 pe-9 text-xs font-semibold text-accent sm:h-10"
                        />
                        <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-accent">
                          %
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="prod-sale-price"
                        className="block text-xs font-medium text-ink-primary"
                      >
                        Sale Price ({currency})
                      </label>
                      <input
                        id="prod-sale-price"
                        type="number"
                        step="0.01"
                        min="0"
                        value={product.salePrice}
                        onChange={(e) => handleSalePriceChange(e.target.value)}
                        className="focus-ring num-tabular h-11 w-full rounded-xl border border-accent-border bg-surface px-3.5 text-xs font-semibold text-ink-primary sm:h-10"
                      />
                    </div>

                    {regularNum > 0 && saleNum >= regularNum && (
                      <p className="text-[11px] font-medium text-accent sm:col-span-2">
                        Sale price must be lower than the Regular Price to display a discount badge.
                      </p>
                    )}
                  </div>
                )}
              </section>

              {/* Section 3: Settings */}
              <section className="space-y-3 rounded-2xl border border-line-subtle bg-surface/65 p-4 sm:p-5">
                <div className="flex items-center gap-2 border-b border-line-subtle pb-2.5">
                  <Settings2 className="h-4 w-4 text-accent" strokeWidth={1.85} />
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-primary">
                    Settings
                  </h4>
                </div>

                <ToggleSwitch
                  id="prod-is-active"
                  checked={product.isActive !== false}
                  onChange={(val) =>
                    onChange((prev) => ({ ...prev, isActive: val }))
                  }
                  label="Active & Visible on Storefront"
                  description="Uncheck to temporarily hide this product from public catalog"
                />

                <ToggleSwitch
                  id="prod-is-featured"
                  checked={Boolean(product.isFeatured)}
                  onChange={(val) =>
                    onChange((prev) => ({ ...prev, isFeatured: val }))
                  }
                  label="Featured Product"
                  description="Pin this item to the top of Best Sellers and display a Featured badge"
                />
              </section>
            </div>

            {/* RIGHT COLUMN: Real-Time Storefront Card Preview */}
            <div className="lg:col-span-5">
              <div className="space-y-3 lg:sticky lg:top-0">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>Live Storefront Preview</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    {product.isActive === false && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-elevated px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                        <EyeOff className="h-3 w-3" strokeWidth={1.8} />
                        <span>Hidden</span>
                      </span>
                    )}
                    {product.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-accent-border bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                        <Star className="h-3 w-3" strokeWidth={1.9} />
                        <span>Featured</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Product Card Mirror */}
                <div
                  className={cn(
                    'liquid-card relative flex flex-col overflow-hidden rounded-2xl transition-opacity duration-200',
                    product.isActive === false && 'opacity-65'
                  )}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line-subtle bg-elevated">
                    <ProductArtwork
                      image={previewProduct.image}
                      visualKey={previewMeta.visualKey}
                      alt={previewProduct.nameEn}
                    />

                    {/* Overlaid Badges (-X% Discount / Featured / New / In Stock) */}
                    <div className="pointer-events-none absolute start-3.5 top-3.5 z-20 flex flex-wrap items-center gap-1.5">
                      {previewMeta.badges.map((badge) => (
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
                          {badge.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                          {previewProduct.category?.nameEn || 'Digital Access'}
                        </span>
                        <span className="num-tabular text-[11px] text-ink-muted">
                          {previewMeta.inStock
                            ? `${previewProduct.quantity} in stock`
                            : 'Unavailable'}
                        </span>
                      </div>

                      <h4 className="mt-2 line-clamp-1 text-base font-semibold tracking-tight text-ink-primary">
                        {previewProduct.nameEn}
                      </h4>

                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                        {previewProduct.descriptionEn}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-line-subtle pt-4">
                      <div className="flex flex-col">
                        {previewMeta.hasDiscount ? (
                          <span className="num-tabular text-xs font-medium text-ink-muted line-through">
                            {formatPrice(previewMeta.originalPrice, currency)}
                          </span>
                        ) : (
                          <span className="text-[11px] text-ink-muted">
                            Instant Access
                          </span>
                        )}
                        <span className="num-tabular text-lg font-bold tracking-tight text-ink-primary">
                          {formatPrice(previewProduct.price, currency)}
                        </span>
                      </div>

                      <span className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-medium text-accent-fg shadow-sm">
                        <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.8} />
                        <span>
                          {previewMeta.inStock ? 'Add to Cart' : 'Sold Out'}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Savings Summary */}
                {previewMeta.hasDiscount && (
                  <div className="flex items-center justify-between rounded-xl border border-accent-border bg-accent-soft px-4 py-2.5 text-xs">
                    <span className="font-medium text-ink-secondary">
                      Customer Saves
                    </span>
                    <span className="num-tabular font-semibold text-accent">
                      {formatPrice(
                        Math.max(0, previewMeta.originalPrice - previewProduct.price),
                        currency
                      )}{' '}
                      (-{previewMeta.discountPercent}%)
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </form>

        {/* Modal Footer Actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-line-subtle bg-elevated/60 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="focus-ring min-h-[44px] rounded-xl border border-line-subtle bg-surface px-4 py-2.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary sm:min-h-[40px]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="product-editor-form"
            disabled={saving}
            className="focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:opacity-60 sm:min-h-[40px]"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.9} />
            ) : (
              <Check className="h-4 w-4" strokeWidth={2} />
            )}
            <span>{product.id ? 'Save Product Changes' : 'Publish Product'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
