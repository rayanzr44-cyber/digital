import React from 'react';
import ProductSkeleton from '@/components/ui/ProductSkeleton';

export default function Loading() {
  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <div className="h-16 border-b border-line-subtle bg-surface/60" />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-14 space-y-4">
          <div className="h-6 w-52 rounded-full skeleton-shimmer" />
          <div className="h-12 w-3/5 max-w-xl rounded-2xl skeleton-shimmer" />
          <div className="h-5 w-2/5 max-w-md rounded-xl skeleton-shimmer" />
        </div>
        <ProductSkeleton count={8} />
      </div>
    </div>
  );
}
