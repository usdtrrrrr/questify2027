// components/gamification/GamificationProfileSection.tsx — Streaks, Badges Gallery, and Sound Settings for Profile
'use client';

import { useState } from 'react';
import {
  Flame,
  Trophy,
  Sparkles,
  Lock,
  CheckCircle2,
  Volume2,
  VolumeX,
  Play,
  Calendar,
  Zap,
  Award
} from 'lucide-react';
import { useGamification } from '@/hooks/useGamification';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Badge, GamificationData } from '@/lib/gamification/types';

interface GamificationProfileSectionProps {
  className?: string;
  gamification?: GamificationData | null;
}

export function GamificationProfileSection({
  className = '',
  gamification: propGamification,
}: GamificationProfileSectionProps) {
  const { t } = useLanguage();
  const { gamification: hookGamification, loading } = useGamification();
  const gamification = propGamification ?? hookGamification;
  const { soundEnabled, toggleSound, playCorrect, playBadgeUnlocked } = useSoundEffects();
  const [badgeFilter, setBadgeFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [selectedBadge, setSelectedBadge] = useState<Badge | null>(null);

  if (loading && !gamification) {
    return (
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm animate-pulse mb-6">
        <div className="h-6 w-48 bg-slate-200 rounded-lg mb-4" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-24 bg-slate-100 rounded-2xl" />
          <div className="h-24 bg-slate-100 rounded-2xl" />
          <div className="h-24 bg-slate-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  const streak = gamification?.streak || {
    currentStreak: 0,
    longestStreak: 0,
    activeDaysCount: 0,
    isActiveToday: false,
    lastActiveDate: null,
    dates: []
  };

  const badges = gamification?.badges || [];
  const filteredBadges = badges.filter(b => {
    if (badgeFilter === 'unlocked') return b.unlocked;
    if (badgeFilter === 'locked') return !b.unlocked;
    return true;
  });

  const unlockedCount = gamification?.unlockedBadgesCount || 0;
  const totalCount = gamification?.totalBadgesCount || badges.length;
  const levelNumber = gamification?.levelNumber || 1;
  const levelTitle = gamification?.levelTitle || 'Novice Explorer';
  const xpCurrent = gamification?.xpForCurrentLevel || 0;
  const xpMax = gamification?.xpToNextLevel || 300;
  const xpPercent = Math.min(100, Math.round((xpCurrent / xpMax) * 100));

  return (
    <div className={`space-y-6 ${className}`} id="gamification-profile-section">
      {/* 1. Daily Streak & Level Overview Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm" id="streak-summary-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center font-bold shadow-xs">
              <Flame className="w-4 h-4 fill-white" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900" id="streak-overview-heading">
                {t('gamification.streakCardHeading')}
              </h2>
              <p className="text-xs text-slate-500">{t('gamification.streakCardSubtitle')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                streak.isActiveToday
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  streak.isActiveToday ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'
                }`}
              />
              {streak.isActiveToday
                ? t('gamification.statusActiveToday')
                : t('gamification.statusNeedsPractice')}
            </span>
          </div>
        </div>

        {/* Streak Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6" id="streak-metrics-grid">
          {/* Current Streak */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-50/70 to-amber-50/50 border border-orange-200/70 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0">
              <Flame className="w-5 h-5 fill-orange-500" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-600">{t('gamification.currentStreak')}</div>
              <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5">
                {streak.currentStreak}{' '}
                <span className="text-sm font-bold text-orange-600">
                  {streak.currentStreak === 1 ? t('gamification.day') : t('gamification.days')}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                {streak.isActiveToday ? t('gamification.streakExtendedToday') : t('gamification.practiceTodayToExtend')}
              </div>
            </div>
          </div>

          {/* Longest Streak */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100/70 text-amber-700 flex items-center justify-center flex-shrink-0">
              <Zap className="w-5 h-5 fill-amber-500 text-amber-500" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-600">{t('gamification.longestStreak')}</div>
              <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5">
                {streak.longestStreak}{' '}
                <span className="text-sm font-bold text-slate-500">
                  {streak.longestStreak === 1 ? t('gamification.day') : t('gamification.days')}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                {t('gamification.allTimePersonalBest')}
              </div>
            </div>
          </div>

          {/* Total Active Days */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-100/70 text-indigo-700 flex items-center justify-center flex-shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-600">{t('gamification.totalActiveDays')}</div>
              <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5">
                {streak.activeDaysCount}{' '}
                <span className="text-sm font-bold text-slate-500">
                  {streak.activeDaysCount === 1 ? t('gamification.day') : t('gamification.days')}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                {streak.lastActiveDate
                  ? `${t('gamification.lastActive')}: ${streak.lastActiveDate}`
                  : t('gamification.noSessionsYet')}
              </div>
            </div>
          </div>
        </div>

        {/* Level & XP Progress Bar */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/60 to-purple-50/40 border border-indigo-100 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black">
                {levelNumber}
              </div>
              <span className="text-xs font-black text-slate-900">
                {levelTitle} ({t('gamification.level')} {levelNumber})
              </span>
            </div>
            <span className="text-xs font-bold text-indigo-600">
              {xpCurrent} / {xpMax} XP
            </span>
          </div>

          <div className="w-full bg-slate-200/70 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${xpPercent}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium">
            <span>{t('gamification.xpHint')}</span>
            <span>{t('gamification.nextLevelIn', { xp: xpMax - xpCurrent })}</span>
          </div>
        </div>
      </div>

      {/* 2. Badges & Achievements Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm" id="badges-gallery-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900" id="badges-gallery-heading">
                {t('gamification.badgesGalleryHeading')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('gamification.badgesUnlockedCount', { unlocked: unlockedCount, total: totalCount })}
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
            <button
              onClick={() => setBadgeFilter('all')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                badgeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {t('common.all')} ({totalCount})
            </button>
            <button
              onClick={() => setBadgeFilter('unlocked')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                badgeFilter === 'unlocked'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {t('gamification.unlocked')} ({unlockedCount})
            </button>
            <button
              onClick={() => setBadgeFilter('locked')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                badgeFilter === 'locked'
                  ? 'bg-white text-slate-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {t('gamification.locked')} ({totalCount - unlockedCount})
            </button>
          </div>
        </div>

        {/* Badges Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" id="badges-grid">
          {filteredBadges.map(badge => {
            const pct = Math.min(
              100,
              Math.round((badge.progress.current / badge.progress.max) * 100)
            );

            return (
              <div
                key={badge.id}
                onClick={() => setSelectedBadge(badge)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                  badge.unlocked
                    ? 'bg-gradient-to-br from-amber-50/40 via-white to-slate-50/50 border-amber-200/90 shadow-xs hover:border-amber-400 hover:shadow-md'
                    : 'bg-slate-50/50 border-slate-200/60 opacity-75 hover:opacity-100 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-xs ${
                        badge.unlocked
                          ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white'
                          : 'bg-slate-200/70 text-slate-400'
                      }`}
                    >
                      {badge.unlocked ? badge.icon : <Lock className="w-5 h-5 text-slate-400" />}
                    </div>

                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                        badge.unlocked
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {badge.unlocked ? t('gamification.badgeUnlocked') : t('gamification.inProgress')}
                    </span>
                  </div>

                  <h3 className="text-sm font-black text-slate-900 leading-snug">
                    {t(badge.titleKey as any) || badge.fallbackTitle}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                    {t(badge.descKey as any) || badge.fallbackDesc}
                  </p>
                </div>

                {/* Progress bar */}
                <div className="mt-3 pt-2.5 border-t border-slate-100">
                  <div className="flex justify-between items-center text-[11px] font-bold text-slate-600 mb-1">
                    <span>{t('gamification.progress')}</span>
                    <span>
                      {badge.progress.current} / {badge.progress.max} {badge.progress.unit}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        badge.unlocked
                          ? 'bg-amber-500'
                          : 'bg-indigo-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Audio & Sound Feedback Settings Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm" id="sound-settings-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900" id="sound-settings-heading">
                {t('gamification.soundSettingsHeading')}
              </h2>
              <p className="text-xs text-slate-500">{t('gamification.soundSettingsSubtitle')}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleSound}
              id="sound-toggle-btn"
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                soundEnabled
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{t('gamification.soundEnabled')}</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>{t('gamification.soundMuted')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
          <p className="text-xs text-slate-600">
            {t('gamification.soundEffectsDescription')}
          </p>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={playCorrect}
              disabled={!soundEnabled}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors"
            >
              <Play className="w-3 h-3 text-emerald-600 fill-emerald-600" />
              <span>{t('gamification.testChime')}</span>
            </button>
            <button
              onClick={playBadgeUnlocked}
              disabled={!soundEnabled}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors"
            >
              <Play className="w-3 h-3 text-amber-500 fill-amber-500" />
              <span>{t('gamification.testFanfare')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
