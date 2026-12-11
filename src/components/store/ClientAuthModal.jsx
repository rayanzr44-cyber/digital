'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  User,
  Lock,
  LogIn,
  UserPlus,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useClientAuth } from '@/context/ClientAuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { cn } from '@/lib/utils';

export function UnifiedAuthCard({
  initialMode = 'login',
  standalone = false,
  onClose,
}) {
  const router = useRouter();
  const {
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    register,
  } = useClientAuth();
  const { locale, t } = useLanguage();

  const [localMode, setLocalMode] = useState(initialMode);
  const mode = standalone ? localMode : authModalMode;
  const isRegister = mode === 'register';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const switchMode = (nextMode) => {
    setErrorMsg('');
    if (standalone) {
      setLocalMode(nextMode);
    } else {
      openAuthModal(nextMode);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    const trimmedIdentifier = identifier.trim();
    if (!trimmedIdentifier || trimmedIdentifier.length < 3) {
      setErrorMsg(
        locale === 'ar'
          ? 'يرجى إدخال اسم مستخدم (3 أحرف على الأقل) أو بريد إلكتروني صالح.'
          : locale === 'fr'
            ? 'Veuillez saisir un nom d’utilisateur (min. 3 caractères) ou un e-mail valide.'
            : 'Please enter a username (at least 3 characters) or a valid email address.'
      );
      return;
    }

    if (!password || password.length < 6) {
      setErrorMsg(
        locale === 'ar'
          ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
          : locale === 'fr'
            ? 'Le mot de passe doit contenir au moins 6 caractères.'
            : 'Password must be at least 6 characters long.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register(trimmedIdentifier, password, locale);
        setIdentifier('');
        setPassword('');
        if (standalone) {
          router.refresh();
          router.push('/account');
        }
      } else {
        const result = await login(trimmedIdentifier, password, locale);
        setIdentifier('');
        setPassword('');
        if (result?.accountType === 'STAFF') {
          window.location.assign('/admin');
          return;
        } else if (standalone) {
          router.refresh();
          router.push('/');
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="liquid-glass-strong relative z-10 max-h-[90vh] w-[95%] max-w-md overflow-y-auto rounded-3xl border border-line-strong p-6 shadow-2xl sm:w-full">
      <div className="flex items-start justify-between gap-3 border-b border-line-subtle pb-4">
        <div className="flex items-center gap-3">
          <img
            src="/star-services-logo.webp"
            alt={t.brand.logoAlt}
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-line-strong"
          />
          <div>
            <h2 className="text-base font-semibold tracking-tight text-ink-primary">
              {isRegister
                ? t.clientAuth.registerTitle
                : t.clientAuth.signInTitle}
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-secondary">
              {t.clientAuth.subtitle}
            </p>
          </div>
        </div>

        {!standalone && (
          <button
            type="button"
            onClick={onClose || closeAuthModal}
            aria-label="Close"
            className="focus-ring flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-line-subtle bg-elevated text-ink-secondary transition-colors hover:text-ink-primary"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        )}
      </div>

      {/* Mode Switcher Tabs */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-line-subtle bg-elevated/70 p-1">
        <button
          type="button"
          onClick={() => switchMode('login')}
          className={cn(
            'focus-ring min-h-[38px] rounded-lg text-xs font-semibold transition-all duration-150',
            !isRegister
              ? 'bg-accent text-accent-fg shadow-sm'
              : 'text-ink-secondary hover:text-ink-primary'
          )}
        >
          {t.clientAuth.switchToSignIn}
        </button>
        <button
          type="button"
          onClick={() => switchMode('register')}
          className={cn(
            'focus-ring min-h-[38px] rounded-lg text-xs font-semibold transition-all duration-150',
            isRegister
              ? 'bg-accent text-accent-fg shadow-sm'
              : 'text-ink-secondary hover:text-ink-primary'
          )}
        >
          {t.clientAuth.switchToRegister}
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-accent-border bg-accent-soft p-3 text-xs font-medium text-ink-primary"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              strokeWidth={1.9}
            />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="unified-auth-identifier"
            className="block text-xs font-medium text-ink-secondary"
          >
            {t.clientAuth.identifierLabel || t.clientAuth.usernameLabel}
          </label>
          <div className="relative">
            <User
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.8}
            />
            <input
              id="unified-auth-identifier"
              type="text"
              dir="ltr"
              required
              minLength={3}
              maxLength={120}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={
                t.clientAuth.identifierPlaceholder ||
                t.clientAuth.usernamePlaceholder
              }
              className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 ps-10 pe-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="unified-auth-password"
            className="block text-xs font-medium text-ink-secondary"
          >
            {t.clientAuth.passwordLabel}
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.8}
            />
            <input
              id="unified-auth-password"
              type="password"
              dir="ltr"
              required
              minLength={6}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.clientAuth.passwordPlaceholder}
              className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 ps-10 pe-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="focus-ring flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-xs font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.9} />
              <span>
                {isRegister
                  ? t.clientAuth.registering
                  : t.clientAuth.signingIn}
              </span>
            </>
          ) : isRegister ? (
            <>
              <UserPlus className="h-4 w-4" strokeWidth={1.85} />
              <span>{t.clientAuth.registerBtn}</span>
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" strokeWidth={1.85} />
              <span>{t.clientAuth.signInBtn}</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

export default function ClientAuthModal() {
  const { authModalOpen, closeAuthModal } = useClientAuth();

  useEffect(() => {
    if (!authModalOpen) return;
    const handleKey = (event) => {
      if (event.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/75 p-3 backdrop-blur-md">
      <div
        onClick={closeAuthModal}
        className="fixed inset-0"
        aria-hidden="true"
      />
      <UnifiedAuthCard onClose={closeAuthModal} />
    </div>
  );
}
