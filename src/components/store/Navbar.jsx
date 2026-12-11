'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ShoppingBag,
  Sun,
  Moon,
  X,
  Menu,
  Command,
  Shield,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useCart } from '@/context/CartContext';
import { cn } from '@/lib/utils';

export default function Navbar({
  storeName = 'Star Services',
  categories = [],
  activeCategory = 'all',
  onSelectCategory,
  searchQuery = '',
  onSearchChange,
}) {
  const { theme, toggleTheme } = useTheme();
  const { totalItems, hydrated, openCart } = useCart();

  const [searchExpanded, setSearchExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const searchInputRef = useRef(null);
  const searchContainerRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (searchQuery && !searchExpanded) {
      setSearchExpanded(true);
    }
  }, [searchQuery, searchExpanded]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchExpanded(true);
        window.setTimeout(() => {
          searchInputRef.current?.focus();
        }, 40);
      } else if (event.key === 'Escape') {
        if (searchExpanded && !searchQuery) {
          setSearchExpanded(false);
        }
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchExpanded, searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        searchExpanded &&
        !searchQuery &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setSearchExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchExpanded, searchQuery]);

  const handleOpenSearch = () => {
    setSearchExpanded(true);
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 40);
  };

  const handleCategoryJump = (categoryId) => {
    onSelectCategory?.(categoryId);
    setMobileMenuOpen(false);
    const heroEl = document.getElementById('top');
    if (heroEl) {
      heroEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navCategories = [
    { id: 'all', nameEn: 'All' },
    ...categories.slice(0, 4),
  ];

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-all duration-300 ease-executive',
        scrolled
          ? 'liquid-glass-strong border-b border-line-subtle shadow-sm'
          : 'border-b border-line-subtle bg-canvas/75 backdrop-blur-xl'
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <div className="flex items-center gap-6 lg:gap-8">
          <a
            href="#top"
            className="focus-ring group flex items-center gap-2.5 rounded-xl py-1"
          >
            <img
              src="/star-services-logo.webp"
              alt="Star Services logo"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-line-strong transition-all duration-200 group-hover:scale-105 group-hover:ring-accent"
            />
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-ink-primary">
                {storeName}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                DIGITAL STORE
              </span>
            </div>
          </a>

          {/* Category Links (Desktop) — Adapted from 21st.dev Liquid Glass Navbar */}
          <nav
            aria-label="Store categories"
            className="hidden items-center gap-1 rounded-full border border-line-subtle bg-elevated/60 p-1 md:flex"
          >
            {navCategories.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryJump(cat.id)}
                  className={cn(
                    'focus-ring relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ease-executive',
                    isActive
                      ? 'bg-surface text-ink-primary shadow-sm ring-1 ring-line-strong'
                      : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  {cat.nameEn}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Controls: Expandable Search + Theme Toggle + Cart Trigger */}
        <div className="flex items-center gap-2">
          {/* Expandable Search Bar — Adapted from 21st.dev Header with Search */}
          <div ref={searchContainerRef} className="relative flex items-center">
            {searchExpanded ? (
              <div className="flex h-10 w-48 items-center gap-2 rounded-xl border border-accent-border bg-elevated/90 px-3 shadow-sm transition-all duration-300 ease-executive sm:w-64 lg:w-72">
                <Search
                  className="h-4 w-4 shrink-0 text-accent"
                  strokeWidth={1.8}
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange?.(e.target.value);
                    const catalogEl = document.getElementById('catalog');
                    if (catalogEl && window.scrollY < 160) {
                      catalogEl.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                    }
                  }}
                  placeholder="Search Netflix, Spotify, Canva, games..."
                  aria-label="Search products"
                  className="w-full bg-transparent text-xs text-ink-primary placeholder:text-ink-muted focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (searchQuery) {
                      onSearchChange?.('');
                      searchInputRef.current?.focus();
                    } else {
                      setSearchExpanded(false);
                    }
                  }}
                  aria-label="Clear or close search"
                  className="focus-ring flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors duration-200 hover:bg-surface hover:text-ink-primary"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleOpenSearch}
                aria-label="Open product search"
                className="focus-ring flex h-10 items-center gap-2.5 rounded-xl border border-line-subtle bg-elevated/60 px-3 text-xs text-ink-secondary transition-all duration-200 ease-executive hover:border-line-strong hover:bg-elevated hover:text-ink-primary"
              >
                <Search className="h-4 w-4" strokeWidth={1.8} />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden items-center gap-0.5 rounded-md border border-line-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-muted lg:inline-flex">
                  <Command className="h-2.5 w-2.5" strokeWidth={1.8} />
                  <span>K</span>
                </kbd>
              </button>
            )}
          </div>

          {/* Admin Panel Link */}
          <Link
            href="/admin"
            aria-label="Open Admin Panel"
            title="Admin Panel"
            className="focus-ring flex h-10 items-center gap-1.5 rounded-xl border border-line-subtle bg-elevated/60 px-3 text-xs font-medium text-ink-secondary transition-all duration-200 ease-executive hover:border-line-strong hover:bg-elevated hover:text-ink-primary"
          >
            <Shield className="h-4 w-4" strokeWidth={1.8} />
            <span className="hidden lg:inline">Admin</span>
          </Link>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="focus-ring flex h-10 w-10 items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-secondary transition-all duration-200 ease-executive hover:border-line-strong hover:bg-elevated hover:text-ink-primary"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 transition-transform duration-200 hover:rotate-12" strokeWidth={1.8} />
            ) : (
              <Moon className="h-4 w-4 transition-transform duration-200 hover:-rotate-12" strokeWidth={1.8} />
            )}
          </button>

          {/* Cart Trigger with Minimal Tabular Numeric Badge */}
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open shopping cart${hydrated && totalItems > 0 ? `, ${totalItems} items` : ''}`}
            className="focus-ring group relative flex h-10 items-center gap-2 rounded-xl border border-line-subtle bg-elevated/60 px-3 text-xs font-medium text-ink-primary transition-all duration-200 ease-executive hover:border-accent-border hover:bg-elevated"
          >
            <ShoppingBag
              className="h-4 w-4 text-ink-secondary transition-colors duration-200 group-hover:text-accent"
              strokeWidth={1.8}
            />
            <span className="hidden sm:inline">Cart</span>
            <span
              className={cn(
                'num-tabular inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold transition-all duration-200',
                hydrated && totalItems > 0
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'border border-line-subtle bg-surface text-ink-muted'
              )}
            >
              {hydrated ? totalItems : 0}
            </span>
          </button>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle category menu"
            className="focus-ring flex h-10 w-10 items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-secondary transition-colors duration-200 hover:text-ink-primary md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" strokeWidth={1.8} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.8} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Panel */}
      {mobileMenuOpen && (
        <div className="border-t border-line-subtle bg-surface/95 px-4 py-3 backdrop-blur-xl md:hidden">
          <div className="flex flex-wrap gap-2">
            {navCategories.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryJump(cat.id)}
                  className={cn(
                    'focus-ring rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
                    isActive
                      ? 'bg-accent text-accent-fg'
                      : 'border border-line-subtle bg-elevated text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  {cat.nameEn}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
