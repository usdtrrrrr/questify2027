// components/gamification/BadgeUnlockedToast.tsx — Celebratory modal/toast when a badge is unlocked
'use client';

import { useEffect } from 'react';
import { Sparkles, X, Check } from 'lucide-react';
import { Badge } from '@/lib/gamification/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { playBadgeUnlockedSound } from '@/lib/audio/soundEffects';

interface BadgeUnlockedToastProps {
  badge: Badge | null;
  onDismiss: () => void;
}

export function BadgeUnlockedToast({ badge, onDismiss }: BadgeUnlockedToastProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (badge) {
      playBadgeUnlockedSound();
      const timer = setTimeout(() => {
        onDismiss();
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [badge, onDismiss]);

  if (!badge) return null;

  return (
    <div
      id="badge-unlocked-toast"
      className="fixed bottom-6 right-6 z-[120] max-w-md w-full p-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl shadow-2xl border-2 border-amber-400/80 animate-in fade-in slide-in-from-bottom-5 duration-300 flex items-start gap-4"
    >
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-3xl shadow-lg flex-shrink-0 animate-bounce">
        {badge.icon}
      </div>

      <div className="flex-1 min-w-0 pr-2">
        <div className="flex items-center gap-1.5 text-amber-300 text-xs font-black uppercase tracking-wider mb-0.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t('gamification.badgeUnlockedBanner')}</span>
        </div>
        <h4 className="text-base font-black text-white truncate">
          {t(badge.titleKey as any) || badge.fallbackTitle}
        </h4>
        <p className="text-xs text-slate-300 line-clamp-2 mt-0.5">
          {t(badge.descKey as any) || badge.fallbackDesc}
        </p>
      </div>

      <button
        onClick={onDismiss}
        className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
        aria-label="Dismiss badge notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
