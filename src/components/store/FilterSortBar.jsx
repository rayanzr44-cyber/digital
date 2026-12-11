'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpDown, Check, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Best Sellers' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest Arrivals' },
];

export default function FilterSortBar({
  sortBy = 'featured',
  onSortChange,
  searchQuery = '',
  onClearSearch,
  filteredCount = 0,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label ||
    SORT_OPTIONS[0].label;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="num-tabular text-xs text-ink-muted">
          Showing{' '}
          <strong className="font-semibold text-ink-primary">
            {filteredCount}
          </strong>{' '}
          {filteredCount === 1 ? 'product' : 'products'}
        </span>

        {searchQuery && (
          <span className="inline-flex items-center gap-2 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-xs text-ink-primary">
            <span className="text-ink-secondary">Query:</span>
            <strong className="font-semibold">&ldquo;{searchQuery}&rdquo;</strong>
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search query"
              className="focus-ring rounded-full p-0.5 text-ink-secondary transition-colors hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </span>
        )}
      </div>

      <div ref={dropdownRef} className="relative">
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={dropdownOpen}
          className="focus-ring liquid-glass inline-flex h-10 items-center gap-2.5 rounded-xl px-3.5 text-xs font-semibold text-ink-primary transition-all duration-200 ease-executive hover:border-line-strong"
        >
          <ArrowUpDown
            className="h-3.5 w-3.5 text-accent"
            strokeWidth={1.85}
          />
          <span className="text-ink-muted">Sort:</span>
          <span>{currentSortLabel}</span>
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 text-ink-muted transition-transform duration-200',
              dropdownOpen ? 'rotate-180 text-accent' : ''
            )}
            strokeWidth={1.85}
          />
        </button>

        {dropdownOpen && (
          <ul
            role="listbox"
            aria-label="Sort products"
            className="liquid-glass-strong absolute right-0 z-30 mt-2 w-56 origin-top-right rounded-2xl border border-line-strong p-1.5 shadow-2xl transition-all duration-200"
          >
            {SORT_OPTIONS.map((opt) => {
              const active = sortBy === opt.value;
              return (
                <li key={opt.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onSortChange?.(opt.value);
                      setDropdownOpen(false);
                    }}
                    className={cn(
                      'focus-ring flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition-colors duration-150',
                      active
                        ? 'bg-accent-soft font-semibold text-accent'
                        : 'text-ink-secondary hover:bg-elevated hover:text-ink-primary'
                    )}
                  >
                    <span>{opt.label}</span>
                    {active && (
                      <Check
                        className="h-3.5 w-3.5 text-accent"
                        strokeWidth={2}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
