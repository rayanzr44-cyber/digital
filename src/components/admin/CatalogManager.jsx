'use client';

import React, { useState } from 'react';
import {
  Package,
  FolderTree,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  AlertCircle,
  EyeOff,
  Star,
} from 'lucide-react';
import ProductArtwork from '@/components/ui/ProductArtwork';
import ProductEditorModal from './ProductEditorModal';
import {
  cn,
  formatPrice,
  resolveProductMerchandising,
} from '@/lib/utils';
import { PERMISSIONS, hasPermission } from '@/lib/permissions';

export default function CatalogManager({
  user,
  products = [],
  categories = [],
  currency = 'DZD',
  onRefresh,
}) {
  const canManageProducts = hasPermission(user, PERMISSIONS.MANAGE_PRODUCTS);
  const canManageCategories = hasPermission(user, PERMISSIONS.MANAGE_CATEGORIES);

  const [subTab, setSubTab] = useState('products'); // 'products' | 'categories'
  const [statusNotice, setStatusNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Product editor modal/drawer state
  const [editingProduct, setEditingProduct] = useState(null); // null | product object (id=null for create)
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Category create/edit state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [editCategoryDesc, setEditCategoryDesc] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  const flashStatus = (text) => {
    setStatusNotice(text);
    window.setTimeout(() => setStatusNotice(''), 3000);
  };

  const openNewProductEditor = () => {
    setErrorMsg('');
    setEditingProduct({
      id: null,
      nameEn: '',
      descriptionEn: '',
      regularPrice: '1000',
      salePrice: '1000',
      discountEnabled: false,
      discountPercent: '0',
      quantity: 100,
      isActive: true,
      isFeatured: false,
      image: '',
      categoryId: categories[0]?.id || '',
    });
  };

  const openEditProductEditor = (product) => {
    setErrorMsg('');
    const currentPrice = Number(product.price ?? 0);
    const origPrice =
      product.originalPrice !== null && product.originalPrice !== undefined
        ? Number(product.originalPrice)
        : null;
    const hasDiscount =
      Number.isFinite(origPrice) && origPrice > currentPrice && currentPrice >= 0;
    const computedPct = hasDiscount
      ? Number(product.discountPercent) > 0
        ? Math.round(Number(product.discountPercent))
        : Math.max(
            1,
            Math.min(99, Math.round(((origPrice - currentPrice) / origPrice) * 100))
          )
      : 0;

    setEditingProduct({
      id: product.id,
      nameEn: product.nameEn || '',
      descriptionEn: product.descriptionEn || '',
      regularPrice: String(hasDiscount ? origPrice : currentPrice),
      salePrice: String(currentPrice),
      discountEnabled: hasDiscount,
      discountPercent: String(computedPct),
      quantity: Number(product.quantity ?? 0),
      isActive: product.isActive !== false,
      isFeatured: Boolean(product.isFeatured),
      image: product.image || '',
      categoryId: product.categoryId || categories[0]?.id || '',
    });
  };

  const handlePhotoFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !editingProduct) return;

    setErrorMsg('');
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Photo upload failed.');
      }

      setEditingProduct((prev) =>
        prev ? { ...prev, image: payload.url } : prev
      );
      flashStatus('Product photo uploaded.');
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to upload photo.');
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();
    if (!editingProduct) return;
    setErrorMsg('');

    const regularPrice = parseFloat(editingProduct.regularPrice);
    if (!Number.isFinite(regularPrice) || regularPrice < 0) {
      setErrorMsg('Please enter a valid non-negative regular price.');
      return;
    }

    const discountEnabled = Boolean(editingProduct.discountEnabled);
    const salePrice = discountEnabled
      ? parseFloat(editingProduct.salePrice)
      : regularPrice;

    if (!Number.isFinite(salePrice) || salePrice < 0) {
      setErrorMsg('Please enter a valid non-negative sale price.');
      return;
    }

    if (discountEnabled && salePrice >= regularPrice) {
      setErrorMsg('Sale price must be lower than the Regular Price when discount is enabled.');
      return;
    }

    if (!editingProduct.nameEn.trim()) {
      setErrorMsg('Product name is required.');
      return;
    }

    if (!editingProduct.categoryId) {
      setErrorMsg('Please select a category.');
      return;
    }

    const finalPrice = discountEnabled ? salePrice : regularPrice;
    const originalPrice = discountEnabled ? regularPrice : null;
    const discountPercent = discountEnabled
      ? Math.max(
          1,
          Math.min(
            99,
            parseInt(editingProduct.discountPercent, 10) ||
              Math.round(((regularPrice - salePrice) / regularPrice) * 100)
          )
        )
      : 0;

    setSavingProduct(true);
    try {
      const isCreate = !editingProduct.id;
      const endpoint = isCreate
        ? '/api/products'
        : `/api/products/${editingProduct.id}`;
      const method = isCreate ? 'POST' : 'PUT';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nameEn: editingProduct.nameEn.trim(),
          descriptionEn: editingProduct.descriptionEn.trim(),
          price: finalPrice,
          originalPrice,
          discountPercent,
          quantity: Math.max(0, parseInt(editingProduct.quantity, 10) || 0),
          isActive: editingProduct.isActive !== false,
          isFeatured: Boolean(editingProduct.isFeatured),
          image: editingProduct.image.trim(),
          categoryId: editingProduct.categoryId,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to save product.');
      }

      setEditingProduct(null);
      flashStatus(
        isCreate ? 'New product added to catalog.' : 'Product updated.'
      );
      onRefresh?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.nameEn}" from the catalog?`)) {
      return;
    }
    setErrorMsg('');
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'DELETE',
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Unable to delete product.');
      }
      flashStatus('Product removed.');
      onRefresh?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to delete product.');
    }
  };

  const handleCreateCategory = async (event) => {
    event.preventDefault();
    if (!newCategoryName.trim()) return;
    setErrorMsg('');
    setSavingCategory(true);
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nameEn: newCategoryName.trim(),
          descriptionEn: newCategoryDesc.trim(),
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to create category.');
      }
      setNewCategoryName('');
      setNewCategoryDesc('');
      flashStatus('Category created.');
      onRefresh?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to create category.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleUpdateCategory = async (categoryId) => {
    if (!editCategoryName.trim()) return;
    setErrorMsg('');
    setSavingCategory(true);
    try {
      const res = await fetch(`/api/categories/${categoryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nameEn: editCategoryName.trim(),
          descriptionEn: editCategoryDesc.trim(),
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to update category.');
      }
      setEditingCategoryId(null);
      flashStatus('Category updated.');
      onRefresh?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update category.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (category) => {
    if (
      !window.confirm(
        `Delete category "${category.nameEn}"? Products in this category may also be removed.`
      )
    ) {
      return;
    }
    setErrorMsg('');
    try {
      const res = await fetch(`/api/categories/${category.id}`, {
        method: 'DELETE',
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to delete category.');
      }
      flashStatus('Category deleted.');
      onRefresh?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to delete category.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Alerts */}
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

      {statusNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-4 py-2.5 text-xs font-medium text-ink-primary">
          <Check className="h-4 w-4 text-accent" strokeWidth={2} />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Sub-navigation: Products vs Categories */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="liquid-glass inline-flex items-center gap-1 rounded-2xl p-1.5">
          <button
            type="button"
            onClick={() => setSubTab('products')}
            className={cn(
              'focus-ring inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all duration-200',
              subTab === 'products'
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-ink-secondary hover:bg-elevated hover:text-ink-primary'
            )}
          >
            <Package className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>Products ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={cn(
              'focus-ring inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all duration-200',
              subTab === 'categories'
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-ink-secondary hover:bg-elevated hover:text-ink-primary'
            )}
          >
            <FolderTree className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>Categories ({categories.length})</span>
          </button>
        </div>

        {subTab === 'products' && canManageProducts && (
          <button
            type="button"
            onClick={openNewProductEditor}
            className="focus-ring inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-fg shadow-sm transition-colors duration-200 hover:bg-accent-hover sm:min-h-[40px] sm:w-auto"
          >
            <Plus className="h-4 w-4" strokeWidth={1.9} />
            <span>Add Product</span>
          </button>
        )}
      </div>

      {/* PRODUCTS MANAGEMENT VIEW */}
      {subTab === 'products' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product, index) => {
            const meta = resolveProductMerchandising(product, index);
            return (
              <div
                key={product.id}
                className={cn(
                  'liquid-card flex flex-col overflow-hidden rounded-2xl',
                  product.isActive === false && 'opacity-70'
                )}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line-subtle bg-elevated">
                  <ProductArtwork
                    image={product.image}
                    visualKey={meta.visualKey}
                    alt={product.nameEn}
                  />
                  <div className="absolute start-3 top-3 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-line-strong bg-surface/90 px-2.5 py-0.5 text-[11px] font-medium text-ink-primary backdrop-blur-md">
                      {product.category?.nameEn || 'Uncategorized'}
                    </span>
                    {meta.hasDiscount && (
                      <span className="num-tabular rounded-full border border-accent-border bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-fg shadow-sm">
                        -{meta.discountPercent}%
                      </span>
                    )}
                    {product.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-accent-border bg-surface/90 px-2 py-0.5 text-[10px] font-semibold text-accent backdrop-blur-md">
                        <Star className="h-2.5 w-2.5" strokeWidth={2} />
                        <span>Featured</span>
                      </span>
                    )}
                    {product.isActive === false && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-elevated/95 px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                        <EyeOff className="h-2.5 w-2.5" strokeWidth={2} />
                        <span>Hidden</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="line-clamp-1 text-sm font-semibold text-ink-primary">
                      {product.nameEn}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                      {product.descriptionEn || 'No description provided.'}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line-subtle pt-3.5">
                    <div>
                      {meta.hasDiscount && (
                        <span className="num-tabular block text-[11px] text-ink-muted line-through">
                          {formatPrice(meta.originalPrice, currency)}
                        </span>
                      )}
                      <span className="num-tabular block text-base font-semibold text-ink-primary">
                        {formatPrice(product.price, currency)}
                      </span>
                      <span className="num-tabular text-[11px] text-ink-muted">
                        Stock: {product.quantity}
                      </span>
                    </div>

                    {canManageProducts ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditProductEditor(product)}
                          className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line-strong bg-elevated px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors duration-200 hover:border-accent hover:text-accent sm:min-h-[36px] sm:px-3"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          aria-label={`Delete ${product.nameEn}`}
                          className="focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-muted transition-colors duration-200 hover:border-line-strong hover:text-ink-primary sm:min-h-[36px] sm:min-w-[36px]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </button>
                      </div>
                    ) : (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        Read Only
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* CATEGORIES MANAGEMENT VIEW */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {canManageCategories && (
            <form
              onSubmit={handleCreateCategory}
              className="liquid-glass space-y-4 self-start rounded-2xl p-5 lg:col-span-4"
            >
              <h3 className="text-sm font-semibold text-ink-primary">
                Create Category
              </h3>
              <div className="space-y-1.5">
                <label
                  htmlFor="new-cat-name"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Category Name *
                </label>
                <input
                  id="new-cat-name"
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Templates"
                  className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="new-cat-desc"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Description
                </label>
                <textarea
                  id="new-cat-desc"
                  rows={3}
                  value={newCategoryDesc}
                  onChange={(e) => setNewCategoryDesc(e.target.value)}
                  placeholder="Short summary for this category..."
                  className="focus-ring w-full rounded-xl border border-line-subtle bg-elevated/80 p-3 text-xs text-ink-primary placeholder:text-ink-muted"
                />
              </div>

              <button
                type="submit"
                disabled={savingCategory}
                className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-fg transition-colors duration-200 hover:bg-accent-hover disabled:opacity-60"
              >
                <Plus className="h-4 w-4" strokeWidth={1.9} />
                <span>Add Category</span>
              </button>
            </form>
          )}

          <div
            className={cn(
              'space-y-3',
              canManageCategories ? 'lg:col-span-8' : 'lg:col-span-12'
            )}
          >
            {categories.map((cat) => {
              const isEditing = editingCategoryId === cat.id;
              const count =
                products.filter((p) => p.categoryId === cat.id).length;

              return (
                <div
                  key={cat.id}
                  className="liquid-card rounded-2xl p-4"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={editCategoryName}
                        onChange={(e) => setEditCategoryName(e.target.value)}
                        className="focus-ring h-9 w-full rounded-xl border border-line-strong bg-elevated px-3 text-xs font-medium text-ink-primary"
                      />
                      <input
                        type="text"
                        value={editCategoryDesc}
                        onChange={(e) => setEditCategoryDesc(e.target.value)}
                        placeholder="Category description"
                        className="focus-ring h-9 w-full rounded-xl border border-line-subtle bg-elevated px-3 text-xs text-ink-secondary"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingCategory}
                          onClick={() => handleUpdateCategory(cat.id)}
                          className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs font-medium text-accent-fg"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategoryId(null)}
                          className="focus-ring rounded-xl border border-line-subtle bg-elevated px-3 py-1.5 text-xs text-ink-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-semibold text-ink-primary">
                            {cat.nameEn}
                          </h4>
                          <span className="num-tabular rounded-full border border-line-subtle bg-elevated px-2 py-0.5 text-[11px] text-ink-muted">
                            {count} {count === 1 ? 'product' : 'products'}
                          </span>
                        </div>
                        {cat.descriptionEn && (
                          <p className="mt-1 text-xs text-ink-secondary">
                            {cat.descriptionEn}
                          </p>
                        )}
                      </div>

                      {canManageCategories && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryId(cat.id);
                              setEditCategoryName(cat.nameEn || '');
                              setEditCategoryDesc(cat.descriptionEn || '');
                            }}
                            className="focus-ring inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-elevated px-3 py-1.5 text-xs font-medium text-ink-primary hover:border-accent hover:text-accent sm:min-h-[36px] sm:flex-none"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                            <span>Rename</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            aria-label={`Delete ${cat.nameEn}`}
                            className="focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-muted hover:text-ink-primary sm:min-h-[36px] sm:min-w-[36px]"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2-Column Professional Add/Edit Product Modal with Live Preview */}
      <ProductEditorModal
        product={editingProduct}
        categories={categories}
        currency={currency}
        saving={savingProduct}
        uploadingPhoto={uploadingPhoto}
        onChange={setEditingProduct}
        onUploadPhoto={handlePhotoFileUpload}
        onSubmit={handleSaveProduct}
        onClose={() => setEditingProduct(null)}
      />
    </div>
  );
}
