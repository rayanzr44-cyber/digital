'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEFAULT_LOCALE,
  getDictionary,
  getLocaleDir,
  normalizeLocale,
} from '@/lib/i18n';

const STORAGE_KEY = 'star-services-locale';

const LanguageContext = createContext({
  locale: DEFAULT_LOCALE,
  dir: 'ltr',
  isRtl: false,
  t: getDictionary(DEFAULT_LOCALE),
  setLocale: () => {},
});

function applyLocaleToDocument(locale) {
  if (typeof document === 'undefined') return;
  const dir = getLocaleDir(locale);
  document.documentElement.setAttribute('lang', locale);
  document.documentElement.setAttribute('dir', dir);
}

export function LanguageProvider({ children }) {
  const [locale, setLocaleState] = useState(DEFAULT_LOCALE);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const initial = normalizeLocale(saved || DEFAULT_LOCALE);
      setLocaleState(initial);
      applyLocaleToDocument(initial);
    } catch {
      applyLocaleToDocument(DEFAULT_LOCALE);
    }
  }, []);

  const setLocale = useCallback((nextLocale) => {
    const resolved = normalizeLocale(nextLocale);
    setLocaleState(resolved);
    applyLocaleToDocument(resolved);
    try {
      window.localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      // Ignore storage write errors in restricted browsing modes
    }
  }, []);

  const value = useMemo(() => {
    const dir = getLocaleDir(locale);
    return {
      locale,
      dir,
      isRtl: dir === 'rtl',
      t: getDictionary(locale),
      setLocale,
    };
  }, [locale, setLocale]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
