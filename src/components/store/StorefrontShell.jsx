'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ThemeProvider } from '@/context/ThemeContext';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import { CartProvider } from '@/context/CartContext';
import { ClientAuthProvider } from '@/context/ClientAuthContext';
import Navbar from './Navbar';
import HeroSection from './HeroSection';
import FilterSortBar from './FilterSortBar';
import ProductGrid from './ProductGrid';
import CartDrawer from './CartDrawer';
import ClientAuthModal from './ClientAuthModal';
import Footer from './Footer';
import { cn } from '@/lib/utils';

function StorefrontContent({
  initialProducts = [],
  initialCategories = [],
  storeName = 'Star Services',
  currency = 'DZD',
}) {
  const { t } = useLanguage();
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Record real storefront visit once per browser session
  useEffect(() => {
    try {
      const sessionKey = 'star-services-visit-tracked';
      if (window.sessionStorage.getItem(sessionKey)) return;
      window.sessionStorage.setItem(sessionKey, '1');

      let visitorKey = window.localStorage.getItem('star-services-vid');
      if (!visitorKey) {
        visitorKey = `v_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 10)}`;
        window.localStorage.setItem('star-services-vid', visitorKey);
      }

      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorKey,
          path: window.location.pathname || '/',
        }),
        keepalive: true,
      }).catch(() => {
        // Non-blocking analytics call
      });
    } catch {
      // Ignore restricted storage environments
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch('/api/products', { cache: 'no-store' }),
        fetch('/api/categories', { cache: 'no-store' }),
      ]);
      if (prodRes.ok) {
        const nextProducts = await prodRes.json();
        if (Array.isArray(nextProducts)) setProducts(nextProducts);
      }
      if (catRes.ok) {
        const nextCategories = await catRes.json();
        if (Array.isArray(nextCategories)) setCategories(nextCategories);
      }
    } catch {
      // Keep existing SSR catalog on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const product of products) {
      if (product.categoryId) {
        counts[product.categoryId] = (counts[product.categoryId] || 0) + 1;
      }
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const matching = products.filter((product) => {
      if (product.isActive === false) {
        return false;
      }
      if (activeCategory !== 'all' && product.categoryId !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;

      const haystack = [
        product.nameEn,
        product.nameFr,
        product.nameAr,
        product.descriptionEn,
        product.descriptionFr,
        product.descriptionAr,
        product.category?.nameEn,
        product.category?.nameFr,
        product.category?.nameAr,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });

    const sorted = [...matching];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'newest') {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );
    }

    return sorted;
  }, [products, activeCategory, searchQuery, sortBy]);

  const handleResetFilters = () => {
    setActiveCategory('all');
    setSearchQuery('');
    setSortBy('featured');
  };

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-canvas text-ink-primary">
      <Navbar
        storeName={storeName}
        categories={categories}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="flex-1">
        {/* 1. Hero Area: Continuous App Logo Bar + Compact Category Pills */}
        <HeroSection
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          totalCount={products.length}
          categoryCounts={categoryCounts}
        />

        {/* 2. Full Responsive Product Grid */}
        <section
          id="catalog"
          aria-labelledby="catalog-heading"
          className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
        >
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="min-w-0">
              <span className="font-mono text-[11px] uppercase tracking-widest text-accent">
                {t.catalog.eyebrow}
              </span>
              <h2
                id="catalog-heading"
                className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl lg:text-4xl"
              >
                {t.catalog.heading}
              </h2>
            </div>

            <button
              type="button"
              onClick={refreshCatalog}
              disabled={loading}
              aria-label={t.catalog.syncInventoryAria}
              className="focus-ring liquid-glass inline-flex min-h-[44px] items-center gap-2 self-start rounded-xl px-4 py-2 text-xs font-medium text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary sm:min-h-[38px] sm:self-auto"
            >
              <RefreshCw
                className={cn(
                  'h-3.5 w-3.5',
                  loading ? 'animate-spin text-accent' : ''
                )}
                strokeWidth={1.8}
              />
              <span>{t.catalog.syncInventory}</span>
            </button>
          </div>

          <div className="mb-7">
            <FilterSortBar
              sortBy={sortBy}
              onSortChange={setSortBy}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              filteredCount={filteredProducts.length}
            />
          </div>

          <ProductGrid
            products={filteredProducts}
            loading={loading}
            currency={currency}
            onResetFilters={handleResetFilters}
          />
        </section>
      </main>

      <Footer
        storeName={storeName}
        categories={categories}
        onSelectCategory={setActiveCategory}
      />

      <CartDrawer
        currency={currency}
        onOrderCompleted={() => {
          refreshCatalog();
        }}
      />

      <ClientAuthModal />
    </div>
  );
}

export default function StorefrontShell(props) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ClientAuthProvider>
          <CartProvider>
            <StorefrontContent {...props} />
          </CartProvider>
        </ClientAuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
