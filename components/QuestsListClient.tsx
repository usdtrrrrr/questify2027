// components/QuestsListClient.tsx — Tabbed Quests hub ("Dành cho bạn", "Theo cấp độ", "Bài của tôi") with direct mode navigation & confirmation
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { LevelSummary, AttemptRecord } from '@/lib/repository';
import {
  Compass,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  Sparkles,
  Layers,
  History,
  KeyRound
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestCard, type QuestPlayMode } from '@/components/quests/QuestCard';
import { InProgressQuestCard } from '@/components/quests/InProgressQuestCard';
import { LevelCategoryCards } from '@/components/quests/LevelCategoryCards';
import { ForYouQuestsTab } from '@/components/quests/ForYouQuestsTab';
import { MyQuestsTab } from '@/components/quests/MyQuestsTab';
import { AccessCodeModal } from '@/components/quests/AccessCodeModal';
import { ConfirmQuestModeModal } from '@/components/quests/ConfirmQuestModeModal';

export type QuestsTabKey = 'for-you' | 'levels' | 'mine';

interface QuestsListClientProps {
  levels: LevelSummary[];
  forYouQuests?: LevelSummary[];
  inProgressAttempts?: AttemptRecord[];
  userRole?: string;
  userId?: string | null;
  isGuest?: boolean;
  isAdminOrCreator?: boolean;
}

