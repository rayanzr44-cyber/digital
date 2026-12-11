'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpDown, Check, ChevronDown, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { cn } from '@/lib/utils';

const SORT_KEYS = ['featured', 'price-asc', 'price-desc', 'newest'];

export default function FilterSortBar({
  sortBy = 'featured',
  onSortChange,
  searchQuery = '',
  onClearSearch,
  filteredCount = 0,
}) {
  const { t } = useLanguage();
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

  const sortOptions = SORT_KEYS.map((value) => ({
    value,
    label: t.catalog.sortOptions[value],
  }));

  const currentSortLabel =
    sortOptions.find((opt) => opt.value === sortBy)?.label ||
    sortOptions[0].label;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="num-tabular text-xs text-ink-muted">
          {t.catalog.showing}{' '}
          <strong className="font-semibold text-ink-primary">
            {filteredCount}
          </strong>{' '}
          {filteredCount === 1
            ? t.catalog.productSingular
            : t.catalog.productPlural}
        </span>

        {searchQuery && (
          <span className="inline-flex items-center gap-2 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-xs text-ink-primary">
            <span className="text-ink-secondary">{t.catalog.queryLabel}</span>
            <strong className="font-semibold">&ldquo;{searchQuery}&rdquo;</strong>
            <button
              type="button"
              onClick={onClearSearch}
              aria-label={t.catalog.clearQueryAria}
              className="focus-ring rounded-full p-0.5 text-ink-secondary transition-colors hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </span>
        )}
      </div>

      <div ref={dropdownRef} className="relative w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={dropdownOpen}
          className="focus-ring liquid-glass inline-flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl px-3.5 text-xs font-semibold text-ink-primary transition-all duration-200 ease-executive hover:border-line-strong sm:min-h-[40px] sm:w-auto sm:justify-start"
        >
          <span className="inline-flex items-center gap-2">
            <ArrowUpDown
              className="h-3.5 w-3.5 text-accent"
              strokeWidth={1.85}
            />
            <span className="text-ink-muted">{t.catalog.sortLabel}</span>
            <span>{currentSortLabel}</span>
          </span>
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
            aria-label={t.catalog.sortAria}
            className="liquid-glass-strong absolute end-0 z-30 mt-2 w-full min-w-[14rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-line-strong p-1.5 shadow-2xl transition-all duration-200 sm:w-56"
          >
            {sortOptions.map((opt) => {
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
                      'focus-ring flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-xs transition-colors duration-150',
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
