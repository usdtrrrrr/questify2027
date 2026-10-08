// components/quests/InProgressQuestCard.tsx — Minimal and compact in-progress quest attempt card
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Play, BookOpen, Award, ArrowRight, Trash2 } from 'lucide-react';
import type { AttemptRecord } from '@/lib/repository/results-repository';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { DiscardAttemptModal } from './DiscardAttemptModal';

interface InProgressQuestCardProps {
  attempt: AttemptRecord;
  totalQuestions?: number;
  onDiscardSuccess?: (attemptId: string) => void;
}

function formatStartedAt(
  startedAt: Date | string | undefined,
  t: (key: string, params?: Record<string, any>, fallback?: string) => string,
  locale: string
): string {
  if (!startedAt) return t('quests.startedJustNow', undefined, 'Vừa mới bắt đầu');
  try {
    const date = typeof startedAt === 'string' ? new Date(startedAt) : startedAt;
    if (isNaN(date.getTime())) return t('quests.startedJustNow', undefined, 'Vừa mới bắt đầu');

    const diffMs = Date.now() - date.getTime();
    const diffSec = Math.max(0, Math.floor(diffMs / 1000));
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSec < 60) return t('quests.startedJustNow', undefined, 'Vừa mới bắt đầu');
    if (diffMin < 60) return t('quests.startedMinutesAgo', { min: diffMin }, `Bắt đầu ${diffMin}p trước`);
    if (diffHours < 24) return t('quests.startedHoursAgo', { hours: diffHours }, `Bắt đầu ${diffHours}h trước`);
    if (diffDays === 1) return t('quests.startedYesterday', undefined, 'Bắt đầu hôm qua');
    if (diffDays < 7) return t('quests.startedDaysAgo', { days: diffDays }, `Bắt đầu ${diffDays} ngày trước`);

    return date.toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return t('quests.startedJustNow', undefined, 'Vừa mới bắt đầu');
  }
}

function getRemainingExpiryText(
  startedAt: Date | string | undefined,
  updatedAt: Date | string | undefined,
  t: (key: string, params?: Record<string, any>, fallback?: string) => string
): string {
  try {
    const baseTime = updatedAt || startedAt;
    const date = baseTime ? (typeof baseTime === 'string' ? new Date(baseTime) : baseTime) : new Date();
    const validDate = isNaN(date.getTime()) ? new Date() : date;

    const expiryTime = validDate.getTime() + 7 * 24 * 60 * 60 * 1000;
    const diffMs = expiryTime - Date.now();
    const remainingDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (remainingDays <= 0) {
      return t('quests.expiresTodayShort', undefined, 'Hết hạn hôm nay');
    }
    if (remainingDays === 1) {
      return t('quests.expiresInOneDayShort', undefined, 'Hết hạn sau 1 ngày');
    }
    return t('quests.expiresInDaysShort', { days: remainingDays }, `Hết hạn sau ${remainingDays} ngày`);
  } catch {
    return t('quests.expiresInDaysShort', { days: 7 }, 'Hết hạn sau 7 ngày');
  }
}

export function InProgressQuestCard({ attempt, totalQuestions, onDiscardSuccess }: InProgressQuestCardProps) {
  const { t, locale } = useLanguage();
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isDiscarded, setIsDiscarded] = useState(false);

  const answeredCount = Object.keys(attempt.answers || {}).length;
  const resolvedTotal = totalQuestions || attempt.totalQuestions || 0;
  const progressPercent = resolvedTotal > 0
    ? Math.min(100, Math.round((answeredCount / resolvedTotal) * 100))
    : answeredCount > 0
    ? 100
    : 0;

  const isTrainMode = attempt.mode === 'train';
  const targetTestId = attempt.testId || attempt.levelId;
  const testTitle = attempt.testTitle || targetTestId || (locale === 'vi' ? 'Bài thi chưa đặt tên' : 'Untitled Quest');
  const timeDisplay = formatStartedAt(attempt.startedAt, t, locale);
  const expiryDisplay = getRemainingExpiryText(attempt.startedAt, attempt.updatedAt, t);

  const handleDiscard = async () => {
    setIsDiscarding(true);
    try {
      const res = await fetch(`/api/quest/attempts/${attempt._id}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to discard attempt');
      }

      setShowConfirmModal(false);
      setIsDiscarding(false);
      setIsDiscarded(true);

      if (onDiscardSuccess) {
        onDiscardSuccess(attempt._id);
      }
    } catch (err) {
      console.error('Failed to discard attempt:', err);
      setIsDiscarding(false);
    }
  };

  if (isDiscarded) {
    return null;
  }

  return (
    <>
      <div
        id={`in-progress-card-${attempt._id}`}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-300/80 dark:border-amber-500/30 p-4 sm:p-5 flex flex-col hover:border-amber-400 dark:hover:border-amber-400 hover:shadow-md transition-all duration-150 relative overflow-hidden group shadow-xs"
      >
        {/* Top Header: Compact Badges & Action */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-300/60 dark:border-amber-700/60 text-[10px] font-bold rounded-md uppercase tracking-wider">
              {t('quests.inProgressBadge', undefined, 'Đang làm dở')}
            </span>

            {isTrainMode ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 text-[10px] font-semibold rounded-md">
                <BookOpen className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                {t('quests.practiceModeBadge', undefined, 'Luyện tập')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 text-[10px] font-semibold rounded-md">
                <Award className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                {t('quests.testModeBadge', undefined, 'Thi thử')}
              </span>
            )}
          </div>

          {!attempt.flagged && (
            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
              title={t('quests.discardAttempt', undefined, 'Hủy bài làm dở')}
              aria-label={t('quests.discardAttempt', undefined, 'Hủy bài làm dở')}
              id={`discard-attempt-btn-${attempt._id}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Title: Compact and clean */}
        <h3
          id={`in-progress-title-${attempt._id}`}
          className="text-base font-bold text-ink dark:text-slate-100 mb-2.5 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-1 leading-snug"
        >
          {testTitle}
        </h3>

        {/* Minimal Progress Line: Text + Thin Bar (no heavy yellow background) */}
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-medium mb-1.5">
            <span>
              {answeredCount}/{resolvedTotal} {t('quests.questionsUnit', undefined, 'câu')}
            </span>
            <span className="font-bold text-amber-600 dark:text-amber-400">{progressPercent}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all duration-300"
              style={{ width: `${Math.max(progressPercent, 2)}%` }}
            />
          </div>
        </div>

        {/* Footer: 1 subtle metadata line + Compact Resume button */}
        <div className="mt-auto pt-2.5 flex items-center justify-between gap-3">
          <div className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5 flex-wrap" suppressHydrationWarning>
            <span suppressHydrationWarning>{timeDisplay}</span>
            <span>·</span>
            <span className="text-amber-700/80 dark:text-amber-400/80 font-medium" suppressHydrationWarning>{expiryDisplay}</span>
          </div>

          <Link
            href={`/quest/${encodeURIComponent(targetTestId)}?attemptId=${attempt._id}`}
            id={`resume-attempt-btn-${attempt._id}`}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{t('quests.resumeQuestBtn', undefined, 'Tiếp tục')}</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      <DiscardAttemptModal
        isOpen={showConfirmModal}
        isDiscarding={isDiscarding}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={handleDiscard}
      />
    </>
  );
}
