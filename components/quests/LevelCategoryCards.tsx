// components/quests/LevelCategoryCards.tsx — Step 1 level/category selection cards with distinctive accent colors and icons
'use client';

import React from 'react';
import { Compass, Sparkles, ShieldCheck, Zap, BookOpen, Layers, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface LevelCategorySummary {
  category: string; // e.g. "Level 1", "Level 2", "Level 3", or "" (Other)
  displayName: string;
  count: number;
  description?: string;
}

export interface LevelCategoryCardsProps {
  categories: LevelCategorySummary[];
  onSelectCategory: (categoryKey: string) => void;
  className?: string;
}

export function LevelCategoryCards({
  categories,
  onSelectCategory,
  className = ''
}: LevelCategoryCardsProps) {
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';

  // Helper to get distinctive accent colors & icons per category
  const getCategoryTheme = (cat: string) => {
    const lower = cat.toLowerCase();
    if (lower.includes('level 1') || lower.includes('lv1')) {
      return {
        bgGradient: 'from-emerald-500/10 via-emerald-500/5 to-transparent',
        border: 'border-emerald-500/20 hover:border-emerald-500/50',
        badgeBg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
        iconBg: 'bg-emerald-500 text-white shadow-emerald-500/30',
        accentColor: 'text-emerald-600 dark:text-emerald-400',
        Icon: Sparkles
      };
    }
    if (lower.includes('level 2') || lower.includes('lv2')) {
      return {
        bgGradient: 'from-blue-500/10 via-blue-500/5 to-transparent',
        border: 'border-blue-500/20 hover:border-blue-500/50',
        badgeBg: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
        iconBg: 'bg-blue-600 text-white shadow-blue-500/30',
        accentColor: 'text-blue-600 dark:text-blue-400',
        Icon: Compass
      };
    }
    if (lower.includes('level 3') || lower.includes('lv3')) {
      return {
        bgGradient: 'from-purple-500/10 via-purple-500/5 to-transparent',
        border: 'border-purple-500/20 hover:border-purple-500/50',
        badgeBg: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20',
        iconBg: 'bg-purple-600 text-white shadow-purple-500/30',
        accentColor: 'text-purple-600 dark:text-purple-400',
        Icon: Zap
      };
    }
    // Default / Other
    return {
      bgGradient: 'from-slate-500/10 via-slate-500/5 to-transparent',
      border: 'border-slate-200 dark:border-slate-800 hover:border-slate-400',
      badgeBg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      iconBg: 'bg-slate-700 text-white shadow-slate-500/20',
      accentColor: 'text-slate-600 dark:text-slate-400',
      Icon: BookOpen
    };
  };

  return (
    <div className={`space-y-6 ${className}`} id="level-category-cards-container">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <h2 className="text-2xl sm:text-3xl font-black text-ink dark:text-slate-100 tracking-tight">
          {t('quests.chooseLevelTitle', undefined, 'Chọn Cấp Độ Đánh Giá')}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          {t(
            'quests.chooseLevelSubtitle',
            undefined,
            'Chọn một cấp độ để khám phá các bài thi và thử thách kiến thức tương ứng'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {categories.map((item) => {
          const theme = getCategoryTheme(item.category);
          const IconComponent = theme.Icon;
          const isOther = !item.category || item.category === 'other' || item.category === 'Khác';

          let defaultDesc = isOther
            ? t('quests.categoryOtherDesc', undefined, 'Các bài thi tổng hợp hoặc chưa phân cấp độ')
            : (isVi ? 'Bài thi đánh giá năng lực theo chuyên đề' : 'Thematic competency assessment test');

          if (!isOther) {
            const lowerCat = item.category.toLowerCase();
            if (lowerCat.includes('level 1') || lowerCat.includes('lv1')) {
              defaultDesc = t('quests.level1Desc', undefined, 'Căn bản Công nghệ thông tin & Kỹ thuật số');
            } else if (lowerCat.includes('level 2') || lowerCat.includes('lv2')) {
              defaultDesc = t('quests.level2Desc', undefined, 'Nền tảng Ứng dụng & Kỹ năng Kỹ thuật số');
            } else if (lowerCat.includes('level 3') || lowerCat.includes('lv3')) {
              defaultDesc = t('quests.level3Desc', undefined, 'Cuộc sống Số & Kỹ năng Số Chuyên sâu');
            }
          }

          return (
            <button
              key={item.category || 'other'}
              type="button"
              onClick={() => onSelectCategory(item.category)}
              className={`group relative text-left bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border ${theme.border} shadow-sm hover:shadow-xl transition-all duration-300 ease-out flex flex-col justify-between overflow-hidden cursor-pointer`}
            >
              {/* Background Glow */}
              <div className={`absolute inset-0 bg-gradient-to-br ${theme.bgGradient} opacity-60 group-hover:opacity-100 transition-opacity pointer-events-none`}></div>

              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className={`w-12 h-12 rounded-2xl ${theme.iconBg} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}>
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-black border ${theme.badgeBg} shadow-xs`}>
                    {item.count} {item.count === 1 ? (isVi ? 'bài thi' : 'test') : (isVi ? 'bài thi' : 'tests')}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg sm:text-xl font-black text-ink dark:text-slate-100 group-hover:text-primary transition-colors">
                    {item.displayName}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-2">
                    {item.description || defaultDesc}
                  </p>
                </div>
              </div>

              <div className="relative z-10 pt-6 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 group-hover:text-primary transition-colors">
                <span>{isVi ? 'Khám phá ngay' : 'Explore Quests'}</span>
                <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all">
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default LevelCategoryCards;
