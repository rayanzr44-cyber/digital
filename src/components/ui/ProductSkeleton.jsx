'use client';

import React from 'react';

export default function ProductSkeleton({ count = 8 }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4"
      aria-busy="true"
      aria-label="Loading products"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col overflow-hidden rounded-2xl border border-line-subtle bg-surface"
        >
          <div className="aspect-[4/3] w-full skeleton-shimmer" />
          <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
            <div className="space-y-2.5">
              <div className="h-3 w-20 rounded-full skeleton-shimmer" />
              <div className="h-5 w-4/5 rounded-lg skeleton-shimmer" />
              <div className="h-3.5 w-full rounded-md skeleton-shimmer" />
              <div className="h-3.5 w-2/3 rounded-md skeleton-shimmer" />
            </div>
            <div className="flex items-center justify-between border-t border-line-subtle pt-4">
              <div className="h-6 w-20 rounded-lg skeleton-shimmer" />
              <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
