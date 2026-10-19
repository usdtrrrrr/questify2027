// components/quests/LevelCategoryCards.tsx — Step 1 level/category selection cards using shared category theme
'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { getCategoryTheme } from '@/lib/utils/category-theme';

export interface LevelCategorySummary {
  category: string;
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

  return (
    <div className={`space-y-6 ${className}`} id="level-category-cards-container">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <h2 className="text-2xl sm:text-3xl font-black text-ink dark:text-slate-100 tracking-tight">
          {t('quests.chooseLevelTitle')}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          {t('quests.chooseLevelSubtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {categories.map((item) => {
          const theme = getCategoryTheme(item.category);
          const IconComponent = theme.icon;
          const isOther = !item.category || item.category === 'other' || item.category === 'Khác';

          let defaultDesc = isOther
            ? t('quests.categoryOtherDesc')
            : isVi
            ? 'Bài thi đánh giá năng lực theo chuyên đề'
            : 'Thematic competency assessment test';

          if (!isOther) {
            const lowerCat = item.category.toLowerCase();
            if (lowerCat.includes('level 1') || lowerCat.includes('lv1')) {
              defaultDesc = t('quests.level1Desc');
            } else if (lowerCat.includes('level 2') || lowerCat.includes('lv2')) {
              defaultDesc = t('quests.level2Desc');
            } else if (lowerCat.includes('level 3') || lowerCat.includes('lv3')) {
              defaultDesc = t('quests.level3Desc');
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
              <div
                className={`absolute inset-0 bg-gradient-to-br ${theme.bgGradient} opacity-60 group-hover:opacity-100 transition-opacity pointer-events-none`}
              />

              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between">
                  <div
                    className={`w-12 h-12 rounded-2xl ${theme.iconBg} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}
                  >
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-black border ${theme.badge} shadow-xs`}>
                    {item.count} {item.count === 1 ? (isVi ? 'bài thi' : 'test') : isVi ? 'bài thi' : 'tests'}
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