export function QuestsListClient({
  levels,
  forYouQuests,
  inProgressAttempts = [],
  userRole,
  userId,
  isGuest = false,
  isAdminOrCreator
}: QuestsListClientProps): React.ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const [startingTestId, setStartingTestId] = useState<string | null>(null);
  const [startingMode, setStartingMode] = useState<QuestPlayMode | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    level: LevelSummary;
    mode: Extract<QuestPlayMode, 'test' | 'perfect'>;
  } | null>(null);
  const [pendingCodeLaunch, setPendingCodeLaunch] = useState<{
    level: LevelSummary;
    mode: QuestPlayMode;
  } | null>(null);

  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'questions' | 'duration'>('newest');
  const [page, setPage] = useState<number>(1);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState<boolean>(false);
  const pageSize = 6;

  const [deletedAttemptIds, setDeletedAttemptIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedCategoryQuery = searchParams.get('category') || '';
  const tabParam = searchParams.get('tab');

  const activeTab: QuestsTabKey = useMemo(() => {
    if (tabParam === 'levels' || tabParam === 'mine' || tabParam === 'for-you') {
      return tabParam;
    }
    if (selectedCategoryQuery) {
      return 'levels';
    }
    return 'for-you';
  }, [tabParam, selectedCategoryQuery]);

  const handleTabChange = (nextTab: QuestsTabKey) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', nextTab);
    if (nextTab !== 'levels') {
      params.delete('category');
    }
    router.push(`/quests?${params.toString()}`);
  };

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

  useEffect(() => {
    if (!errorMessage) return;
    const timer = setTimeout(() => {
      setErrorMessage(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [errorMessage]);

  const filterKey = `${searchQuery}|${categoryFilter}|${selectedTag}|${sortBy}`;
  const [prevFilterKey, setPrevFilterKey] = useState<string>(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  const handleAttemptDiscarded = (attemptId: string) => {
    setDeletedAttemptIds((prev) => [...prev, attemptId]);
    setToastMessage(t('quests.discardSuccessToast'));
  };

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
        displayName: t('quests.categoryOther'),
        count: otherLevels.length
      });
    }

    return result;
  }, [levels, t]);

  const activeLevels = useMemo(() => {
    if (!selectedCategoryQuery) return levels;
    if (selectedCategoryQuery === 'other') {
      return levels.filter((l) => !l.testCategory || l.testCategory.trim() === '');
    }
    return levels.filter((l) => l.testCategory && l.testCategory.trim().toLowerCase() === selectedCategoryQuery.toLowerCase());
  }, [levels, selectedCategoryQuery]);

  const availableCategories = useMemo(() => {
    const catsSet = new Set<string>();
    activeLevels.forEach((level) => {
      if (level.category && typeof level.category === 'string' && level.category.trim()) {
        catsSet.add(level.category.trim());
      }
    });
    return Array.from(catsSet).sort();
  }, [activeLevels]);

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

  const filteredAndSortedLevels = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const result = activeLevels.filter((level) => {
      if (query) {
        const matchesName = (level.name || '').toLowerCase().includes(query);
        const desc = (level as any).description || '';
        const matchesDesc = typeof desc === 'string' && desc.toLowerCase().includes(query);
        const matchesCat = (level.category || '').toLowerCase().includes(query);
        const matchesTags = Array.isArray(level.tags) && level.tags.some((tg) => tg.toLowerCase().includes(query));
        if (!matchesName && !matchesDesc && !matchesCat && !matchesTags) {
          return false;
        }
      }

      if (categoryFilter !== 'all' && (level.category || '') !== categoryFilter) {
        return false;
      }

      if (selectedTag) {
        if (!Array.isArray(level.tags) || !level.tags.includes(selectedTag)) {
          return false;
        }
      }

      return true;
    });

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
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeB !== timeA) return timeB - timeA;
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

  /**
   * Execute server-verified quest launch with selected mode (`train` | `test` | `perfect`).
   * Preserves server-side access checks (`evaluateTestAccess`), rate-limits (429), and passcode flow (403).
   */
  const executeStartQuest = async (
    level: LevelSummary,
    mode: QuestPlayMode,
    providedCode?: string
  ) => {
    const testId = level.id;
    const targetMode: QuestPlayMode = isGuest ? 'train' : mode;

    try {
      setErrorMessage(null);
      setStartingTestId(testId);
      setStartingMode(targetMode);

      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          testId,
          mode: targetMode,
          ...(providedCode ? { code: providedCode } : {})
        })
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

      // Access code required or invalid -> open AccessCodeModal for this test + mode
      if (res.status === 403 && data.code === 'PASSCODE_INVALID') {
        setStartingTestId(null);
        setStartingMode(null);
        setPendingConfirm(null);
        setPendingCodeLaunch({ level, mode: targetMode });
        setIsCodeModalOpen(true);
        return;
      }

      // Rate limit (429) or permission error (401/403) -> preserve server check & notify user
      if (!res.ok || !data.success || !data.attemptId) {
        setStartingTestId(null);
        setStartingMode(null);
        setPendingConfirm(null);
        setErrorMessage(data.error || `Không thể bắt đầu bài thi (${res.status})`);
        return;
      }

      setPendingConfirm(null);
      setPendingCodeLaunch(null);

      const codeQuery = providedCode ? `&code=${encodeURIComponent(providedCode)}` : '';
      const targetUrl = `/quest/${encodeURIComponent(testId)}?attemptId=${encodeURIComponent(String(data.attemptId))}&mode=${encodeURIComponent(targetMode)}${codeQuery}`;
      router.push(targetUrl);
    } catch (err: any) {
      console.error('Error starting quest:', err);
      setStartingTestId(null);
      setStartingMode(null);
      setPendingConfirm(null);
      setErrorMessage(err?.message || 'Không thể kết nối đến máy chủ. Vui lòng thử lại.');
    }
  };

  /**
   * Mode button click handler from QuestCard:
   * - 'train' (Luyện): enters immediately.
   * - 'test' (Thi) / 'perfect' (Hoàn hảo): opens short ModalShell confirmation first.
   */
  const handleStartQuest = (level: LevelSummary, mode: QuestPlayMode) => {
    const effectiveMode: QuestPlayMode = isGuest ? 'train' : mode;
    if (effectiveMode === 'train') {
      void executeStartQuest(level, 'train');
      return;
    }
    setPendingConfirm({ level, mode: effectiveMode });
  };

  const resolvedForYouQuests = useMemo(() => {
    if (Array.isArray(forYouQuests)) return forYouQuests;
    return [...levels].sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeB !== timeA) return timeB - timeA;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [forYouQuests, levels]);

  return (
    <>
      {/* Top Navigation Tab Bar + Compact Access Code Modal Button */}
      <div
        id="quests-tabs-bar"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-2 sm:p-2.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar" role="tablist">
          <button
            type="button"
            role="tab"
            id="quests-tab-for-you"
            aria-selected={activeTab === 'for-you'}
            onClick={() => handleTabChange('for-you')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'for-you'
                ? 'bg-primary text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{t('quests.tabForYou')}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                activeTab === 'for-you'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {resolvedForYouQuests.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            id="quests-tab-levels"
            aria-selected={activeTab === 'levels'}
            onClick={() => handleTabChange('levels')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'levels'
                ? 'bg-primary text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>{t('quests.tabByLevel')}</span>
          </button>

          <button
            type="button"
            role="tab"
            id="quests-tab-mine"
            aria-selected={activeTab === 'mine'}
            onClick={() => handleTabChange('mine')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'mine'
                ? 'bg-primary text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <History className="w-4 h-4 shrink-0" />
            <span>{t('quests.tabMyQuests')}</span>
            {attempts.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                  activeTab === 'mine'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {attempts.length}
              </span>
            )}
          </button>
        </div>

        {/* Compact Access Code Trigger Button on the right */}
        <button
          type="button"
          id="open-access-code-modal-btn"
          onClick={() => {
            setPendingCodeLaunch(null);
            setIsCodeModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0"
        >
          <KeyRound className="w-4 h-4 shrink-0" />
          <span>{t('quests.enterAccessCodeBtn')}</span>
        </button>
      </div>

      {/* TAB 1: DÀNH CHO BẠN */}
      {activeTab === 'for-you' && (
        <ForYouQuestsTab
          quests={resolvedForYouQuests}
          userId={userId || null}
          userRole={userRole}
          isGuest={isGuest}
          isAdminOrCreator={isAdminOrCreator}
          startingTestId={startingTestId}
          startingMode={startingMode}
          onStartQuest={handleStartQuest}
          onOpenCodeModal={() => {
            setPendingCodeLaunch(null);
            setIsCodeModalOpen(true);
          }}
        />
      )}

      {/* TAB 2: THEO CẤP ĐỘ */}
      {activeTab === 'levels' && (
        <div>
          {attempts && attempts.length > 0 && (
            <section className="mb-10" id="in-progress-quests-section">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 shadow-xs">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-ink dark:text-slate-100 flex items-center gap-2.5">
                      <span>{t('quests.inProgressTitle')}</span>
                      <span className="px-2.5 py-0.5 bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-bold rounded-full">
                        {attempts.length}
                      </span>
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('quests.inProgressSubtitle')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8" id="in-progress-grid">
                {attempts.map((attempt) => {
                  const matchingLevel = levels.find((l) => l.id === attempt.testId);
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
                  {t('quests.allAssignedQuestsTitle')}
                </h3>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                  {levels.length} {t('quests.questsCountUnit')}
                </span>
              </div>
            </section>
          )}

          {/* STEP 1: Level/Category Selection Cards */}
          {levelCategoriesSummary.length > 1 && !selectedCategoryQuery && (
            <section className="mb-10" id="level-selection-step1">
              <LevelCategoryCards
                categories={levelCategoriesSummary}
                onSelectCategory={(catKey) => {
                  router.push(`/quests?tab=levels&category=${encodeURIComponent(catKey)}`);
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
                  onClick={() => router.push('/quests?tab=levels')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t('quests.changeLevelBtn')}</span>
                </button>
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl font-black text-ink dark:text-slate-100">
                      {selectedCategoryQuery === 'other' ? t('quests.categoryOther') : selectedCategoryQuery}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                      {activeLevels.length} {t('quests.questsCountUnit')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quests Toolbar, Grid & Pagination */}
          {(selectedCategoryQuery || levelCategoriesSummary.length <= 1) && (
            <>
              <div className="mb-6 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3" id="quests-toolbar">
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      id="quests-search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('quests.searchPlaceholder')}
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

                  <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                    {availableCategories.length > 0 && (
                      <div className="relative flex-1 sm:flex-initial flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-3 pr-2 py-2 sm:py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <Filter className="w-3.5 h-3.5 text-slate-400 mr-1.5 shrink-0" />
                        <select
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className="appearance-none bg-transparent outline-none cursor-pointer text-xs font-bold pr-5 w-full"
                        >
                          <option value="all">{t('quests.allCategoriesOption')} ({activeLevels.length})</option>
                          {availableCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
                      </div>
                    )}

                    <div className="relative flex-1 sm:flex-initial flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-3 pr-2 py-2 sm:py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 mr-1.5 shrink-0" />
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="appearance-none bg-transparent outline-none cursor-pointer text-xs font-bold pr-5 w-full"
                      >
                        <option value="newest">{t('quests.sortNewest')}</option>
                        <option value="title">{t('quests.sortTitle')}</option>
                        <option value="questions">{t('quests.sortQuestions')}</option>
                        <option value="duration">{t('quests.sortDuration')}</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
                    </div>

                    {isFiltered && (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="w-full sm:w-auto justify-center px-3 py-2 sm:py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{t('quests.clearFilters')}</span>
                      </button>
                    )}
                  </div>
                </div>

                {availableTags.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5" id="quest-tags-filter-bar">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                      {t('quests.tagsLabel')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTag(null)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedTag === null
                          ? 'bg-primary text-white shadow-2xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {t('quests.allFilterChip')}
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
                    isGuest={isGuest}
                    isStarting={startingTestId === level.id}
                    startingMode={startingTestId === level.id ? startingMode : null}
                    onStart={handleStartQuest}
                    onOpenCodeModal={() => {
                      setPendingCodeLaunch(null);
                      setIsCodeModalOpen(true);
                    }}
                  />
                ))}

                {filteredAndSortedLevels.length === 0 && (
                  <div className="col-span-1 md:col-span-2 text-center py-16 px-6 bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-100 dark:border-slate-800 shadow-sm" id="empty-quests-state">
                    <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Compass className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-black text-ink dark:text-slate-100 mb-2">{t('quests.noTestsFound')}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
                      {isFiltered ? t('quests.noMatchingFilter') : t('quests.unauthSubtitle')}
                    </p>
                    {isFiltered ? (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                      >
                        {t('quests.clearFiltersAndShowAll')}
                      </button>
                    ) : (
                      (userRole === 'educator' || userRole === 'admin') && (
                        <button
                          type="button"
                          id="create-test-from-empty-btn"
                          onClick={() => router.push('/educator/tests/new')}
                          className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer"
                        >
                          {t('educator.createTestBtn')}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs" id="quests-pagination">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t('quests.paginationShowing')}{' '}
                    <span className="font-bold text-ink dark:text-slate-100">
                      {Math.min((currentPage - 1) * pageSize + 1, filteredAndSortedLevels.length)}
                    </span>
                    {' - '}
                    <span className="font-bold text-ink dark:text-slate-100">
                      {Math.min(currentPage * pageSize, filteredAndSortedLevels.length)}
                    </span>{' '}
                    {t('quests.paginationOf')}{' '}
                    <span className="font-bold text-ink dark:text-slate-100">{filteredAndSortedLevels.length}</span>{' '}
                    {t('quests.questsCountUnit')}
                    {filteredAndSortedLevels.length !== activeLevels.length && (
                      <span className="text-slate-400 font-normal">
                        {' '}
                        ({t('quests.paginationFilteredFrom', { total: activeLevels.length })})
                      </span>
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
                      <span>{t('quests.paginationPrev')}</span>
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
                              {showEllipsisBefore && <span className="px-1 text-slate-400 text-xs">...</span>}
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
                      <span>{t('quests.paginationNext')}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: BÀI CỦA TÔI */}
      {activeTab === 'mine' && (
        <MyQuestsTab
          levels={levels}
          attempts={attempts}
          isGuest={isGuest}
          onAttemptDiscarded={handleAttemptDiscarded}
        />
      )}

      {/* Short Confirmation ModalShell for Mode Thi ("tính giờ") and Mode Hoàn hảo ("sai là làm lại từ đầu") */}
      <ConfirmQuestModeModal
        isOpen={Boolean(pendingConfirm)}
        level={pendingConfirm?.level || null}
        mode={pendingConfirm?.mode || null}
        isStarting={Boolean(startingTestId && pendingConfirm && startingTestId === pendingConfirm.level.id)}
        onClose={() => setPendingConfirm(null)}
        onConfirm={(lvl, confirmedMode) => {
          void executeStartQuest(lvl, confirmedMode);
        }}
      />

      <AccessCodeModal
        isOpen={isCodeModalOpen}
        onClose={() => {
          setIsCodeModalOpen(false);
          setPendingCodeLaunch(null);
        }}
        onSuccess={(matchedTestId, cleanCode) => {
          setIsCodeModalOpen(false);
          if (pendingCodeLaunch && pendingCodeLaunch.level.id === matchedTestId) {
            void executeStartQuest(pendingCodeLaunch.level, pendingCodeLaunch.mode, cleanCode);
            return;
          }
          const matchedLevel = levels.find((l) => l.id === matchedTestId);
          if (matchedLevel && pendingCodeLaunch) {
            void executeStartQuest(matchedLevel, pendingCodeLaunch.mode, cleanCode);
            return;
          }
          router.push(`/quest/${encodeURIComponent(matchedTestId)}?code=${encodeURIComponent(cleanCode)}`);
        }}
      />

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

      {errorMessage && (
        <div
          role="alert"
          id="quest-start-error-toast"
          className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl text-sm font-semibold flex items-center gap-3 bg-rose-50 text-rose-900 border border-rose-200 dark:bg-rose-950/90 dark:text-rose-200 dark:border-rose-800 shadow-xl transition-all animate-in slide-in-from-bottom-5 duration-200 max-w-md"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="p-1 text-rose-700 hover:text-rose-900 dark:text-rose-300 dark:hover:text-rose-100 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}
