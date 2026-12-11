'use client';

import React, { useState } from 'react';
import {
  GitBranch,
  Globe,
  Terminal,
  Mail,
  ShieldCheck,
  MessageSquare,
  Check,
  ArrowUpRight,
} from 'lucide-react';

export default function Footer({
  storeName = 'Star Services',
  categories = [],
  onSelectCategory,
}) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
    window.setTimeout(() => setSubscribed(false), 3000);
  };

  const handleCategoryClick = (categoryId) => {
    onSelectCategory?.(categoryId);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="border-t border-line-subtle bg-surface/60">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Structured 4-Column Layout — Adapted from 21st.dev MVPBlocks Footer Column (#4508) */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand & Monochrome SVG Icons */}
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/star-services-logo.webp"
                alt="Star Services logo"
                width={36}
                height={36}
                className="h-9 w-9 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-line-strong"
              />
              <span className="text-sm font-semibold tracking-tight text-ink-primary">
                {storeName}
              </span>
            </div>

            <p className="max-w-xs text-xs leading-relaxed text-ink-secondary">
              Official-grade digital subscriptions, creative AI tools, and
              gaming accounts delivered with instant PDF order tickets and
              direct WhatsApp support.
            </p>

            <div className="inline-flex items-center gap-2 rounded-full border border-line-subtle bg-elevated/80 px-3 py-1 text-[11px] text-ink-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span>Instant Delivery Active</span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {[
                { label: 'Source Repository', Icon: GitBranch, href: '#top' },
                { label: 'Developer Portal', Icon: Terminal, href: '/api' },
                { label: 'Global Status', Icon: Globe, href: '#catalog' },
                { label: 'Enterprise Support', Icon: Mail, href: '#top' },
              ].map(({ label, Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-elevated/60 text-ink-muted transition-colors duration-200 hover:border-line-strong hover:text-ink-primary"
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </a>
              ))}
            </div>
          </div>

          {/* Column 2: Collections */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-primary">
              Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => handleCategoryClick('all')}
                  className="focus-ring text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                >
                  All Products
                </button>
              </li>
              {categories.slice(0, 4).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => handleCategoryClick(cat.id)}
                    className="focus-ring text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                  >
                    {cat.nameEn}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Architecture & API */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-primary">
              Store Guarantees
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <a
                  href="#catalog"
                  className="focus-ring text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                >
                  Instant Digital Delivery
                </a>
              </li>
              <li>
                <a
                  href="#catalog"
                  className="focus-ring text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                >
                  Full Period Warranty
                </a>
              </li>
              <li>
                <a
                  href="#catalog"
                  className="focus-ring text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                >
                  Instant PDF Order Tickets
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  className="focus-ring inline-flex items-center gap-1 text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                >
                  <span>Admin Panel</span>
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Release Notes Dispatch */}
          <div className="lg:col-span-4">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-primary">
              Deals &amp; Restocks
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-ink-secondary">
              Get notified on new gaming accounts, subscription drops, and
              limited-time DZD offers.
            </p>

            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                aria-label="Email for release notes"
                className="focus-ring h-10 flex-1 rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
              />
              <button
                type="submit"
                className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-elevated px-4 text-xs font-medium text-ink-primary transition-all duration-200 hover:border-accent hover:bg-accent hover:text-accent-fg"
              >
                {subscribed ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Subscribed</span>
                  </>
                ) : (
                  <span>Subscribe</span>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Bottom Legal & Monochrome Security Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-line-subtle pt-7 text-xs text-ink-muted sm:flex-row">
          <p className="num-tabular">
            &copy; {new Date().getFullYear()} {storeName}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Verified Checksums</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Direct WhatsApp Finalization</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
