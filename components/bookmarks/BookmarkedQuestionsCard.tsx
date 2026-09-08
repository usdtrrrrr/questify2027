// components/bookmarks/BookmarkedQuestionsCard.tsx — Review and practice bookmarked questions card
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bookmark, BookmarkCheck, Trash2, ArrowRight, Search, BookOpen, Layers, Sparkles } from 'lucide-react';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface BookmarkedQuestionsCardProps {
  className?: string;
}

export function BookmarkedQuestionsCard({ className = '' }: BookmarkedQuestionsCardProps) {
  const { t } = useLanguage();
  const { bookmarks, removeBookmark, clearAllBookmarks, totalBookmarks } = useBookmarks();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = Array.from(
    new Set(bookmarks.map(b => b.category).filter(Boolean))
  ) as string[];

  const filteredBookmarks = bookmarks.filter(b => {
    const matchesSearch =
      searchTerm.trim() === '' ||
      b.questionText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.testTitle && b.testTitle.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (b.category && b.category.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory =
      selectedCategory === 'all' || b.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div
      id="bookmarked-questions-card"
      className={`bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Bookmark className="w-4 h-4 fill-amber-500" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900" id="bookmarks-heading">
              {t('gamification.bookmarkedQuestionsHeading')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('gamification.bookmarkedQuestionsSubtitle', { count: totalBookmarks })}
            </p>
          </div>
        </div>

        {totalBookmarks > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={clearAllBookmarks}
              id="clear-all-bookmarks-btn"
              className="text-xs font-semibold text-slate-400 hover:text-red-600 transition-colors px-2.5 py-1 rounded-lg hover:bg-red-50"
            >
              {t('gamification.clearAllBookmarks')}
            </button>
          </div>
        )}
      </div>

      {totalBookmarks === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-50/70 border border-dashed border-slate-200 text-center" id="bookmarks-empty-state">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-3">
            <BookmarkCheck className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 mb-1">{t('gamification.noBookmarksTitle')}</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            {t('gamification.noBookmarksDesc')}
          </p>
          <Link
            href="/levels"
            className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
          >
            <span>{t('gamification.exploreAndFlagBtn')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={t('gamification.searchBookmarksPlaceholder')}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            {categories.length > 0 && (
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="all">{t('gamification.allCategories')}</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* List of bookmarks */}
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1" id="bookmarks-list">
            {filteredBookmarks.length === 0 ? (
              <p className="text-center py-6 text-xs text-slate-500">
                {t('gamification.noBookmarksMatchFilter')}
              </p>
            ) : (
              filteredBookmarks.map((item, idx) => (
                <div
                  key={item.questionId || idx}
                  className="p-3.5 rounded-2xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-200/80 transition-all flex items-start justify-between gap-3 group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      {item.category && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {item.category}
                        </span>
                      )}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-600 uppercase">
                        {item.questionType.replace('_', ' ')}
                      </span>
                      {item.testTitle && (
                        <span className="text-[10px] font-medium text-slate-400 truncate max-w-[150px]">
                          • {item.testTitle}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-slate-800 line-clamp-2 leading-relaxed">
                      {item.questionText}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0 pt-0.5">
                    <Link
                      href={`/quest/${item.levelId}?mode=train`}
                      title={t('gamification.practiceQuestNow')}
                      className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 transition-colors text-xs font-bold inline-flex items-center gap-1"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t('gamification.practice')}</span>
                    </Link>

                    <button
                      onClick={() => removeBookmark(item.questionId)}
                      title={t('gamification.removeBookmark')}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
