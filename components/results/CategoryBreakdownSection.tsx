'use client';

import { BarChart3 } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { CategoryScore } from '@/lib/grading';

/**
 * Returns dynamic color tokens based purely on the height of the percentage:
 * - 90% - 100%: Emerald (Exceptional/Mastered)
 * - 70% - 89%: Blue / Indigo (Proficient)
 * - 40% - 69%: Amber (Moderate / Developing)
 * - > 0% - 39%: Rose / Red (Needs Practice / Low)
 * - 0%: Slate / Neutral
 */
function getCategoryColor(percent: number) {
  if (percent >= 90) {
    return {
      bar: 'bg-emerald-500',
      track: 'bg-emerald-50 dark:bg-emerald-950/30',
      border: 'border-emerald-200 dark:border-emerald-800/60',
      percentText: 'text-emerald-600 dark:text-emerald-400',
      cardHover: 'hover:border-emerald-300 dark:hover:border-emerald-700'
    };
  }
  if (percent >= 70) {
    return {
      bar: 'bg-indigo-600',
      track: 'bg-indigo-50 dark:bg-indigo-950/30',
      border: 'border-indigo-200 dark:border-indigo-800/60',
      percentText: 'text-indigo-600 dark:text-indigo-400',
      cardHover: 'hover:border-indigo-300 dark:hover:border-indigo-700'
    };
  }
  if (percent >= 40) {
    return {
      bar: 'bg-amber-500',
      track: 'bg-amber-50 dark:bg-amber-950/30',
      border: 'border-amber-200 dark:border-amber-800/60',
      percentText: 'text-amber-600 dark:text-amber-400',
      cardHover: 'hover:border-amber-300 dark:hover:border-amber-700'
    };
  }
  if (percent > 0) {
    return {
      bar: 'bg-rose-500',
      track: 'bg-rose-50 dark:bg-rose-950/30',
      border: 'border-rose-200 dark:border-rose-800/60',
      percentText: 'text-rose-600 dark:text-rose-400',
      cardHover: 'hover:border-rose-300 dark:hover:border-rose-700'
    };
  }
  return {
    bar: 'bg-slate-400',
    track: 'bg-slate-100 dark:bg-slate-800',
    border: 'border-slate-200 dark:border-slate-700',
    percentText: 'text-slate-500 dark:text-slate-400',
    cardHover: 'hover:border-slate-300 dark:hover:border-slate-600'
  };
}

interface CategoryBreakdownSectionProps {
  categoryScores?: CategoryScore[];
}

export function CategoryBreakdownSection({ categoryScores }: CategoryBreakdownSectionProps) {
  const { t, locale } = useLanguage();

  if (!categoryScores || categoryScores.length === 0) return null;

  return (
    <section className="flex flex-col gap-4" id="category-breakdown-section" aria-label={t('results.categoryBreakdown')}>
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-border/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-2xs">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-foreground tracking-tight" id="category-breakdown-heading">
              {t('results.categoryBreakdown')}
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
              {locale === 'vi' 
                ? 'Tiến độ theo danh mục' 
                : 'Category progress breakdown'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" id="category-breakdown-grid">
        {categoryScores.map((cat, idx) => {
          const catPercent = cat.maxScore > 0 
            ? Math.min(100, Math.max(0, Math.round((cat.score / cat.maxScore) * 100))) 
            : 0;
          const color = getCategoryColor(catPercent);

          return (
            <motion.div
              key={cat.category}
              id={`category-breakdown-card-${idx}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.05, ease: 'easeOut' }}
              className={`bg-card rounded-2xl border p-5 flex flex-col gap-3 shadow-xs transition-all duration-200 hover:shadow-sm ${color.border} ${color.cardHover}`}
            >
              {/* Category Name & Percentage */}
              <div className="flex items-center justify-between gap-2">
                <h4 
                  className="font-bold text-foreground text-sm sm:text-base leading-snug truncate" 
                  title={cat.category} 
                  id={`category-name-${idx}`}
                >
                  {cat.category}
                </h4>
                <span 
                  id={`category-percent-${idx}`}
                  className={`text-base sm:text-lg font-black tracking-tight shrink-0 ${color.percentText}`}
                >
                  {catPercent}%
                </span>
              </div>

              {/* Progress Bar (no extra noise, pure clean bar) */}
              <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                  id={`category-bar-${idx}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${catPercent}%` }}
                  transition={{ duration: 0.8, delay: 0.1 + idx * 0.05, ease: [0.25, 1, 0.5, 1] }}
                  className={`h-full rounded-full ${color.bar}`}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
