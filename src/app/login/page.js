'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Globe, Moon, Sun } from 'lucide-react';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import { ClientAuthProvider } from '@/context/ClientAuthContext';
import { UnifiedAuthCard } from '@/components/store/ClientAuthModal';
import { LOCALE_OPTIONS } from '@/lib/i18n';
import { cn } from '@/lib/utils';

function LoginCardWithParams() {
  const searchParams = useSearchParams();
  const verifiedStatus = searchParams?.get('verified') || null;
  const modeParam = searchParams?.get('mode');
  const initialMode = modeParam === 'register' ? 'register' : 'login';

  return (
    <UnifiedAuthCard
      standalone
      initialMode={initialMode}
      verifiedStatus={verifiedStatus}
    />
  );
}

function UnifiedLoginScreen() {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, isRtl, t } = useLanguage();

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden bg-canvas px-4 py-10 text-ink-primary sm:px-6">
      <div className="mb-6 flex w-[95%] max-w-md items-center justify-between gap-2 sm:w-full">
        <Link
          href="/"
          className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line-subtle bg-elevated/70 px-3.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary sm:min-h-[38px]"
        >
          <ArrowLeft
            className={cn('h-3.5 w-3.5', isRtl && 'rotate-180')}
            strokeWidth={1.8}
          />
          <span>{t.orderChat.backToStore}</span>
        </Link>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center gap-0.5 rounded-xl border border-line-subtle bg-elevated/70 p-1">
            <Globe
              className="mx-1 hidden h-3.5 w-3.5 text-accent sm:block"
              strokeWidth={1.8}
            />
            {LOCALE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLocale(opt.code)}
                className={cn(
                  'focus-ring min-h-[32px] rounded-lg px-2 py-1 font-mono text-[10px] font-semibold uppercase transition-colors',
                  locale === opt.code
                    ? 'bg-accent text-accent-fg'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark
            }
            className="focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line-subtle bg-elevated/70 text-ink-secondary transition-colors hover:text-ink-primary sm:min-h-[38px] sm:min-w-[38px]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={1.8} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.8} />
            )}
          </button>
        </div>
      </div>

      <Suspense fallback={<UnifiedAuthCard standalone />}>
        <LoginCardWithParams />
      </Suspense>
    </div>
  );
}

export default function UnifiedLoginPage() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ClientAuthProvider>
          <UnifiedLoginScreen />
        </ClientAuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
