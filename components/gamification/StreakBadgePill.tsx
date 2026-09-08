// components/gamification/StreakBadgePill.tsx — Flame streak counter badge for navigation and headers
'use client';

import { Flame } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useGamification } from '@/hooks/useGamification';

interface StreakBadgePillProps {
  className?: string;
  onClick?: () => void;
}

export function StreakBadgePill({ className = '', onClick }: StreakBadgePillProps) {
  const { t } = useLanguage();
  const { gamification, loading } = useGamification();

  if (loading || !gamification) {
    return null;
  }

  const streak = gamification.streak;
  const count = streak.currentStreak;
  const isActiveToday = streak.isActiveToday;

  return (
    <div
      onClick={onClick}
      id="navbar-streak-pill"
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer select-none ${
        count > 0
          ? isActiveToday
            ? 'bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-red-500/15 text-orange-600 border border-orange-300/60 hover:border-orange-400 shadow-xs'
            : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
          : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
      } ${className}`}
      title={
        count > 0
          ? `${count} ${count === 1 ? t('gamification.dayStreakSingular') : t('gamification.dayStreakPlural')} (${
              isActiveToday ? t('gamification.activeToday') : t('gamification.practiceTodayToKeep')
            })`
          : t('gamification.startStreakPrompt')
      }
    >
      <Flame
        className={`w-4 h-4 ${
          count > 0
            ? isActiveToday
              ? 'text-orange-500 animate-pulse fill-orange-500'
              : 'text-amber-500 fill-amber-500'
            : 'text-slate-400'
        }`}
      />
      <span>
        {count} {count === 1 ? t('gamification.dayStreakShortSingular') : t('gamification.dayStreakShortPlural')}
      </span>
    </div>
  );
}
