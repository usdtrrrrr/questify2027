// components/results/CategoryBreakdownSection.tsx — Category mastery breakdown showing correct/total questions or Chưa làm
'use client';

import React from 'react';
import { BarChart3 } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { CategoryScore } from '@/lib/grading';
import { isAnswerEmpty } from './QuestionReviewSection';

function getCategoryColor(percent: number, hasAnswered: boolean) {
  if (!hasAnswered) {
    return {
      bar: 'bg-slate-300',
      track: 'bg-slate-100',
      badge: 'bg-slate-50 text-slate-500 border-slate-200',
      percentText: 'text-slate-400'
    };
  }
  if (percent >= 90) {
    return {
      bar: 'bg-emerald-500',
      track: 'bg-slate-100',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      percentText: 'text-emerald-600'
    };
  }
  if (percent >= 70) {
    return {
      bar: 'bg-indigo-600',
      track: 'bg-slate-100',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      percentText: 'text-indigo-600'
    };
  }
  if (percent >= 40) {
    return {
      bar: 'bg-amber-500',
      track: 'bg-slate-100',
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      percentText: 'text-amber-600'
    };
  }
  return {
    bar: 'bg-rose-500',
    track: 'bg-slate-100',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    percentText: 'text-rose-600'
  };
}

interface CategoryBreakdownSectionProps {
  categoryScores?: CategoryScore[];
  questionResults?: any[];
}

export function CategoryBreakdownSection({
  categoryScores,
  questionResults = []
}: CategoryBreakdownSectionProps): React.ReactElement | null {
  const { t } = useLanguage();

  if (!categoryScores || categoryScores.length === 0) return null;

  return (
    <div
      className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs"
      id="category-breakdown-section"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight" id="category-breakdown-heading">
              {t('results.categoryBreakdown')}
            </h3>
            <p className="text-xs font-semibold text-slate-500">{t('results.categorySubtitle')}</p>
          </div>
        </div>

        <span className="text-xs font-bold text-slate-400 self-start sm:self-auto px-3 py-1 bg-slate-50 border border-slate-200/70 rounded-full">
          {categoryScores.length} {t('results.categoriesCountUnit')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 pt-6" id="category-breakdown-grid">
        {categoryScores.map((cat, idx) => {
          const matchingQuestions = questionResults.filter(
            (q) => (q.category || 'Uncategorized') === cat.category
          );

          const totalCount =
            matchingQuestions.length > 0
              ? matchingQuestions.length
              : typeof cat.totalCount === 'number'
              ? cat.totalCount
              : Math.max(1, Math.round((cat.maxScore || 10) / 10));

          const correctCount =
            matchingQuestions.length > 0
              ? matchingQuestions.filter((q) => q.correct).length
              : typeof cat.correctCount === 'number'
              ? cat.correctCount
              : Math.round((cat.score || 0) / 10);

          const answeredCount =
            matchingQuestions.length > 0
              ? matchingQuestions.filter((q) => q.correct || !isAnswerEmpty(q.submittedAnswer)).length
              : typeof cat.answeredCount === 'number'
              ? cat.answeredCount
              : correctCount > 0
              ? correctCount
              : questionResults.length > 0 &&
                questionResults.every((q) => !q.correct && isAnswerEmpty(q.submittedAnswer))
              ? 0
              : totalCount;

          const hasAnswered = answeredCount > 0;
          const catPercent =
            hasAnswered && totalCount > 0
              ? Math.min(100, Math.max(0, Math.round((correctCount / totalCount) * 100)))
              : 0;
          const color = getCategoryColor(catPercent, hasAnswered);

          return (
            <motion.div
              key={cat.category}
              id={`category-item-${idx}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
              className="p-4 rounded-2xl bg-slate-50/70 border border-slate-100/90 hover:border-slate-200 transition-colors flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${color.bar}`} />
                  <span
                    className="font-bold text-slate-800 text-sm truncate"
                    title={cat.category}
                    id={`category-title-${idx}`}
                  >
                    {cat.category}
                  </span>
                </div>
                <span
                  id={`category-percent-${idx}`}
                  className={`text-xs sm:text-sm font-black shrink-0 ${color.percentText}`}
                >
                  {hasAnswered
                    ? t('results.categoryScoreRatio', { correct: correctCount, total: totalCount })
                    : t('results.categoryNotAttempted')}
                </span>
              </div>

              <div className="w-full h-2.5 bg-slate-200/60 rounded-full overflow-hidden">
                <motion.div
                  id={`category-bar-${idx}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${hasAnswered ? catPercent : 0}%` }}
                  transition={{ duration: 0.7, delay: 0.1 + idx * 0.04, ease: 'easeOut' }}
                  className={`h-full rounded-full ${color.bar}`}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
