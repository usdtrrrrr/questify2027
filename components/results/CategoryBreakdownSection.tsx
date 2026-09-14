'use client';

import { BarChart3, Layers } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { CategoryScore } from '@/lib/grading';

/**
 * Returns dynamic color tokens based on the score percentage:
 * - 90% - 100%: Emerald (Mastered)
 * - 70% - 89%: Indigo (Proficient)
 * - 40% - 69%: Amber (Developing)
 * - > 0% - 39%: Rose (Needs Practice)
 * - 0%: Slate / Neutral
 */
function getCategoryColor(percent: number) {
  if (percent >= 90) {
    return {
      bar: 'bg-emerald-500',
      track: 'bg-slate-100',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      percentText: 'text-emerald-600',
    };
  }
  if (percent >= 70) {
    return {
      bar: 'bg-indigo-600',
      track: 'bg-slate-100',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      percentText: 'text-indigo-600',
    };
  }
  if (percent >= 40) {
    return {
      bar: 'bg-amber-500',
      track: 'bg-slate-100',
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      percentText: 'text-amber-600',
    };
  }
  if (percent > 0) {
    return {
      bar: 'bg-rose-500',
      track: 'bg-slate-100',
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      percentText: 'text-rose-600',
    };
  }
  return {
    bar: 'bg-slate-300',
    track: 'bg-slate-100',
    badge: 'bg-slate-50 text-slate-500 border-slate-200',
    percentText: 'text-slate-400',
  };
}

interface CategoryBreakdownSectionProps {
  categoryScores?: CategoryScore[];
}

export function CategoryBreakdownSection({ categoryScores }: CategoryBreakdownSectionProps) {
  const { t, locale } = useLanguage();

  if (!categoryScores || categoryScores.length === 0) return null;

  return (
    <div 
      className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs" 
      id="category-breakdown-section"
    >
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight" id="category-breakdown-heading">
              {t('results.categoryBreakdown')}
            </h3>
            <p className="text-xs font-semibold text-slate-500">
              {locale === 'vi' 
                ? 'Tiến độ theo từng chuyên đề kiến thức' 
                : 'Mastery progress across subject topics'}
            </p>
          </div>
        </div>

        <span className="text-xs font-bold text-slate-400 self-start sm:self-auto px-3 py-1 bg-slate-50 border border-slate-200/70 rounded-full">
          {categoryScores.length} {locale === 'vi' ? 'danh mục' : 'categories'}
        </span>
      </div>

      {/* Clean 2-column or 1-column Category Mastery Rows */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 pt-6" id="category-breakdown-grid">
        {categoryScores.map((cat, idx) => {
          const catPercent = cat.maxScore > 0 
            ? Math.min(100, Math.max(0, Math.round((cat.score / cat.maxScore) * 100))) 
            : 0;
          const color = getCategoryColor(catPercent);

          return (
            <motion.div
              key={cat.category}
              id={`category-item-${idx}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
              className="p-4 rounded-2xl bg-slate-50/70 border border-slate-100/90 hover:border-slate-200 transition-colors flex flex-col gap-2.5"
            >
              {/* Category Name & Percentage */}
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
                  className={`text-sm font-black shrink-0 ${color.percentText}`}
                >
                  {catPercent}%
                </span>
              </div>

              {/* Progress Bar (Soft light track, dynamic filled bar) */}
              <div className="w-full h-2.5 bg-slate-200/60 rounded-full overflow-hidden">
                <motion.div
                  id={`category-bar-${idx}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${catPercent}%` }}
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
