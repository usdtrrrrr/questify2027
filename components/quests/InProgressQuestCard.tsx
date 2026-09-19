'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Clock, Play, CheckCircle2, BookOpen, Award, ArrowRight, Trash2, Loader2, Hourglass } from 'lucide-react';
import { AttemptRecord } from '@/lib/repository/results-repository';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface InProgressQuestCardProps {
  attempt: AttemptRecord;
  totalQuestions?: number;
  onDiscardSuccess?: (attemptId: string) => void;
}

/**
 * Format timestamp into friendly relative or localized time display
 */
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
    if (diffMin < 60) return t('quests.startedMinutesAgo', { min: diffMin }, `Bắt đầu ${diffMin} phút trước`);
    if (diffHours < 24) return t('quests.startedHoursAgo', { hours: diffHours }, `Bắt đầu ${diffHours} giờ trước`);
    if (diffDays === 1) return t('quests.startedYesterday', undefined, 'Bắt đầu từ hôm qua');
    if (diffDays < 7) return t('quests.startedDaysAgo', { days: diffDays }, `Bắt đầu ${diffDays} ngày trước`);

    return date.toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return t('quests.startedJustNow', undefined, 'Vừa mới bắt đầu');
  }
}

/**
 * Calculate remaining days until expiration (7 days from startedAt / updatedAt)
 */
function getRemainingExpiryText(
  startedAt: Date | string | undefined,
  updatedAt: Date | string | undefined,
  t: (key: string, params?: Record<string, any>, fallback?: string) => string,
  locale: string
): string {
  try {
    const baseTime = updatedAt || startedAt;
    const date = baseTime ? (typeof baseTime === 'string' ? new Date(baseTime) : baseTime) : new Date();
    const validDate = isNaN(date.getTime()) ? new Date() : date;

    const expiryTime = validDate.getTime() + 7 * 24 * 60 * 60 * 1000;
    const expiryDate = new Date(expiryTime);
    const diffMs = expiryTime - Date.now();
    const remainingDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    const dateStr = expiryDate.toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

    if (remainingDays <= 0) {
      return t('quests.expiresToday', { date: dateStr }, `Hết hạn hôm nay (${dateStr})`);
    }
    if (remainingDays === 1) {
      return t('quests.expiresInOneDay', { date: dateStr }, `Hết hạn sau 1 ngày (${dateStr})`);
    }
    return t('quests.expiresInDays', { days: remainingDays, date: dateStr }, `Hết hạn sau ${remainingDays} ngày (${dateStr})`);
  } catch {
    return t('quests.expiresInDays', { days: 7, date: '' }, 'Hết hạn sau 7 ngày');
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
  const expiryDisplay = getRemainingExpiryText(attempt.startedAt, attempt.updatedAt, t, locale);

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
        className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-amber-400/60 dark:border-amber-500/40 p-6 sm:p-7 flex flex-col hover:border-amber-500 dark:hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/10 transition-all duration-200 relative overflow-hidden group shadow-md"
      >
        {/* Subtle decorative background accent */}
        <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-bl from-amber-400/15 to-transparent dark:from-amber-400/10 rounded-bl-[100px] pointer-events-none transition-transform group-hover:scale-110" />

        {/* Header badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 relative z-10">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 text-xs font-bold rounded-full uppercase tracking-wider">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
              </span>
              {t('quests.inProgressBadge', undefined, 'Đang làm dở')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isTrainMode ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-xs font-semibold rounded-full">
                <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                {t('quests.practiceModeBadge', undefined, 'Luyện tập')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 text-xs font-semibold rounded-full">
                <Award className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                {t('quests.testModeBadge', undefined, 'Kiểm tra tính điểm')}
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
              title={t('quests.discardAttempt', undefined, 'Hủy bài làm dở')}
              aria-label={t('quests.discardAttempt', undefined, 'Hủy bài làm dở')}
              id={`discard-attempt-btn-${attempt._id}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Title */}
        <h3
          id={`in-progress-title-${attempt._id}`}
          className="text-xl font-black text-ink dark:text-slate-100 mb-4 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug"
        >
          {testTitle}
        </h3>

        {/* Percent Progress Bar Section */}
        <div className="mb-4 bg-amber-50/60 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-amber-200/60 dark:border-slate-700/50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              <CheckCircle2 className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
              <span>{t('quests.progressLabel', undefined, 'Tiến độ')}:</span>
              <span className="font-black text-amber-600 dark:text-amber-400 text-sm">
                {progressPercent}%
              </span>
              {resolvedTotal > 0 && (
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  ({answeredCount}/{resolvedTotal} {t('quests.questionsUnit', undefined, 'câu')})
                </span>
              )}
            </div>
            <span className="text-[11px] font-black text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 rounded-md border border-amber-300/60 dark:border-amber-800/60">
              {progressPercent}%
            </span>
          </div>

          {/* Progress Bar Track */}
          <div className="w-full h-2 bg-slate-200/80 dark:bg-slate-700/70 rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-amber-400 dark:from-amber-500 dark:to-yellow-400 rounded-full transition-all duration-500 ease-out shadow-xs"
              style={{ width: `${Math.max(progressPercent, 2)}%` }}
            />
          </div>
        </div>

        {/* Time & Expiry Metadata */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 px-3 py-1.5 rounded-xl">
            <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400" />
            {timeDisplay}
          </span>

          <span
            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800/90 dark:text-amber-300/90 bg-amber-500/10 dark:bg-amber-500/15 border border-amber-300/60 dark:border-amber-700/40 px-3 py-1.5 rounded-xl"
            title={expiryDisplay}
          >
            <Hourglass className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{expiryDisplay}</span>
          </span>
        </div>

        {/* Footer & Primary Action */}
        <div className="mt-auto pt-5 border-t border-amber-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-amber-700/90 dark:text-amber-400/90 hidden sm:inline">
            {t('quests.progressSavedText', undefined, 'Tiến trình đã được tự động lưu')}
          </span>

          <Link
            href={`/quest/${encodeURIComponent(targetTestId)}?attemptId=${attempt._id}`}
            id={`resume-attempt-btn-${attempt._id}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs rounded-xl shadow-md hover:shadow-amber-500/20 transition-all cursor-pointer ml-auto"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{t('quests.resumeQuestBtn', undefined, 'Tiếp tục làm bài')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Discard Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <div className="p-2.5 bg-red-100 dark:bg-red-950/60 rounded-xl">
                <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                {t('quests.discardModalTitle', undefined, 'Xác nhận hủy bài làm')}
              </h4>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
              {t('quests.discardModalDesc', undefined, 'Bạn có chắc muốn hủy bài làm dở này không? Tiến trình hiện tại sẽ bị xóa.')}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={isDiscarding}
                className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {t('quests.discardModalCancel', undefined, 'Hủy bỏ')}
              </button>
              <button
                type="button"
                onClick={handleDiscard}
                disabled={isDiscarding}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-xl transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
              >
                {isDiscarding && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t('quests.discardModalConfirm', undefined, 'Đồng ý')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
