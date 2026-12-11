'use client';

import React from 'react';
import { SearchX, RotateCcw } from 'lucide-react';
import ProductCard from './ProductCard';
import ProductSkeleton from '@/components/ui/ProductSkeleton';

export default function ProductGrid({
  products = [],
  loading = false,
  currency = 'DZD',
  onResetFilters,
}) {
  if (loading) {
    return <ProductSkeleton count={8} />;
  }

  if (!products.length) {
    return (
      <div className="liquid-glass flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line-strong bg-elevated text-ink-muted">
          <SearchX className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <h3 className="mt-4 text-base font-semibold tracking-tight text-ink-primary">
          No matching products found
        </h3>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-secondary">
          Adjust your search query or reset active category filters to browse
          all Star Services subscriptions and gaming accounts.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="focus-ring mt-5 inline-flex items-center gap-2 rounded-xl border border-line-strong bg-elevated px-4 py-2.5 text-xs font-medium text-ink-primary transition-colors duration-200 hover:border-accent-border hover:text-accent"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>Reset All Filters</span>
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          index={index}
          currency={currency}
        />
      ))}
    </div>
  );
}
