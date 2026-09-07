'use client';

import React from 'react';
import { useLanguage, Locale } from '@/lib/i18n/LanguageContext';
import { Globe } from 'lucide-react';

interface LanguageToggleProps {
  variant?: 'navbar' | 'light' | 'compact';
  className?: string;
}

export function LanguageToggle({ variant = 'navbar', className = '' }: LanguageToggleProps) {
  const { locale, setLocale } = useLanguage();

  if (variant === 'navbar') {
    return (
      <div
        className={`inline-flex items-center p-0.5 bg-indigo-950/40 border border-indigo-400/30 rounded-xl text-xs font-bold shadow-inner ${className}`}
        role="group"
        aria-label="Language Selector"
      >
        <button
          type="button"
          onClick={() => setLocale('en')}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-all cursor-pointer ${
            locale === 'en'
              ? 'bg-white text-[#4F46E5] shadow-xs font-black'
              : 'text-indigo-200 hover:text-white hover:bg-white/10'
          }`}
          title="Switch to English"
        >
          <span className="text-xs">🇬🇧</span>
          <span className="text-[11px] uppercase tracking-wider">EN</span>
        </button>

        <button
          type="button"
          onClick={() => setLocale('vi')}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-all cursor-pointer ${
            locale === 'vi'
              ? 'bg-white text-[#4F46E5] shadow-xs font-black'
              : 'text-indigo-200 hover:text-white hover:bg-white/10'
          }`}
          title="Chuyển sang Tiếng Việt"
        >
          <span className="text-xs">🇻🇳</span>
          <span className="text-[11px] uppercase tracking-wider">VI</span>
        </button>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <button
          type="button"
          onClick={() => setLocale(locale === 'en' ? 'vi' : 'en')}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-gray-200"
        >
          <Globe className="w-3.5 h-3.5 text-gray-500" />
          <span>{locale === 'en' ? '🇬🇧 English' : '🇻🇳 Tiếng Việt'}</span>
        </button>
      </div>
    );
  }

  // Light variant (for white backgrounds / drawers / forms)
  return (
    <div
      className={`inline-flex items-center p-1 bg-gray-100 border border-gray-200 rounded-xl text-xs font-bold ${className}`}
      role="group"
      aria-label="Language Selector"
    >
      <button
        type="button"
        onClick={() => setLocale('en')}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
          locale === 'en'
            ? 'bg-white text-[#4F46E5] shadow-xs font-extrabold border border-gray-200/50'
            : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'
        }`}
      >
        <span>🇬🇧</span>
        <span>English</span>
      </button>

      <button
        type="button"
        onClick={() => setLocale('vi')}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
          locale === 'vi'
            ? 'bg-white text-[#4F46E5] shadow-xs font-extrabold border border-gray-200/50'
            : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'
        }`}
      >
        <span>🇻🇳</span>
        <span>Tiếng Việt</span>
      </button>
    </div>
  );
}
