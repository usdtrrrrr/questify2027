'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { en, TranslationDictionary } from './locales/en';
import { vi } from './locales/vi';

export type Locale = 'en' | 'vi';

interface LanguageContextType {
  locale: Locale;
  setLocale: (newLocale: Locale) => void;
  toggleLanguage: () => void;
  t: (path: string, params?: Record<string, string | number>, fallback?: string) => string;
}

const dictionaries: Record<Locale, TranslationDictionary> = {
  en,
  vi
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function getNestedValue(obj: any, path: string): string | undefined {
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current === undefined || current === null) return undefined;
    current = current[part];
  }
  return typeof current === 'string' ? current : undefined;
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

function setCookie(name: string, value: string, days: number = 365) {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function getInitialClientLocale(): Locale {
  if (typeof document === 'undefined') return 'en';

  // 1. Check Cookie
  const cookieLocale = getCookie('locale') as Locale | null;
  if (cookieLocale === 'en' || cookieLocale === 'vi') {
    return cookieLocale;
  }

  // 2. Check LocalStorage
  try {
    const stored = localStorage.getItem('app_locale') as Locale | null;
    if (stored === 'en' || stored === 'vi') {
      return stored;
    }
  } catch {
    // Ignore localStorage errors
  }

  return 'en';
}

export function LanguageProvider({
  children,
  initialLocale = 'en'
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const { data: session } = useSession();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  // Sync client-side language preference after initial hydration
  useEffect(() => {
    const timer = setTimeout(() => {
      const saved = getInitialClientLocale();
      if (saved && saved !== initialLocale) {
        setLocaleState(saved);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [initialLocale]);

  const setLocale = useCallback(
    (newLocale: Locale) => {
      setLocaleState(newLocale);

      // Save to cookie (for SSR / next requests)
      setCookie('locale', newLocale);

      // Save to localStorage
      try {
        localStorage.setItem('app_locale', newLocale);
      } catch {
        // Ignore
      }

      // Sync to user profile in MongoDB if logged in
      if (session?.user) {
        fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ preferredLanguage: newLocale })
        }).catch((err) => {
          console.error('Failed to sync language preference to profile', err);
        });
      }
    },
    [session]
  );

  const toggleLanguage = useCallback(() => {
    setLocale(locale === 'en' ? 'vi' : 'en');
  }, [locale, setLocale]);

  // Translation helper function with nested fallback and template replacement
  const t = useCallback(
    (path: string, params?: Record<string, string | number>, fallback?: string): string => {
      const activeDict = dictionaries[locale] || dictionaries.en;
      let text = getNestedValue(activeDict, path);

      // Fallback to English if translation is missing in current language
      if (!text && locale !== 'en') {
        text = getNestedValue(dictionaries.en, path);
      }

      // If still not found, return fallback if provided, otherwise the path key
      if (!text) {
        return fallback !== undefined ? fallback : path;
      }

      // Replace interpolated parameters: {key}
      if (params) {
        Object.entries(params).forEach(([key, val]) => {
          text = (text as string).replace(new RegExp(`\\{${key}\\}`, 'g'), String(val));
        });
      }

      return text;
    },
    [locale]
  );

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      toggleLanguage,
      t
    }),
    [locale, setLocale, toggleLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
