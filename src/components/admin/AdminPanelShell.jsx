'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Menu,
  X,
  UserCheck,
} from 'lucide-react';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import SellerOrdersManager from './SellerOrdersManager';
import ClientsAnalyticsManager from './ClientsAnalyticsManager';
import AnalyticsSection from './AnalyticsSection';
import CatalogManager from './CatalogManager';
import StaffRoleManager from './StaffRoleManager';
import NotificationBell from '@/components/ui/NotificationBell';
import { ROLE_LABELS } from '@/lib/permissions';
import { cn } from '@/lib/utils';

function AdminWorkspace({ initialUser = null }) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState(initialUser);
  const [checkingAuth, setCheckingAuth] = useState(!initialUser);

  const initialCanMsg =
    initialUser?.role === 'OWNER' || initialUser?.canHandleMessages === true;
  const [activeTab, setActiveTab] = useState(
    initialCanMsg ? 'orders' : 'analytics'
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [jumpOrderId, setJumpOrderId] = useState(null);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [storeName, setStoreName] = useState('Star Services');
  const [currency, setCurrency] = useState('DZD');

  const loadCatalogAndSettings = useCallback(async () => {
    try {
      const [prodRes, catRes, setRes] = await Promise.all([
        fetch('/api/products?includeInactive=1', { cache: 'no-store' }),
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
          if (mounted) {
            if (payload?.accountType === 'STAFF' && payload?.user) {
              setUser(payload.user);
              const hasMsgAccess =
                payload.user.role === 'OWNER' ||
                payload.user.canHandleMessages === true;
              setActiveTab((prev) =>
                prev === 'orders' && !hasMsgAccess ? 'analytics' : prev
              );
            } else {
              setUser(null);
              router.replace('/');
            }
          }
        } else if (mounted) {
          setUser(null);
          router.replace('/');
        }
      } catch {
        if (mounted && !initialUser) {
          router.replace('/');
        }
      } finally {
        if (mounted) setCheckingAuth(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [initialUser, router]);

  useEffect(() => {
    if (user && user.accountType === 'STAFF') {
      loadCatalogAndSettings();
    }
  }, [user, loadCatalogAndSettings]);

  // Close collapsible mobile sidebar on Escape
  useEffect(() => {
    if (!sidebarOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  const canAccessMessages =
    Boolean(user) &&
    user.accountType === 'STAFF' &&
    (user.role === 'OWNER' || user.canHandleMessages === true);

  // Strictly ONLY OWNER sees Staff / Role management
  const canManageStaff =
    Boolean(user) && user.accountType === 'STAFF' && user.role === 'OWNER';

  // Keep pending badge synced every 5s ONLY for authorized users
  useEffect(() => {
    if (!user || !canAccessMessages || activeTab === 'orders') return;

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
  }, [user, canAccessMessages, activeTab]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setSidebarOpen(false);
      window.location.assign('/');
    }
  };

  if (checkingAuth || !user || user.accountType !== 'STAFF') {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-canvas text-ink-secondary">
        <div className="flex items-center gap-2.5 text-xs">
          <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={1.9} />
          <span>Loading workspace...</span>
        </div>
      </div>
    );
  }

  let resolvedTab = activeTab;
  if (resolvedTab === 'orders' && !canAccessMessages) {
    resolvedTab = 'analytics';
  }
  if (resolvedTab === 'staff' && !canManageStaff) {
    resolvedTab = 'analytics';
  }

  const navItems = [
    ...(canAccessMessages
      ? [
          {
            id: 'orders',
            label: 'Messages / Order Chat',
            Icon: MessageSquare,
            badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
          },
        ]
      : []),
    { id: 'clients', label: 'Clients', Icon: UserCheck, badge: null },
    { id: 'analytics', label: 'Analytics', Icon: BarChart3, badge: null },
    { id: 'catalog', label: 'Catalog Management', Icon: Package, badge: null },
    ...(canManageStaff
      ? [{ id: 'staff', label: 'Employees & Roles', Icon: Users, badge: null }]
      : []),
  ];

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand Block */}
        <div className="flex items-center justify-between gap-2 border-b border-line-subtle pb-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/star-services-logo.webp"
              alt="Star Services logo"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-line-strong"
            />
            <div className="min-w-0">
              <span className="block truncate text-sm font-semibold tracking-tight text-ink-primary">
                {storeName}
              </span>
              <span className="block truncate font-mono text-[10px] uppercase tracking-widest text-accent">
                {ROLE_LABELS[user.role] || user.role}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="focus-ring flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-line-subtle bg-elevated text-ink-secondary hover:text-ink-primary lg:hidden"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Dashboard sections" className="space-y-1.5">
          {navItems.map(({ id, label, Icon, badge }) => {
            const active = resolvedTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTab(id)}
                className={cn(
                  'focus-ring flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-all duration-200',
                  active
                    ? 'bg-accent text-accent-fg shadow-sm'
                    : 'text-ink-secondary hover:bg-elevated hover:text-ink-primary'
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.85} />
                  <span className="truncate">{label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={cn(
                      'num-tabular inline-flex h-5 min-w-[1.25rem] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold',
                      active
                        ? 'bg-navy text-[#F8F7F4]'
                        : 'bg-accent text-accent-fg'
                    )}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Actions inside Sidebar */}
      <div className="space-y-2 border-t border-line-subtle pt-4">
        <div className="flex items-center gap-2 rounded-xl border border-line-subtle bg-elevated/60 px-3 py-2 text-[11px] text-ink-secondary">
          <Shield className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.8} />
          <span className="truncate">{user.name}</span>
        </div>

        <Link
          href="/"
          className="focus-ring flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-line-subtle bg-elevated/60 px-3.5 text-xs font-medium text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>Back to Storefront</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="focus-ring flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-line-subtle bg-elevated/60 px-3.5 text-xs font-medium text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary"
        >
          <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-canvas text-ink-primary">
      {/* Desktop Persistent Sidebar (lg+) */}
      <aside className="liquid-glass-strong sticky top-0 hidden h-screen w-64 shrink-0 border-e border-line-subtle lg:block">
        {sidebarContent}
      </aside>

      {/* Collapsible Mobile & Tablet Sidebar Drawer (< lg) */}
      <div
        aria-hidden={!sidebarOpen}
        className={cn(
          'fixed inset-0 z-50 transition-all duration-300 lg:hidden',
          sidebarOpen ? 'pointer-events-auto' : 'pointer-events-none'
        )}
      >
        <div
          onClick={() => setSidebarOpen(false)}
          className={cn(
            'fixed inset-0 bg-canvas/70 backdrop-blur-md transition-opacity duration-300',
            sidebarOpen ? 'opacity-100' : 'opacity-0'
          )}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation sidebar"
          className={cn(
            'liquid-glass-strong fixed inset-y-0 start-0 z-10 w-[84%] max-w-xs overflow-y-auto border-e border-line-strong shadow-2xl transition-transform duration-300 ease-executive',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          )}
        >
          {sidebarContent}
        </aside>
      </div>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Sticky Top Bar */}
        <header className="liquid-glass-strong sticky top-0 z-30 border-b border-line-subtle">
          <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="focus-ring flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary lg:hidden"
              >
                <Menu className="h-5 w-5" strokeWidth={1.8} />
              </button>

              <div className="min-w-0">
                <span className="block truncate text-sm font-semibold tracking-tight text-ink-primary sm:text-base">
                  {resolvedTab === 'orders'
                    ? 'Messages & Order Chat'
                    : resolvedTab === 'clients'
                      ? 'Registered Clients & Purchase History'
                      : resolvedTab === 'analytics'
                        ? 'Users & Visitors Analytics'
                        : resolvedTab === 'staff' && canManageStaff
                          ? 'Employees & Role Assignment'
                          : 'Catalog Management'}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {canAccessMessages && (
                <NotificationBell
                  scope="seller"
                  enabled={canAccessMessages}
                  onSelectOrder={(orderId) => {
                    setJumpOrderId(orderId);
                    setActiveTab('orders');
                  }}
                />
              )}

              {canAccessMessages &&
                pendingOrdersCount > 0 &&
                resolvedTab !== 'orders' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-accent-border bg-accent-soft px-3 text-xs font-semibold text-accent"
                  >
                    <MessageSquare className="h-3.5 w-3.5" strokeWidth={2} />
                    <span className="num-tabular">{pendingOrdersCount} pending</span>
                  </button>
                )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-secondary transition-colors duration-200 hover:text-ink-primary sm:min-h-[38px] sm:min-w-[38px]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" strokeWidth={1.8} />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={1.8} />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
                {resolvedTab === 'orders'
                  ? 'Messages & Order Chat'
                  : resolvedTab === 'clients'
                    ? 'Registered Clients & Spending'
                    : resolvedTab === 'analytics'
                      ? 'Users & Visitors Analytics'
                      : resolvedTab === 'staff' && canManageStaff
                        ? 'Employees & Role Assignment'
                        : 'Catalog Management'}
              </h1>
              <p className="mt-1 text-xs text-ink-secondary sm:text-sm">
                {resolvedTab === 'orders'
                  ? 'Accept incoming orders in real time, chat directly with clients, and mark orders completed.'
                  : resolvedTab === 'clients'
                    ? 'Inspect registered client usernames, total visits, order counts, and lifetime DZD spend.'
                    : resolvedTab === 'analytics'
                      ? 'Live tracked storefront visitors, registered accounts, and client growth over time.'
                      : resolvedTab === 'staff' && canManageStaff
                        ? 'Create employee accounts, assign roles, and control Messages Access permissions.'
                        : 'Manage product pricing, live discounts, photos, and catalog categories.'}
              </p>
            </div>
          </div>

          {resolvedTab === 'orders' && canAccessMessages ? (
            <SellerOrdersManager
              currentUser={user}
              currency={currency}
              onPendingCountChange={setPendingOrdersCount}
              externalSelectedOrderId={jumpOrderId}
              onClearExternalOrder={() => setJumpOrderId(null)}
            />
          ) : resolvedTab === 'clients' ? (
            <ClientsAnalyticsManager
              currency={currency}
              canAccessMessages={canAccessMessages}
              onOpenOrderChat={(orderId) => {
                setJumpOrderId(orderId);
                setActiveTab('orders');
              }}
            />
          ) : resolvedTab === 'analytics' ? (
            <AnalyticsSection />
          ) : resolvedTab === 'staff' && canManageStaff ? (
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
    </div>
  );
}

export default function AdminPanelShell({ initialUser = null }) {
  return (
    <ThemeProvider>
      <AdminWorkspace initialUser={initialUser} />
    </ThemeProvider>
  );
}
