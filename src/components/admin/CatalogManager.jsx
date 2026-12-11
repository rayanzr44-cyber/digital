'use client';

import React, { useState } from 'react';
import {
  Package,
  FolderTree,
  Plus,
  Pencil,
  Trash2,
  Upload,
  X,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import ProductArtwork from '@/components/ui/ProductArtwork';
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
      price: '1000',
      quantity: 100,
      image: '',
      categoryId: categories[0]?.id || '',
    });
  };

  const openEditProductEditor = (product) => {
    setErrorMsg('');
    setEditingProduct({
      id: product.id,
      nameEn: product.nameEn || '',
      descriptionEn: product.descriptionEn || '',
      price: String(product.price ?? 0),
      quantity: Number(product.quantity ?? 0),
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

    const parsedPrice = parseFloat(editingProduct.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setErrorMsg('Please enter a valid non-negative price.');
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
          price: parsedPrice,
          quantity: Math.max(0, parseInt(editingProduct.quantity, 10) || 0),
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
                className="liquid-card flex flex-col overflow-hidden rounded-2xl"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line-subtle bg-elevated">
                  <ProductArtwork
                    image={product.image}
                    visualKey={meta.visualKey}
                    alt={product.nameEn}
                  />
                  <span className="absolute left-3 top-3 rounded-full border border-line-strong bg-surface/90 px-2.5 py-0.5 text-[11px] font-medium text-ink-primary backdrop-blur-md">
                    {product.category?.nameEn || 'Uncategorized'}
                  </span>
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

      {/* PRODUCT EDITOR MODAL (Price, Photo Upload/URL, Category, Details) */}
      {editingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit product"
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/70 p-2.5 backdrop-blur-md sm:p-4"
        >
          <div className="liquid-glass-strong max-h-[90vh] w-[95%] max-w-lg overflow-y-auto rounded-2xl border border-line-strong p-5 shadow-2xl sm:w-full sm:p-6">
            <div className="flex items-center justify-between border-b border-line-subtle pb-4">
              <h3 className="text-base font-semibold text-ink-primary">
                {editingProduct.id ? 'Update Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                aria-label="Close product editor"
                className="focus-ring flex h-8 w-8 items-center justify-center rounded-lg border border-line-subtle bg-elevated text-ink-secondary hover:text-ink-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              {/* Product Photo Preview + Upload / URL Controls */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-ink-secondary">
                  Product Photo
                </span>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-line-strong bg-elevated">
                    <ProductArtwork
                      image={editingProduct.image}
                      visualKey={
                        resolveProductMerchandising(editingProduct, 0).visualKey
                      }
                      alt={editingProduct.nameEn || 'Preview'}
                    />
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-elevated px-3 py-2 text-xs font-medium text-ink-primary transition-colors hover:border-accent hover:text-accent">
                        {uploadingPhoto ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            strokeWidth={1.8}
                          />
                        ) : (
                          <Upload className="h-3.5 w-3.5" strokeWidth={1.8} />
                        )}
                        <span>
                          {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                          onChange={handlePhotoFileUpload}
                          disabled={uploadingPhoto}
                          className="sr-only"
                        />
                      </label>

                      {editingProduct.image && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProduct((prev) => ({
                              ...prev,
                              image: '',
                            }))
                          }
                          className="focus-ring rounded-xl border border-line-subtle bg-surface px-2.5 py-2 text-xs text-ink-muted hover:text-ink-primary"
                        >
                          Clear Photo
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={editingProduct.image}
                      onChange={(e) =>
                        setEditingProduct((prev) => ({
                          ...prev,
                          image: e.target.value,
                        }))
                      }
                      placeholder="Or paste image URL (https://... or /uploads/...)"
                      className="focus-ring h-9 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3 text-xs text-ink-primary placeholder:text-ink-muted"
                    />
                  </div>
                </div>
              </div>

              {/* Price & Category Row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-price"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    Price (DZD) *
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({
                        ...prev,
                        price: e.target.value,
                      }))
                    }
                    className="focus-ring num-tabular h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs font-semibold text-ink-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-category"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    Category *
                  </label>
                  <select
                    id="prod-category"
                    required
                    value={editingProduct.categoryId}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({
                        ...prev,
                        categoryId: e.target.value,
                      }))
                    }
                    className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated px-3 text-xs text-ink-primary"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Product Name & Stock */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                    value={editingProduct.nameEn}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({
                        ...prev,
                        nameEn: e.target.value,
                      }))
                    }
                    placeholder="Product title"
                    className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-qty"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    Stock Qty
                  </label>
                  <input
                    id="prod-qty"
                    type="number"
                    min="0"
                    step="1"
                    value={editingProduct.quantity}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({
                        ...prev,
                        quantity: e.target.value,
                      }))
                    }
                    className="focus-ring num-tabular h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="prod-desc"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Description
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  value={editingProduct.descriptionEn}
                  onChange={(e) =>
                    setEditingProduct((prev) => ({
                      ...prev,
                      descriptionEn: e.target.value,
                    }))
                  }
                  className="focus-ring w-full rounded-xl border border-line-subtle bg-elevated/80 p-3 text-xs text-ink-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-line-subtle pt-4">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="focus-ring rounded-xl border border-line-subtle bg-elevated px-4 py-2.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="focus-ring inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {savingProduct ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      strokeWidth={1.9}
                    />
                  ) : (
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
