// components/results/ReviewSubItemRow.tsx — Reusable single-column review row component for sub-items (matching, matrix, true/false, ordering)
'use client';

import React from 'react';
import { Check, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface ReviewSubItemRowProps {
  indexLabel?: string | number;
  prompt: React.ReactNode;
  isCorrect: boolean;
  userAnswerText: React.ReactNode;
  correctAnswerText?: React.ReactNode;
  /**
   * 'stacked' (default for matching/ordering):
   *   - Correct: compact single line with prompt + userAnswerText + green check
   *   - Wrong: prompt + red userAnswerText + subline "Đáp án: ..." right underneath
   * 'inline-arrow' (for matrix_choice & multiple_true_false):
   *   - Correct: compact single line with prompt + userAnswerText + green check
   *   - Wrong: prompt + "Bạn: [user] ✗ → Đáp án: [correct]"
   */
  variant?: 'stacked' | 'inline-arrow';
}

export const ReviewSubItemRow: React.FC<ReviewSubItemRowProps> = ({
  indexLabel,
  prompt,
  isCorrect,
  userAnswerText,
  correctAnswerText,
  variant = 'stacked'
}) => {
  const { t } = useLanguage();

  if (isCorrect) {
    return (
      <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-emerald-200/80 dark:border-emerald-800/40 bg-emerald-50/40 dark:bg-emerald-950/20 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {indexLabel !== undefined && (
            <span className="w-5 h-5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-center shrink-0 text-[11px]">
              {indexLabel}
            </span>
          )}
          <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
            {prompt}
          </span>
          <span className="text-slate-400 dark:text-slate-500 shrink-0">•</span>
          <span className="font-semibold text-emerald-700 dark:text-emerald-300 truncate">
            {userAnswerText}
          </span>
        </div>
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-white shrink-0">
          <Check className="w-3 h-3 stroke-[3]" />
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/50 dark:bg-rose-950/25 text-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          {indexLabel !== undefined && (
            <span className="w-5 h-5 rounded-md bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-bold flex items-center justify-center shrink-0 text-[11px] mt-0.5">
              {indexLabel}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="font-bold text-slate-800 dark:text-slate-100 leading-snug break-words">
              {prompt}
            </div>

            {variant === 'inline-arrow' ? (
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs leading-snug">
                <span className="font-semibold text-rose-700 dark:text-rose-300">
                  {t('results.youPrefix')} {userAnswerText} ✗
                </span>
                <span className="text-slate-400 dark:text-slate-500 font-bold">→</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {t('results.answerPrefix')} {correctAnswerText}
                </span>
              </div>
            ) : (
              <div className="mt-1 space-y-1">
                <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300 font-semibold break-words">
                  <span>{userAnswerText}</span>
                </div>
                {correctAnswerText !== undefined && (
                  <div className="text-emerald-700 dark:text-emerald-400 font-bold break-words">
                    {t('results.answerPrefix')} {correctAnswerText}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-500 text-white shrink-0 mt-0.5">
          <X className="w-3 h-3 stroke-[3]" />
        </span>
      </div>
    </div>
  );
};
