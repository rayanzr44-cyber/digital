'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useClientAuth } from '@/context/ClientAuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { cn } from '@/lib/utils';

export function UnifiedAuthCard({
  initialMode = 'login',
  standalone = false,
  verifiedStatus = null,
  onClose,
}) {
  const router = useRouter();
  const {
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    register,
    resendVerification,
  } = useClientAuth();
  const { locale, t } = useLanguage();

  const [localMode, setLocalMode] = useState(initialMode);
  const mode = standalone ? localMode : authModalMode;
  const isRegister = mode === 'register';

  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Email verification pending & resend state
  const [pendingVerifyTarget, setPendingVerifyTarget] = useState('');
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState('');

  useEffect(() => {
    if (verifiedStatus === 'true') {
      setSuccessMsg(t.clientAuth.verifiedSuccessBanner);
      setErrorMsg('');
      setPendingVerifyTarget('');
    } else if (verifiedStatus === 'invalid' || verifiedStatus === 'missing') {
      setErrorMsg(t.clientAuth.verifiedInvalidBanner);
      setSuccessMsg('');
    }
  }, [
    verifiedStatus,
    t.clientAuth.verifiedSuccessBanner,
    t.clientAuth.verifiedInvalidBanner,
  ]);

  const switchMode = (nextMode) => {
    setErrorMsg('');
    setSuccessMsg('');
    setResendFeedback('');
    setPendingVerifyTarget('');
    setShowPassword(false);
    if (standalone) {
      setLocalMode(nextMode);
    } else {
      openAuthModal(nextMode);
    }
  };

  const handleResendVerification = async () => {
    const target = (pendingVerifyTarget || email || identifier).trim();
    if (!target || resending) return;

    setResending(true);
    setResendFeedback('');
    try {
      const payload = await resendVerification(target, locale);
      setResendFeedback(
        payload?.message ||
          (locale === 'ar'
            ? 'تم إرسال رابط التحقق إلى بريدك الإلكتروني.'
            : locale === 'fr'
              ? 'Un nouveau lien de vérification a été envoyé à votre boîte Gmail.'
              : 'A fresh verification email has been sent to your Gmail inbox.')
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Could not resend verification email');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setResendFeedback('');

    if (isRegister) {
      const trimmedUsername = username.trim();
      const trimmedEmail = email.trim().toLowerCase();

      if (!trimmedUsername || trimmedUsername.length < 3) {
        setErrorMsg(
          locale === 'ar'
            ? 'يجب أن يتكون اسم المستخدم من 3 أحرف على الأقل.'
            : locale === 'fr'
              ? "Le nom d'utilisateur doit contenir au moins 3 caractères."
              : 'Username must be at least 3 characters long.'
        );
        return;
      }

      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setErrorMsg(
          locale === 'ar'
            ? 'يرجى إدخال عنوان بريد إلكتروني صالح.'
            : locale === 'fr'
              ? 'Veuillez saisir une adresse e-mail valide.'
              : 'Please enter a valid email address.'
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
        const result = await register(
          trimmedUsername,
          trimmedEmail,
          password,
          locale
        );

        if (result?.requiresVerification) {
          setUsername('');
          setEmail('');
          setPassword('');
          setShowPassword(false);
          setIdentifier(trimmedEmail);
          setPendingVerifyTarget(result.email || trimmedEmail);
          if (standalone) {
            setLocalMode('login');
          } else {
            openAuthModal('login');
          }
          setSuccessMsg(
            result.message ||
              (locale === 'ar'
                ? 'تم إنشاء الحساب! يرجى التحقق من بريدك الإلكتروني لتفعيل حسابك.'
                : locale === 'fr'
                  ? 'Compte créé ! Vérifiez votre boîte Gmail pour activer votre compte.'
                  : 'Account created! Please check your Gmail inbox to verify your account.')
          );
          return;
        }

        setUsername('');
        setEmail('');
        setPassword('');
        if (standalone) {
          router.refresh();
          router.push('/account');
        }
      } catch (err) {
        setErrorMsg(err?.message || 'Registration failed');
        if (err?.requiresVerification) {
          setPendingVerifyTarget(err.email || trimmedEmail);
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Sign In Mode
    const trimmedIdentifier = identifier.trim();
    if (!trimmedIdentifier || trimmedIdentifier.length < 3) {
      setErrorMsg(
        locale === 'ar'
          ? 'يرجى إدخال اسم المستخدم أو البريد الإلكتروني.'
          : locale === 'fr'
            ? "Veuillez saisir votre nom d'utilisateur ou votre email."
            : 'Please enter your username or email.'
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
      const result = await login(trimmedIdentifier, password, locale);
      setIdentifier('');
      setPassword('');
      setPendingVerifyTarget('');
      if (result?.accountType === 'STAFF') {
        window.location.assign('/admin');
        return;
      } else if (standalone) {
        router.refresh();
        router.push('/');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Authentication failed');
      if (err?.code === 'EMAIL_NOT_VERIFIED' || err?.requiresVerification) {
        setPendingVerifyTarget(err.email || trimmedIdentifier);
      } else {
        setPendingVerifyTarget('');
      }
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
        {/* Green Verification / Registration Notice */}
        {successMsg && (
          <div
            role="status"
            className="space-y-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                strokeWidth={2}
              />
              <span>{successMsg}</span>
            </div>

            {pendingVerifyTarget && (
              <div className="pt-1">
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendVerification}
                  className="focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-accent-border bg-accent px-3 py-1.5 text-[11px] font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {resending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                      <span>{t.clientAuth.resendingVerification}</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>{t.clientAuth.resendVerificationBtn}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Error & Unverified Login Notice */}
        {errorMsg && (
          <div
            role="alert"
            className="space-y-2.5 rounded-xl border border-accent-border bg-accent-soft p-3.5 text-xs font-medium text-ink-primary"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                strokeWidth={1.9}
              />
              <span>{errorMsg}</span>
            </div>

            {pendingVerifyTarget && !successMsg && (
              <div className="pt-1">
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendVerification}
                  className="focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-accent-border bg-accent px-3 py-1.5 text-[11px] font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {resending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                      <span>{t.clientAuth.resendingVerification}</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>{t.clientAuth.resendVerificationBtn}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {resendFeedback && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs font-medium text-emerald-700 dark:text-emerald-300"
          >
            <Mail
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              strokeWidth={1.9}
            />
            <span>{resendFeedback}</span>
          </div>
        )}

        {isRegister ? (
          <>
            <div className="space-y-1.5">
              <label
                htmlFor="unified-auth-username"
                className="block text-xs font-medium text-ink-secondary"
              >
                {t.clientAuth.usernameLabel}
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  strokeWidth={1.8}
                />
                <input
                  id="unified-auth-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={32}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.clientAuth.usernamePlaceholder}
                  className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 ps-10 pe-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="unified-auth-email"
                className="block text-xs font-medium text-ink-secondary"
              >
                {t.clientAuth.emailLabel}
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  strokeWidth={1.8}
                />
                <input
                  id="unified-auth-email"
                  type="email"
                  required
                  maxLength={120}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.clientAuth.emailPlaceholder}
                  className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 ps-10 pe-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
                />
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="unified-auth-identifier"
              className="block text-xs font-medium text-ink-secondary"
            >
              {t.clientAuth.identifierLabel}
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.8}
              />
              <input
                id="unified-auth-identifier"
                type="text"
                required
                minLength={3}
                maxLength={120}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t.clientAuth.identifierPlaceholder}
                className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 ps-10 pe-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
              />
            </div>
          </div>
        )}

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
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.clientAuth.passwordPlaceholder}
              className="focus-ring h-11 w-full rounded-xl border border-line-subtle bg-elevated/80 ps-10 pe-11 text-xs text-ink-primary placeholder:text-ink-muted"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? t.clientAuth.hidePassword
                  : t.clientAuth.showPassword
              }
              title={
                showPassword
                  ? t.clientAuth.hidePassword
                  : t.clientAuth.showPassword
              }
              className="focus-ring absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink-primary"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" strokeWidth={1.85} />
              ) : (
                <Eye className="h-4 w-4" strokeWidth={1.85} />
              )}
            </button>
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
