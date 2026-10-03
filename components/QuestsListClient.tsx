/**
 * @file QuestsListClient.tsx
 * @description Renders the list of available quests/tests for the user.
 * Uses QuestCard component for individual items to maintain clean UI code.
 */
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LevelSummary, AttemptRecord } from '@/lib/repository';
import { ModeSelectionModal } from '@/components/ModeSelectionModal';
import { Compass, Clock, KeyRound, Loader2, ArrowRight, AlertCircle, CheckCircle2, X, Search, Filter, ArrowUpDown, ChevronLeft, ChevronRight, ChevronDown, ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestCard } from '@/components/quests/QuestCard';
import { InProgressQuestCard } from '@/components/quests/InProgressQuestCard';
import { LevelCategoryCards } from '@/components/quests/LevelCategoryCards';

interface QuestsListClientProps {
  levels: LevelSummary[];
  inProgressAttempts?: AttemptRecord[];
  userRole?: string;
  userId?: string | null;
}

export function QuestsListClient({
  levels,
  inProgressAttempts = [],
  userRole,
  userId
}: QuestsListClientProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const [selectedLevel, setSelectedLevel] = useState<LevelSummary | null>(null);
  const [startingLevelId, setStartingLevelId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'questions' | 'duration'>('newest');
  const [page, setPage] = useState<number>(1);
  const pageSize = 6;

  // Track deleted attempt IDs to optimistically remove them without page reload
  const [deletedAttemptIds, setDeletedAttemptIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const attempts = useMemo(() => {
    return inProgressAttempts.filter((item) => !deletedAttemptIds.includes(item._id));
  }, [inProgressAttempts, deletedAttemptIds]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Reset page to 1 on filter or search change
  const filterKey = `${searchQuery}|${categoryFilter}|${selectedTag}|${sortBy}`;
  const [prevFilterKey, setPrevFilterKey] = useState<string>(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  const handleAttemptDiscarded = (attemptId: string) => {
    setDeletedAttemptIds((prev) => [...prev, attemptId]);
    setToastMessage(t('quests.discardSuccessToast', undefined, 'Đã hủy bài làm dở'));
  };

  const searchParams = useSearchParams();
  const selectedCategoryQuery = searchParams.get('category') || '';

  // Group levels by testCategory for Step 1
  const levelCategoriesSummary = useMemo(() => {
    const map = new Map<string, LevelSummary[]>();
    const otherLevels: LevelSummary[] = [];

    levels.forEach((level) => {
      const tc = level.testCategory ? level.testCategory.trim() : '';
      if (tc) {
        const existing = map.get(tc) || [];
        existing.push(level);
        map.set(tc, existing);
      } else {
        otherLevels.push(level);
      }
    });

    const result: { category: string; displayName: string; count: number }[] = [];
    const sortedKeys = Array.from(map.keys()).sort((a, b) => {
      if (a.toLowerCase().includes('level 1') || a.toLowerCase().includes('lv1')) return -1;
      if (b.toLowerCase().includes('level 1') || b.toLowerCase().includes('lv1')) return 1;
      return a.localeCompare(b);
    });

    sortedKeys.forEach((cat) => {
      const list = map.get(cat)!;
      result.push({
        category: cat,
        displayName: cat,
        count: list.length
      });
    });

    if (otherLevels.length > 0) {
      result.push({
        category: 'other',
        displayName: t('quests.categoryOther', undefined, 'Khác'),
        count: otherLevels.length
      });
    }

    return result;
  }, [levels, t]);

  // Active levels for Step 2
  const activeLevels = useMemo(() => {
    if (!selectedCategoryQuery) return levels;
    if (selectedCategoryQuery === 'other') {
      return levels.filter((l) => !l.testCategory || l.testCategory.trim() === '');
    }
    return levels.filter((l) => l.testCategory && l.testCategory.trim().toLowerCase() === selectedCategoryQuery.toLowerCase());
  }, [levels, selectedCategoryQuery]);

  // Calculate unique available categories across active levels
  const availableCategories = useMemo(() => {
    const catsSet = new Set<string>();
    activeLevels.forEach((level) => {
      if (level.category && typeof level.category === 'string' && level.category.trim()) {
        catsSet.add(level.category.trim());
      }
    });
    return Array.from(catsSet).sort();
  }, [activeLevels]);

  // Calculate unique available tags across active levels, stripping Level tags
  const availableTags = useMemo(() => {
    const tagsSet = new Set<string>();
    activeLevels.forEach((level) => {
      if (Array.isArray(level.tags)) {
        level.tags.forEach((tag) => {
          if (typeof tag === 'string' && tag.trim().length > 0) {
            const trimmed = tag.trim();
            if (!/^(level\s*\d+|lv\d+|#level\s*\d+)/i.test(trimmed)) {
              tagsSet.add(trimmed);
            }
          }
        });
      }
    });
    return Array.from(tagsSet);
  }, [activeLevels]);

  // Filter & Sort active levels
  const filteredAndSortedLevels = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    
    let result = activeLevels.filter((level) => {
      // 1. Search Query
      if (query) {
        const matchesName = (level.name || '').toLowerCase().includes(query);
        const desc = (level as any).description || '';
        const matchesDesc = typeof desc === 'string' && desc.toLowerCase().includes(query);
        const matchesCat = (level.category || '').toLowerCase().includes(query);
        const matchesTags = Array.isArray(level.tags) && level.tags.some(t => t.toLowerCase().includes(query));
        if (!matchesName && !matchesDesc && !matchesCat && !matchesTags) {
          return false;
        }
      }

      // 2. Category Filter
      if (categoryFilter !== 'all' && (level.category || '') !== categoryFilter) {
        return false;
      }

      // 3. Tag Filter
      if (selectedTag) {
        if (!Array.isArray(level.tags) || !level.tags.includes(selectedTag)) {
          return false;
        }
      }

      return true;
    });

    // 4. Sorting
    return result.sort((a, b) => {
      if (sortBy === 'title') {
        return (a.name || '').localeCompare(b.name || '');
      }
      if (sortBy === 'questions') {
        return (b.questionCount || 0) - (a.questionCount || 0);
      }
      if (sortBy === 'duration') {
        const durA = (a as any).timeLimitMinutes || (a.duration ? parseInt(String(a.duration), 10) : 0) || 0;
        const durB = (b as any).timeLimitMinutes || (b.duration ? parseInt(String(b.duration), 10) : 0) || 0;
        return durB - durA;
      }
      return 0;
    });
  }, [activeLevels, searchQuery, categoryFilter, selectedTag, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedLevels.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const paginatedLevels = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedLevels.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedLevels, currentPage, pageSize]);

  const isFiltered = searchQuery !== '' || categoryFilter !== 'all' || selectedTag !== null || sortBy !== 'newest';

  const handleClearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setSelectedTag(null);
    setSortBy('newest');
  };

  // Access Code Joining States
  const [joinCode, setJoinCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = joinCode.trim();
    if (!cleanCode) {
      setJoinError('Vui lòng nhập mã truy cập.');
      return;
    }

    try {
      setIsJoining(true);
      setJoinError(null);

      const res = await fetch('/api/quest/join-by-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ code: cleanCode })
      });

      let data: any = {};
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          data = await res.json();
        } catch {
          data = {};
        }
      } else {
        const text = await res.text();
        const cleanMsg = text && !text.trim().startsWith('<') ? text : `Request failed with status ${res.status}`;
        throw new Error(cleanMsg);
      }

      if (!res.ok || !data.success || (!data.testId && !data.levelId)) {
        throw new Error(data.error || 'Mã truy cập không hợp lệ hoặc đã hết hạn.');
      }

      const targetTestId = data.testId || data.levelId;
      router.push(`/quest/${encodeURIComponent(targetTestId)}?code=${encodeURIComponent(cleanCode)}`);
    } catch (err: any) {
      console.error('Error joining quest by code:', err);
      setJoinError(err.message || 'Mã truy cập không tồn tại hoặc đã hết hạn.');
    } finally {
      setIsJoining(false);
    }
  };

  const handleStartQuest = async (level: LevelSummary) => {
    const rawModes = level.allowedModes;
    const modes: string[] = (Array.isArray(rawModes) && rawModes.length > 0)
      ? rawModes
      : ['test', 'train'];

    const testId = level.id;

    if (modes.length > 1) {
      setSelectedLevel(level);
    } else {
      const targetMode = modes[0] || 'test';
      try {
        setStartingLevelId(testId);
        const res = await fetch('/api/quest/start', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ testId, mode: targetMode })
        });

        let data: any = {};
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          try {
            data = await res.json();
          } catch {
            data = {};
          }
        } else {
          const text = await res.text();
          const cleanMsg = text && !text.trim().startsWith('<') ? text : `Request failed with status ${res.status}`;
          throw new Error(cleanMsg);
        }

        if (!res.ok || !data.success || !data.attemptId) {
          throw new Error(data.error || `Server returned status ${res.status}`);
        }

        router.push(`/quest/${encodeURIComponent(testId)}?attemptId=${data.attemptId}`);
      } catch (err: any) {
        console.error('Error starting single-mode quest:', err);
        router.push(`/quest/${encodeURIComponent(testId)}`);
        setStartingLevelId(null);
      }
    }
  };

  return (
    <>
      {attempts && attempts.length > 0 && (
        <section className="mb-10" id="in-progress-quests-section">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 shadow-xs">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-ink dark:text-slate-100 flex items-center gap-2.5">
                  <span>{t('quests.inProgressTitle', undefined, 'Bài thi đang thực hiện')}</span>
                  <span className="px-2.5 py-0.5 bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-bold rounded-full">
                    {attempts.length}
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('quests.inProgressSubtitle', undefined, 'Bạn có bài thi chưa hoàn tất. Chọn tiếp tục để hoàn thành bài làm với các câu đã lưu.')}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8" id="in-progress-grid">
            {attempts.map((attempt) => {
              const matchingLevel = levels.find((l) => l.id === (attempt.testId || attempt.levelId));
              const totalQuestions = attempt.totalQuestions || matchingLevel?.questionCount || 0;

              return (
                <InProgressQuestCard
                  key={attempt._id}
                  attempt={attempt}
                  totalQuestions={totalQuestions}
                  onDiscardSuccess={handleAttemptDiscarded}
                />
              );
            })}
          </div>

          <div className="pt-6 border-t border-slate-200/90 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-lg font-black text-ink dark:text-slate-200">
              {t('quests.allAssignedQuestsTitle', undefined, 'Tất cả bài thi được giao')}
            </h3>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
              {levels.length} {t('quests.questsCountUnit', undefined, 'đề thi')}
            </span>
          </div>
        </section>
      )}

      {/* Banner Nhập Mã Bài Thi (Access Code) */}
      <section
        id="join-by-code-banner"
        className="mb-8 p-5 sm:p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs transition-all"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary dark:bg-primary/20 flex items-center justify-center shrink-0 border border-primary/20 shadow-xs">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-ink dark:text-slate-100 flex items-center gap-2">
                {t('quests.haveAccessCodeTitle', undefined, 'Bạn có mã bài thi?')}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {t('quests.haveAccessCodeSubtitle', undefined, 'Nhập mã bài thi được cấp để vào phòng thi và bắt đầu làm bài ngay.')}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleJoinByCode}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto"
          >
            <div className="relative flex-1 sm:w-64">
              <input
                type="text"
                id="join-code-input"
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value);
                  if (joinError) setJoinError(null);
                }}
                placeholder="Ví dụ: MATH-101"
                disabled={isJoining}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-ink dark:text-slate-100 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              id="join-code-submit-btn"
              disabled={isJoining || !joinCode.trim()}
              className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer"
            >
              {isJoining ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang kiểm tra...</span>
                </>
              ) : (
                <>
                  <span>Vào thi</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {joinError && (
          <div
            id="join-code-error-msg"
            className="mt-3.5 pt-3 border-t border-danger/10 text-xs sm:text-sm font-semibold text-danger flex items-center gap-2 animate-in fade-in"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{joinError}</span>
          </div>
        )}
      </section>

      {/* STEP 1: Level/Category Selection Cards (Shown when no category is selected and multiple categories exist) */}
      {levelCategoriesSummary.length > 1 && !selectedCategoryQuery && (
        <section className="mb-10" id="level-selection-step1">
          <LevelCategoryCards
            categories={levelCategoriesSummary}
            onSelectCategory={(catKey) => {
              router.push(`/quests?category=${encodeURIComponent(catKey)}`);
            }}
          />
        </section>
      )}

      {/* STEP 2: Active Category Header with 'Change Level' button */}
      {levelCategoriesSummary.length > 1 && selectedCategoryQuery && (
        <div 
          className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs" 
          id="active-category-header"
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              id="change-level-btn"
              onClick={() => router.push('/quests')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('quests.changeLevelBtn', undefined, 'Đổi cấp độ')}</span>
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xl font-black text-ink dark:text-slate-100">
                  {selectedCategoryQuery === 'other' ? t('quests.categoryOther', undefined, 'Khác') : selectedCategoryQuery}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                  {activeLevels.length} {t('quests.questsCountUnit', undefined, 'bài thi')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quests Toolbar, Grid & Pagination (Shown when category is chosen or when no multi-category exists) */}
      {(selectedCategoryQuery || levelCategoriesSummary.length <= 1) && (
        <>
          {/* Search, Filter & Sort Toolbar */}
          <div className="mb-6 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3" id="quests-toolbar">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Search bar */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  id="quests-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm bài thi theo tên, chủ đề, từ khóa..."
                  className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-medium text-ink dark:text-slate-100 placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Category Filter */}
                {availableCategories.length > 0 && (
                  <div className="relative flex items-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-3 pr-2 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Filter className="w-3.5 h-3.5 text-slate-400 mr-1 shrink-0" />
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="appearance-none bg-transparent outline-none cursor-pointer text-xs font-bold pr-5"
                    >
                      <option value="all">Tất cả danh mục ({activeLevels.length})</option>
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
                  </div>
                )}

                {/* Sort Filter */}
                <div className="relative flex items-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-3 pr-2 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 mr-1 shrink-0" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="appearance-none bg-transparent outline-none cursor-pointer text-xs font-bold pr-5"
                  >
                    <option value="newest">Mới nhất</option>
                    <option value="title">Tên A-Z</option>
                    <option value="questions">Nhiều câu hỏi nhất</option>
                    <option value="duration">Thời gian làm bài</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
                </div>

                {isFiltered && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Xóa bộ lọc</span>
                  </button>
                )}
              </div>
            </div>

            {/* Tag Pills */}
            {availableTags.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5" id="quest-tags-filter-bar">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Tags:</span>
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedTag === null
                      ? 'bg-primary text-white shadow-2xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  Tất cả
                </button>
                {availableTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      selectedTag === tag
                        ? 'bg-primary text-white shadow-2xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="quests-grid">
            {paginatedLevels.map((level, index) => (
              <QuestCard
                key={level.id || index}
                level={level}
                userId={userId || null}
                userRole={userRole}
                onStart={handleStartQuest}
                isStarting={startingLevelId === level.id}
                t={t}
                index={index}
              />
            ))}

            {filteredAndSortedLevels.length === 0 && (
              <div className="col-span-1 md:col-span-2 text-center py-16 px-6 bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-100 dark:border-slate-800 shadow-sm" id="empty-quests-state">
                <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Compass className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-black text-ink dark:text-slate-100 mb-2">{t('quests.noTestsFound')}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
                  {isFiltered ? 'Không tìm thấy bài thi nào phù hợp với bộ lọc hiện tại.' : t('quests.unauthSubtitle')}
                </p>
                {isFiltered ? (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Xóa bộ lọc và xem tất cả
                  </button>
                ) : (userRole === 'educator' || userRole === 'admin') && (
                  <button
                    type="button"
                    id="create-test-from-empty-btn"
                    onClick={() => router.push('/educator/tests/new')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer"
                  >
                    {t('educator.createTestBtn')}
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Pagination Controls */}
      {filteredAndSortedLevels.length > 0 && (
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs" id="quests-pagination">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Hiển thị{' '}
            <span className="font-bold text-ink dark:text-slate-100">
              {Math.min((currentPage - 1) * pageSize + 1, filteredAndSortedLevels.length)}
            </span>
            {' - '}
            <span className="font-bold text-ink dark:text-slate-100">
              {Math.min(currentPage * pageSize, filteredAndSortedLevels.length)}
            </span>{' '}
            trên tổng số <span className="font-bold text-ink dark:text-slate-100">{filteredAndSortedLevels.length}</span> bài thi
            {filteredAndSortedLevels.length !== levels.length && (
              <span className="text-slate-400 font-normal"> (lọc từ {levels.length} bài thi)</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage <= 1}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => {
                  if (totalPages <= 7) return true;
                  if (p === 1 || p === totalPages) return true;
                  return Math.abs(p - currentPage) <= 1;
                })
                .map((p, idx, arr) => {
                  const showEllipsisBefore = idx > 0 && p - arr[idx - 1] > 1;
                  return (
                    <React.Fragment key={p}>
                      {showEllipsisBefore && (
                        <span className="px-1 text-slate-400 text-xs">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setPage(p)}
                        className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          p === currentPage
                            ? 'bg-primary text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  );
                })}
            </div>

            <button
              type="button"
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage >= totalPages}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {selectedLevel && (
        <ModeSelectionModal
          isOpen={!!selectedLevel}
          onClose={() => setSelectedLevel(null)}
          testId={selectedLevel.id}
          levelTitle={selectedLevel.name}
          allowedModes={(selectedLevel.allowedModes && selectedLevel.allowedModes.length > 0) ? selectedLevel.allowedModes : ['test', 'train']}
        />
      )}

      {/* Toast Feedback Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl text-sm font-semibold flex items-center gap-3 bg-emerald-50 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/90 dark:text-emerald-200 dark:border-emerald-800 shadow-xl transition-all animate-in slide-in-from-bottom-5 duration-200"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 text-emerald-700 hover:text-emerald-900 dark:text-emerald-300 dark:hover:text-emerald-100 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}

