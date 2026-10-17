// components/results/ReviewSubItemRow.tsx — Reusable single-column review row component for sub-items (matching, matrix, true/false, ordering)
'use client';

import React from 'react';
import { Check, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface ReviewSubItemRowProps {
  label: React.ReactNode;
  leadingBadge?: React.ReactNode;
  isCorrect: boolean;
  userAnswerNode?: React.ReactNode;
  correctAnswerNode?: React.ReactNode;
  matrixFormat?: {
    userValue: string;
    correctValue: string;
  };
  answerPrefix?: string;
}

export function ReviewSubItemRow({
  label,
  leadingBadge,
  isCorrect,
  userAnswerNode,
  correctAnswerNode,
  matrixFormat,
  answerPrefix
}: ReviewSubItemRowProps): React.ReactElement {
  const { t } = useLanguage();
  const resolvedAnswerPrefix = answerPrefix || t('results.answerPrefix');

  // Compact single-line row when correct: only shows item and green tick
  if (isCorrect) {
    return (
      <div className="px-3 py-2 rounded-xl bg-emerald-50/40 border border-emerald-200/70 flex items-center justify-between gap-3 text-xs sm:text-sm text-slate-800">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {leadingBadge}
          <div className="font-medium text-slate-700 truncate">{label}</div>
        </div>
        <span
          className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 shrink-0"
          aria-label="Correct"
        >
          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
        </span>
      </div>
    );
  }

  // Expanded error row when wrong/unanswered: shows user's selection + sub-line "Đáp án: ..."
  return (
    <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200/90 flex flex-col gap-1.5 text-xs sm:text-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span
            className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-100 text-rose-700 shrink-0"
            aria-label="Incorrect"
          >
            <X className="w-3.5 h-3.5 stroke-[2.5]" />
          </span>
          {leadingBadge}
          <div className="font-bold text-slate-900 break-words">{label}</div>
        </div>

        {matrixFormat ? (
          <div className="inline-flex flex-wrap items-center gap-1.5 text-xs font-bold shrink-0 pl-7 sm:pl-0">
            <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200">
              {t('results.youPrefix')} {matrixFormat.userValue} ✗
            </span>
            <span className="text-slate-400">→</span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
              {resolvedAnswerPrefix} {matrixFormat.correctValue}
            </span>
          </div>
        ) : (
          userAnswerNode !== undefined && (
            <div className="pl-7 sm:pl-0 flex items-center gap-1.5 text-rose-800 font-semibold shrink-0">
              {userAnswerNode}
            </div>
          )
        )}
      </div>

      {correctAnswerNode !== undefined && (
        <div className="ml-7 pt-1.5 border-t border-rose-200/60 flex flex-wrap items-center gap-1.5 text-xs text-emerald-900">
          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="font-bold text-emerald-800">{resolvedAnswerPrefix}</span>
          <div className="font-semibold text-emerald-950 break-words">{correctAnswerNode}</div>
        </div>
      )}
    </div>
  );
}
