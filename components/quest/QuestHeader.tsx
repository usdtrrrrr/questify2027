// components/quest/QuestHeader.tsx — Top header bar card for quest runner with status badges, pill timer, and utility actions
'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Award, Zap, Menu, Eye, Maximize2, Minimize2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestTimer } from './QuestTimer';

interface QuestHeaderProps {
  testId: string;
  testTitle?: string;
  activeMode: 'train' | 'test' | 'perfect' | null;
  currentIndex: number;
  totalQuestions: number;
  category?: string;
  streak: number;
  perfectResetCount: number;
  timerFormattedTime: string;
  timerSecondsRemaining?: number;
  timerSecondsElapsed?: number;
  timerTotalDurationSeconds?: number;
  timerIsUnderTwoMinutes: boolean;
  timerIsExpired: boolean;
  isPreview?: boolean;
  fontSize?: 'sm' | 'md' | 'lg';
  onCycleFontSize?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onOpenSidebar: () => void;
}

export function QuestHeader({
  testId,
  testTitle,
  activeMode,
  currentIndex,
  totalQuestions,
  category,
  streak,
  perfectResetCount,
  timerFormattedTime,
  timerSecondsRemaining,
  timerSecondsElapsed,
  timerTotalDurationSeconds,
  timerIsUnderTwoMinutes,
  timerIsExpired,
  isPreview,
  fontSize = 'md',
  onCycleFontSize,
  isFullscreen = false,
  onToggleFullscreen,
  onOpenSidebar
}: QuestHeaderProps) {
  const { t } = useLanguage();
  const progressPercent = totalQuestions > 0 ? ((currentIndex + 1) / totalQuestions) * 100 : 0;

  return (
    <header className="mb-6 w-full">
      {/* Amber Preview Mode Notification Banner */}
      {isPreview && (
        <div
          id="preview-mode-banner"
          className="mb-3 p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 rounded-xl flex items-center justify-between gap-3 text-amber-900 dark:text-amber-200 text-xs font-semibold animate-in fade-in"
        >
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>{t('quests.previewBannerTitle') || 'Chế độ Xem trước'}:</strong>{' '}
              {t('quests.previewBannerSubtitle') || 'Bài thi đang mở dưới dạng xem trước, không lưu kết quả vào hồ sơ chính thức.'}
            </span>
          </div>
          <span className="px-2 py-0.5 bg-amber-200/60 dark:bg-amber-800 text-amber-900 dark:text-amber-100 rounded-md text-[10px] font-bold uppercase tracking-wider shrink-0">
            {t('quests.previewBadge') || 'Xem trước'}
          </span>
        </div>
      )}

      {/* Main Header Card: bọc trong 1 card (nền var(--surface-2), viền 0.5px, bo góc 12px, padding 14-20px) */}
      <div
        id="quest-header-card"
        className="w-full rounded-[12px] border-[0.5px] border-slate-200/80 dark:border-slate-700/80 p-3.5 sm:px-5 sm:py-4 shadow-xs mb-4 backdrop-blur-sm transition-all"
        style={{ backgroundColor: 'var(--surface-2, #F1F4F9)' }}
      >
        {/* Hàng chính: link "Quay lại" bên trái; bên phải nhóm badge, phân cách, đồng hồ pill, phân cách, 3 nút icon 32x32px */}
        <div className="flex items-center justify-between gap-3">
          {/* Bên trái: link "Quay lại" */}
          <Link
            href="/quests"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-primary dark:hover:text-primary transition-colors cursor-pointer shrink-0"
            id="exit-quest-btn"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('questRunner.backToQuests') || 'Quay lại'}</span>
          </Link>

          {/* Bên phải: nhóm theo thứ tự */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 flex-wrap justify-end">
            {/* 1. Hai badge trạng thái dạng pill nhỏ */}
            {isPreview && (
              <span
                id="preview-mode-pill"
                className="h-6 sm:h-6.5 px-2.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800 text-[10px] sm:text-[11px] font-bold rounded-full uppercase tracking-wider inline-flex items-center gap-1 shrink-0 select-none"
              >
                <Eye className="w-2.5 h-2.5" />
                <span>{t('quests.previewBadge') || 'Xem trước'}</span>
              </span>
            )}

            {activeMode === 'test' ? (
              <span
                id="test-mode-pill"
                className="h-6 sm:h-6.5 px-2.5 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-300 text-[10px] sm:text-[11px] font-bold rounded-full uppercase tracking-wider inline-flex items-center gap-1 shrink-0 select-none"
              >
                <Award className="w-3 h-3" />
                <span>{t('questRunner.modeTestBadge') || 'Bài thi chính thức'}</span>
              </span>
            ) : activeMode === 'train' ? (
              <span
                id="train-mode-pill"
                className="h-6 sm:h-6.5 px-2.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300 text-[10px] sm:text-[11px] font-bold rounded-full uppercase tracking-wider inline-flex items-center gap-1 shrink-0 select-none"
              >
                <BookOpen className="w-3 h-3" />
                <span>{t('questRunner.modeTrainBadge') || 'Luyện tập'}</span>
              </span>
            ) : activeMode === 'perfect' ? (
              <span
                id="perfect-mode-pill"
                className="h-6 sm:h-6.5 px-2.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300 text-[10px] sm:text-[11px] font-bold rounded-full uppercase tracking-wider inline-flex items-center gap-1 shrink-0 select-none"
              >
                <Zap className="w-3 h-3" />
                <span>{t('quests.perfectModeBadge') || 'Chế độ Hoàn Hảo'}</span>
              </span>
            ) : null}

            {/* Streak & Reset Badges if applicable in train/perfect */}
            {activeMode === 'perfect' && perfectResetCount > 0 && (
              <span
                id="perfect-reset-badge"
                className="h-6 sm:h-6.5 px-2 py-0.5 bg-rose-100 text-rose-700 border border-rose-300 rounded-full text-[10px] font-bold tracking-tight inline-flex items-center shrink-0"
              >
                Reset: x{perfectResetCount}
              </span>
            )}
            {streak > 0 && (activeMode === 'train' || activeMode === 'perfect') && (
              <span
                id="runner-streak-badge"
                className="h-6 sm:h-6.5 px-2 py-0.5 bg-orange-100 text-orange-800 border border-orange-300 rounded-full text-[10px] font-bold tracking-tight inline-flex items-center gap-1 shrink-0"
                title={`${streak} câu đúng liên tiếp`}
              >
                <span>🔥</span>
                <span>x{streak}</span>
              </span>
            )}

            {/* Dấu phân cách dọc mảnh */}
            <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0 mx-0.5" />

            {/* 2. Đồng hồ đổi từ vòng tròn sang dạng pill cùng chiều cao với badge */}
            {activeMode && (
              <QuestTimer
                formattedTime={timerFormattedTime}
                mode={activeMode}
                secondsRemaining={timerSecondsRemaining}
                secondsElapsed={timerSecondsElapsed}
                totalDurationSeconds={timerTotalDurationSeconds}
                isUnderTwoMinutes={timerIsUnderTwoMinutes}
                isExpired={timerIsExpired}
              />
            )}

            {/* Dấu phân cách dọc mảnh */}
            <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0 mx-0.5" />

            {/* 3. Ba nút icon vuông nhỏ (đổi cỡ chữ, toàn màn hình, mục lục) cùng kích thước 32x32px */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Nút 1: Đổi cỡ chữ (32x32px) */}
              {onCycleFontSize && (
                <button
                  type="button"
                  id="quest-font-size-btn"
                  onClick={onCycleFontSize}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-2xs shrink-0"
                  title={
                    fontSize === 'sm'
                      ? (t('quests.fontSizeSmall') || 'Cỡ chữ: Nhỏ')
                      : fontSize === 'lg'
                      ? (t('quests.fontSizeLarge') || 'Cỡ chữ: Lớn')
                      : (t('quests.fontSizeMedium') || 'Cỡ chữ: Vừa')
                  }
                >
                  <span className="font-serif font-black text-xs leading-none">A</span>
                  <span className="text-[9px] font-black font-mono text-indigo-600 dark:text-indigo-400 ml-0.5">
                    {fontSize === 'sm' ? '-' : fontSize === 'lg' ? '+' : '='}
                  </span>
                </button>
              )}

              {/* Nút 2: Toàn màn hình (32x32px) */}
              {onToggleFullscreen && (
                <button
                  type="button"
                  id="quest-fullscreen-btn"
                  onClick={onToggleFullscreen}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-2xs shrink-0"
                  title={isFullscreen ? (t('quests.exitFullscreen') || 'Thoát toàn màn hình') : (t('quests.toggleFullscreen') || 'Toàn màn hình')}
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              {/* Nút 3: Mục lục (32x32px) — Ẩn ở Perfect Mode */}
              {activeMode !== 'perfect' && (
                <button
                  type="button"
                  onClick={onOpenSidebar}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-2xs shrink-0"
                  title={t('quests.tableOfContents') || 'Mục lục'}
                  id="quest-toc-btn"
                >
                  <Menu className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Hàng phụ bên dưới: tên test (chữ nhỏ, mờ) bên trái, badge category bên phải */}
        <div className="flex items-center justify-between gap-3 mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-700/60">
          <div
            className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate max-w-[280px] sm:max-w-md"
            title={testTitle || testId}
          >
            {testTitle || testId}
          </div>
          {category ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-200/60 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 shrink-0">
              {category}
            </span>
          ) : (
            <span className="text-[10px] text-slate-400 font-mono">
              {testId}
            </span>
          )}
        </div>
      </div>

      {/* Question Number & Progress Bar Track */}
      <div className="flex items-end justify-between mb-2 px-1">
        <h2 className="text-xl sm:text-2xl font-black text-ink">
          {t('questRunner.questionNum')
            .replace('{current}', String(currentIndex + 1))
            .replace('{total}', String(totalQuestions))}
        </h2>
      </div>

      <div className="w-full h-1.5 sm:h-2 bg-primary/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </header>
  );
}
