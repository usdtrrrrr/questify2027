// components/quest/QuestHeader.tsx — Top header bar with timer, progress, preview banner, and badges for quest runner
'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, Award, Zap, Menu, Eye } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestTimer } from './QuestTimer';

interface QuestHeaderProps {
  testId: string;
  activeMode: 'train' | 'test' | 'perfect' | null;
  currentIndex: number;
  totalQuestions: number;
  category?: string;
  streak: number;
  perfectResetCount: number;
  timerFormattedTime: string;
  timerIsUnderTwoMinutes: boolean;
  timerIsExpired: boolean;
  isPreview?: boolean;
  onOpenSidebar: () => void;
}

export function QuestHeader({
  testId,
  activeMode,
  currentIndex,
  totalQuestions,
  category,
  streak,
  perfectResetCount,
  timerFormattedTime,
  timerIsUnderTwoMinutes,
  timerIsExpired,
  isPreview,
  onOpenSidebar
}: QuestHeaderProps) {
  const { t } = useLanguage();
  const progressPercent = totalQuestions > 0 ? ((currentIndex + 1) / totalQuestions) * 100 : 0;

  return (
    <header className="mb-8">
      {/* Amber Preview Mode Notification Banner */}
      {isPreview && (
        <div
          id="preview-mode-banner"
          className="mb-4 p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 rounded-2xl flex items-center justify-between gap-3 text-amber-900 dark:text-amber-200 text-xs font-semibold animate-in fade-in"
        >
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>{t('quests.previewBannerTitle')}:</strong> {t('quests.previewBannerSubtitle')}
            </span>
          </div>
          <span className="px-2 py-0.5 bg-amber-200/60 dark:bg-amber-800 text-amber-900 dark:text-amber-100 rounded-md text-[10px] font-bold uppercase tracking-wider shrink-0">
            {t('quests.previewBadge')}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <Link
          href="/quests"
          className="text-xs font-bold text-primary hover:text-primary transition-colors flex items-center gap-1"
          id="exit-quest-btn"
        >
          ← {t('questRunner.backToQuests')}
        </Link>
        <div className="flex items-center gap-2">
          {isPreview && (
            <span
              id="preview-mode-pill"
              className="px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800 text-[10px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1"
            >
              <Eye className="w-2.5 h-2.5" />
              <span>{t('quests.previewBadge')}</span>
            </span>
          )}

          {activeMode === 'train' ? (
            <span
              className="px-2.5 py-0.5 bg-primary/10 border border-primary/20 text-primary text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1"
              id="train-mode-pill"
            >
              <BookOpen className="w-3 h-3" /> {t('questRunner.modeTrainBadge')}
            </span>
          ) : activeMode === 'perfect' ? (
            <span
              className="px-2.5 py-0.5 bg-warning/10 border border-warning/20 text-warning-foreground text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1"
              id="perfect-mode-pill"
            >
              <Zap className="w-3 h-3" /> {t('quests.perfectModeBadge') || 'Chế độ Hoàn Hảo'}
            </span>
          ) : (
            <span
              className="px-2.5 py-0.5 bg-accent/10 border border-accent/20 text-accent text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1"
              id="test-mode-pill"
            >
              <Award className="w-3 h-3" /> {t('questRunner.modeTestBadge')}
            </span>
          )}

          {activeMode && (
            <QuestTimer
              formattedTime={timerFormattedTime}
              mode={activeMode}
              isUnderTwoMinutes={timerIsUnderTwoMinutes}
              isExpired={timerIsExpired}
            />
          )}

          {activeMode === 'perfect' && perfectResetCount > 0 && (
            <span
              id="perfect-reset-badge"
              className="px-2 py-0.5 bg-rose-100 text-rose-700 border border-rose-300 rounded-full text-[11px] font-bold tracking-tight shadow-xs animate-in zoom-in-75"
            >
              Reset: x{perfectResetCount}
            </span>
          )}

          {streak > 0 && (activeMode === 'train' || activeMode === 'perfect') && (
            <div
              id="runner-streak-badge"
              className={`px-2.5 py-0.5 rounded-full text-xs font-black flex items-center gap-1.5 transition-all animate-in zoom-in-75 ${
                streak >= 4
                  ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/30 animate-pulse'
                  : streak >= 2
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
              title={`${streak} câu đúng liên tiếp`}
            >
              <span>🔥</span>
              <span>x{streak}</span>
              {streak >= 3 && (
                <span className="text-[10px] tracking-wide font-extrabold uppercase">Streak</span>
              )}
            </div>
          )}

          <div className="text-xs font-bold text-primary/40 uppercase tracking-wider">
            TEST: {testId}
          </div>

          {activeMode !== 'perfect' && (
            <button
              onClick={onOpenSidebar}
              className="ml-2 p-1.5 rounded-lg bg-primary/5 text-primary hover:bg-primary/10 transition-colors cursor-pointer"
              title={t('quests.tableOfContents') || 'Table of Contents'}
              id="quest-toc-btn"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-end justify-between mb-3">
        <h2 className="text-2xl font-black text-ink">
          {t('questRunner.questionNum')
            .replace('{current}', String(currentIndex + 1))
            .replace('{total}', String(totalQuestions))}
        </h2>
        {category && (
          <span className="px-3 py-1 bg-primary/10 text-primary text-[10px] font-bold rounded-full uppercase tracking-tighter">
            {category}
          </span>
        )}
      </div>

      {/* Progress Bar Track */}
      <div className="w-full h-2 bg-primary/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </header>
  );
}
