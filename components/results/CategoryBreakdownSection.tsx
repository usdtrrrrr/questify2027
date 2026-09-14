'use client';

import { 
  BarChart3,
  Cpu,
  Users,
  ShieldCheck,
  Sparkles,
  Share2,
  Database,
  Target
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { CategoryScore } from '@/lib/grading';

function getCategoryTier(percent: number, locale: string) {
  const isVi = locale === 'vi';
  if (percent >= 90) {
    return {
      label: isVi ? 'Xuất sắc' : 'Mastered',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
      iconBg: 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
      bar: 'bg-gradient-to-r from-emerald-500 to-teal-500 shadow-xs shadow-emerald-500/20',
      cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-emerald-400/60',
      statusText: 'text-emerald-600 dark:text-emerald-400'
    };
  }
  if (percent >= 70) {
    return {
      label: isVi ? 'Thành thạo' : 'Proficient',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
      iconBg: 'bg-indigo-100/80 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300',
      bar: 'bg-gradient-to-r from-indigo-500 to-blue-500 shadow-xs shadow-indigo-500/20',
      cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-indigo-400/60',
      statusText: 'text-indigo-600 dark:text-indigo-400'
    };
  }
  if (percent >= 40) {
    return {
      label: isVi ? 'Đang tiến bộ' : 'Developing',
      badge: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
      iconBg: 'bg-amber-100/80 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
      bar: 'bg-gradient-to-r from-amber-500 to-orange-400 shadow-xs shadow-amber-500/20',
      cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-amber-400/60',
      statusText: 'text-amber-600 dark:text-amber-400'
    };
  }
  if (percent > 0) {
    return {
      label: isVi ? 'Cần cải thiện' : 'Needs Practice',
      badge: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
      iconBg: 'bg-rose-100/80 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
      bar: 'bg-gradient-to-r from-rose-500 to-red-500 shadow-xs shadow-rose-500/20',
      cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-rose-400/60',
      statusText: 'text-rose-600 dark:text-rose-400'
    };
  }
  return {
    label: isVi ? 'Chưa đạt điểm' : 'No Points Yet',
    badge: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700',
    iconBg: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    bar: 'bg-slate-300 dark:bg-slate-700',
    cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300',
    statusText: 'text-slate-500 dark:text-slate-400'
  };
}

function getCategoryIcon(categoryName: string) {
  const lower = (categoryName || '').toLowerCase();
  if (lower.includes('tech') || lower.includes('công nghệ') || lower.includes('software') || lower.includes('digital') || lower.includes('code')) {
    return Cpu;
  }
  if (lower.includes('collab') || lower.includes('hợp tác') || lower.includes('team') || lower.includes('nhóm')) {
    return Users;
  }
  if (lower.includes('citizen') || lower.includes('safe') || lower.includes('an toàn') || lower.includes('security') || lower.includes('bảo mật')) {
    return ShieldCheck;
  }
  if (lower.includes('content') || lower.includes('sáng tạo') || lower.includes('creation') || lower.includes('write')) {
    return Sparkles;
  }
  if (lower.includes('comm') || lower.includes('giao tiếp') || lower.includes('media') || lower.includes('share')) {
    return Share2;
  }
  if (lower.includes('info') || lower.includes('thông tin') || lower.includes('data') || lower.includes('dữ liệu') || lower.includes('manage') || lower.includes('quản lý')) {
    return Database;
  }
  return Target;
}

interface CategoryBreakdownSectionProps {
  categoryScores?: CategoryScore[];
}

export function CategoryBreakdownSection({ categoryScores }: CategoryBreakdownSectionProps) {
  const { t, locale } = useLanguage();

  if (!categoryScores || categoryScores.length === 0) return null;

  return (
    <section className="flex flex-col gap-5" id="category-breakdown-section" aria-label={t('results.categoryBreakdown')}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-xs">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-foreground tracking-tight" id="category-breakdown-heading">
              {t('results.categoryBreakdown')}
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
              {locale === 'vi' 
                ? 'Đánh giá năng lực chuẩn hóa trên thang đo 100% cho từng danh mục'
                : 'Standardized 100% competency scale evaluation per category'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="px-3 py-1 rounded-full bg-muted text-foreground font-black text-xs">
            {categoryScores.length} {locale === 'vi' ? 'danh mục' : (categoryScores.length === 1 ? 'category' : 'categories')}
          </span>
          <span className="px-3 py-1 rounded-full bg-primary/10 text-primary font-black text-xs">
            Scale 0 - 100%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5" id="category-breakdown-grid">
        {categoryScores.map((cat, idx) => {
          const catPercent = cat.maxScore > 0 
            ? Math.min(100, Math.max(0, Math.round((cat.score / cat.maxScore) * 100))) 
            : 0;
          const tier = getCategoryTier(catPercent, locale);
          const IconComponent = getCategoryIcon(cat.category);

          return (
            <motion.div
              key={cat.category}
              id={`category-breakdown-card-${idx}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: idx * 0.06, ease: 'easeOut' }}
              className={`bg-card rounded-2xl border-2 p-5 flex flex-col gap-4 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 ${tier.cardBorder}`}
            >
              {/* Category Title & Status Pill */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${tier.iconBg}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-foreground text-sm sm:text-base leading-snug truncate" title={cat.category} id={`category-name-${idx}`}>
                      {cat.category}
                    </h4>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`text-[11px] font-extrabold uppercase tracking-wider ${tier.statusText}`} id={`category-status-${idx}`}>
                        {tier.label}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Percentage Display Pill */}
                <div 
                  id={`category-percent-${idx}`}
                  className={`px-3 py-1 rounded-xl border text-base sm:text-lg font-black tracking-tight shrink-0 shadow-xs ${tier.badge}`}
                >
                  {catPercent}%
                </div>
              </div>

              {/* Points Breakdown & Scale Info */}
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground pt-0.5">
                <div className="flex items-baseline gap-1" id={`category-points-${idx}`}>
                  <span className="font-black text-foreground text-sm">{cat.score}</span>
                  <span className="opacity-70">/ {cat.maxScore} {t('results.pointsLabel').toLowerCase()}</span>
                </div>
                <span className="text-[11px] font-bold text-muted-foreground/80">
                  {catPercent >= 100 
                    ? (locale === 'vi' ? 'Điểm tối đa' : 'Full Score') 
                    : (locale === 'vi' ? `${cat.maxScore - cat.score} điểm còn lại` : `${cat.maxScore - cat.score} pts to max`)}
                </span>
              </div>

              {/* 100% Scale Animated Progress Bar */}
              <div className="flex flex-col gap-1.5 mt-auto pt-1">
                <div className="relative w-full h-3 bg-slate-100 dark:bg-slate-800/90 rounded-full overflow-hidden p-0.5 border border-slate-200/80 dark:border-slate-700/80">
                  <motion.div
                    id={`category-bar-${idx}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${catPercent}%` }}
                    transition={{ duration: 0.85, delay: 0.15 + idx * 0.08, ease: [0.25, 1, 0.5, 1] }}
                    className={`h-full rounded-full ${tier.bar}`}
                  />
                </div>
                {/* Scale Axis Markers */}
                <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground/60 px-0.5">
                  <span>0%</span>
                  <span className="text-[9px] uppercase tracking-wider font-extrabold opacity-70">100% Scale</span>
                  <span>100%</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
