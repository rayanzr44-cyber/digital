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
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedField } from '@/lib/i18n';

export default function Footer({
  storeName = 'Star Services',
  categories = [],
  onSelectCategory,
}) {
  const { locale, t } = useLanguage();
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
    <footer className="w-full border-t border-line-subtle bg-surface/60">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Structured 4-Column Layout */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand & WhatsApp Fulfillment Statement */}
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/star-services-logo.webp"
                alt={t.brand.logoAlt}
                width={36}
                height={36}
                className="h-9 w-9 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-line-strong"
              />
              <span className="text-sm font-semibold tracking-tight text-ink-primary">
                {storeName}
              </span>
            </div>

            <p className="max-w-xs text-xs leading-relaxed text-ink-secondary">
              {t.footer.statement}
            </p>

            <div className="inline-flex items-center gap-2 rounded-full border border-line-subtle bg-elevated/80 px-3 py-1 text-[11px] text-ink-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span>{t.footer.statusActive}</span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {[
                { label: t.footer.socialAria.source, Icon: GitBranch, href: '#top' },
                { label: t.footer.socialAria.portal, Icon: Terminal, href: '#catalog' },
                { label: t.footer.socialAria.status, Icon: Globe, href: '#catalog' },
                { label: t.footer.socialAria.support, Icon: Mail, href: '#top' },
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

          {/* Column 2: Categories */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-primary">
              {t.footer.categoriesHeading}
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => handleCategoryClick('all')}
                  className="focus-ring text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                >
                  {t.footer.allProducts}
                </button>
              </li>
              {categories.slice(0, 4).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => handleCategoryClick(cat.id)}
                    className="focus-ring text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                  >
                    {getLocalizedField(cat, 'name', locale) || cat.nameEn}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Store Guarantees (No Admin Panel link) */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-primary">
              {t.footer.guaranteesHeading}
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs">
              {t.footer.guarantees.map((guarantee) => (
                <li key={guarantee}>
                  <a
                    href="#catalog"
                    className="focus-ring text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                  >
                    {guarantee}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Deals & Restocks */}
          <div className="lg:col-span-4">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-primary">
              {t.footer.dealsHeading}
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-ink-secondary">
              {t.footer.dealsDescription}
            </p>

            <form onSubmit={handleSubscribe} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.footer.emailPlaceholder}
                aria-label={t.footer.emailAria}
                className="focus-ring min-h-[44px] w-full flex-1 rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted sm:min-h-[40px]"
              />
              <button
                type="submit"
                className="focus-ring inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-elevated px-4 text-xs font-medium text-ink-primary transition-all duration-200 hover:border-accent hover:bg-accent hover:text-accent-fg sm:min-h-[40px] sm:w-auto"
              >
                {subscribed ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>{t.footer.subscribed}</span>
                  </>
                ) : (
                  <span>{t.footer.subscribe}</span>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Bottom Legal & Monochrome Security Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-line-subtle pt-7 text-xs text-ink-muted sm:flex-row">
          <p className="num-tabular">
            &copy; {new Date().getFullYear()} {storeName}. {t.footer.rightsReserved}
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{t.footer.verifiedChecksums}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
              <span>{t.footer.directSupport}</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
