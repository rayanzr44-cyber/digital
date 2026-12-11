'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Package,
  Users,
  LogOut,
  Sun,
  Moon,
  ArrowLeft,
  Loader2,
  Shield,
  MessageSquare,
} from 'lucide-react';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import AdminLoginCard from './AdminLoginCard';
import SellerOrdersManager from './SellerOrdersManager';
import AnalyticsSection from './AnalyticsSection';
import CatalogManager from './CatalogManager';
import StaffRoleManager from './StaffRoleManager';
import { PERMISSIONS, ROLE_LABELS, hasPermission } from '@/lib/permissions';
import { cn } from '@/lib/utils';

function AdminWorkspace() {
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'analytics' | 'catalog' | 'staff'
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [storeName, setStoreName] = useState('Star Services');
  const [currency, setCurrency] = useState('DZD');

  const loadCatalogAndSettings = useCallback(async () => {
    try {
      const [prodRes, catRes, setRes] = await Promise.all([
        fetch('/api/products', { cache: 'no-store' }),
        fetch('/api/categories', { cache: 'no-store' }),
        fetch('/api/settings', { cache: 'no-store' }),
      ]);

      if (prodRes.ok) {
        const prods = await prodRes.json();
        if (Array.isArray(prods)) setProducts(prods);
      }
      if (catRes.ok) {
        const cats = await catRes.json();
        if (Array.isArray(cats)) setCategories(cats);
      }
      if (setRes.ok) {
        const settings = await setRes.json();
        if (Array.isArray(settings)) {
          const map = Object.fromEntries(
            settings.map((s) => [s.key, s.value])
          );
          if (map.store_name) setStoreName(map.store_name);
          if (map.currency) setCurrency(map.currency);
        }
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (res.ok) {
          const payload = await res.json();
          if (mounted && payload?.user) {
            setUser(payload.user);
          }
        }
      } catch {
        // Unauthenticated
      } finally {
        if (mounted) setCheckingAuth(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      loadCatalogAndSettings();
    }
  }, [user, loadCatalogAndSettings]);

  // Keep pending badge synced every 5s even when viewing another admin tab
  useEffect(() => {
    if (!user || activeTab === 'orders') return;

    let active = true;
    const pollPending = async () => {
      try {
        const res = await fetch('/api/orders?status=PENDING', {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data)) {
          setPendingOrdersCount(data.length);
        }
      } catch {
        // Non-blocking badge poll
      }
    };

    pollPending();
    const timer = window.setInterval(pollPending, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user, activeTab]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setActiveTab('orders');
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-ink-secondary">
        <div className="flex items-center gap-2.5 text-xs">
          <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={1.9} />
          <span>Verifying Admin Session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AdminLoginCard
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
        }}
      />
    );
  }

  const canManageStaff = hasPermission(user, PERMISSIONS.MANAGE_USERS);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-primary">
      {/* Sticky Frosted Admin Header */}
      <header className="liquid-glass-strong sticky top-0 z-40 border-b border-line-subtle">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-2.5">
              <img
                src="/star-services-logo.webp"
                alt="Star Services logo"
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-line-strong"
              />
              <div>
                <span className="block text-sm font-semibold tracking-tight text-ink-primary">
                  {storeName} Admin
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-accent">
                  {ROLE_LABELS[user.role] || user.role}
                </span>
              </div>
            </div>

            {/* Section Tabs */}
            <nav
              aria-label="Admin sections"
              className="hidden items-center gap-1 rounded-full border border-line-subtle bg-elevated/60 p-1 md:flex"
            >
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={cn(
                  'focus-ring inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
                  activeTab === 'orders'
                    ? 'bg-accent text-accent-fg shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>Orders &amp; Chat</span>
                {pendingOrdersCount > 0 && (
                  <span
                    className={cn(
                      'num-tabular inline-flex h-4 min-w-[1.1rem] items-center justify-center rounded-full px-1 text-[10px] font-semibold',
                      activeTab === 'orders'
                        ? 'bg-navy text-[#F8F7F4]'
                        : 'bg-accent text-accent-fg'
                    )}
                  >
                    {pendingOrdersCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className={cn(
                  'focus-ring inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
                  activeTab === 'analytics'
                    ? 'bg-accent text-accent-fg shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>Analytics</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('catalog')}
                className={cn(
                  'focus-ring inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
                  activeTab === 'catalog'
                    ? 'bg-accent text-accent-fg shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                <Package className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>Catalog</span>
              </button>

              {canManageStaff && (
                <button
                  type="button"
                  onClick={() => setActiveTab('staff')}
                  className={cn(
                    'focus-ring inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
                    activeTab === 'staff'
                      ? 'bg-accent text-accent-fg shadow-sm'
                      : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  <Users className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>Employees</span>
                </button>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-line-subtle bg-elevated/60 px-3 text-xs font-medium text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span className="hidden lg:inline">Storefront</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-secondary transition-colors duration-200 hover:text-ink-primary"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" strokeWidth={1.8} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.8} />
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-line-subtle bg-elevated/60 px-3 text-xs font-medium text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="flex items-center gap-1.5 border-t border-line-subtle px-4 py-2 md:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={cn(
              'focus-ring inline-flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-medium',
              activeTab === 'orders'
                ? 'bg-accent text-accent-fg'
                : 'bg-elevated text-ink-secondary'
            )}
          >
            <span>Orders</span>
            {pendingOrdersCount > 0 && (
              <span className="num-tabular rounded-full bg-navy px-1.5 text-[10px] text-[#F8F7F4]">
                {pendingOrdersCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={cn(
              'focus-ring flex-1 rounded-xl py-1.5 text-xs font-medium',
              activeTab === 'analytics'
                ? 'bg-accent text-accent-fg'
                : 'bg-elevated text-ink-secondary'
            )}
          >
            Analytics
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={cn(
              'focus-ring flex-1 rounded-xl py-1.5 text-xs font-medium',
              activeTab === 'catalog'
                ? 'bg-accent text-accent-fg'
                : 'bg-elevated text-ink-secondary'
            )}
          >
            Catalog
          </button>
          {canManageStaff && (
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className={cn(
                'focus-ring flex-1 rounded-xl py-1.5 text-xs font-medium',
                activeTab === 'staff'
                  ? 'bg-accent text-accent-fg'
                  : 'bg-elevated text-ink-secondary'
              )}
            >
              Team
            </button>
          )}
        </div>
      </header>

      {/* Main Admin Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
              {activeTab === 'orders'
                ? 'Live Orders & Seller Chat'
                : activeTab === 'analytics'
                  ? 'Users & Visitors Analytics'
                  : activeTab === 'staff' && canManageStaff
                    ? 'Employees & Role Assignment'
                    : 'Catalog Management'}
            </h1>
            <p className="mt-1 text-xs text-ink-secondary">
              {activeTab === 'orders'
                ? 'Accept incoming orders in real time, chat directly with clients, and mark orders completed.'
                : activeTab === 'analytics'
                  ? 'Live tracked storefront visitors, registered accounts, and client growth over time.'
                  : activeTab === 'staff' && canManageStaff
                    ? 'Create employee accounts, assign roles and positions, and control catalog permissions.'
                    : 'Update product prices, product photos, and catalog categories.'}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start rounded-full border border-line-subtle bg-elevated/70 px-3 py-1 text-xs text-ink-secondary sm:self-auto">
            <Shield className="h-3.5 w-3.5 text-accent" strokeWidth={1.8} />
            <span>Signed in as {user.name}</span>
          </div>
        </div>

        {activeTab === 'orders' ? (
          <SellerOrdersManager
            currentUser={user}
            currency={currency}
            onPendingCountChange={setPendingOrdersCount}
          />
        ) : activeTab === 'analytics' ? (
          <AnalyticsSection />
        ) : activeTab === 'staff' && canManageStaff ? (
          <StaffRoleManager currentUser={user} />
        ) : (
          <CatalogManager
            user={user}
            products={products}
            categories={categories}
            currency={currency}
            onRefresh={loadCatalogAndSettings}
          />
        )}
      </main>
    </div>
  );
}

export default function AdminPanelShell() {
  return (
    <ThemeProvider>
      <AdminWorkspace />
    </ThemeProvider>
  );
}
