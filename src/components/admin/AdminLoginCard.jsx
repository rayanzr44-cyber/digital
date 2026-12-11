'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  LogIn,
  ArrowLeft,
  AlertCircle,
  Loader2,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

export default function AdminLoginCard({ onAuthenticated }) {
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Invalid credentials.');
      }

      onAuthenticated?.(payload.user);
    } catch (err) {
      setErrorMsg(err?.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden bg-canvas px-4 py-10 text-ink-primary sm:px-6 sm:py-12">
      <div className="mb-6 flex w-[95%] max-w-md items-center justify-between sm:mb-8 sm:w-full">
        <Link
          href="/"
          className="focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line-subtle bg-elevated/70 px-3.5 py-2 text-xs font-medium text-ink-secondary transition-colors duration-200 hover:border-line-strong hover:text-ink-primary sm:min-h-[38px]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>Back to Storefront</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line-subtle bg-elevated/70 text-ink-secondary transition-colors duration-200 hover:text-ink-primary sm:min-h-[38px] sm:min-w-[38px]"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" strokeWidth={1.8} />
          ) : (
            <Moon className="h-4 w-4" strokeWidth={1.8} />
          )}
        </button>
      </div>

      <div className="liquid-glass w-[95%] max-w-md rounded-2xl p-6 shadow-2xl sm:w-full sm:p-7">
        <div className="flex items-center gap-3">
          <img
            src="/star-services-logo.webp"
            alt="Star Services logo"
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-line-strong"
          />
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-ink-primary">
              Admin Panel Access
            </h1>
            <p className="text-xs text-ink-secondary">
              Sign in as Store Owner or assigned Employee
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-line-strong bg-elevated p-3 text-xs text-ink-primary"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                strokeWidth={1.8}
              />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="admin-email"
              className="block text-xs font-medium text-ink-secondary"
            >
              Account Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@domain.com"
              className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-ink-secondary"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="focus-ring mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-xs font-semibold text-accent-fg shadow-sm transition-all duration-200 ease-executive hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.9} />
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" strokeWidth={1.85} />
                <span>Sign In to Admin Panel</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
