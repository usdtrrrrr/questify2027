// components/quests/ForYouQuestsTab.tsx — Single-row filter bar, URL-synced Card/List view toggle, level-grouped list, and collapsible Drafts group
'use client';

import React, { useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Compass, ChevronDown, ChevronRight, LayoutGrid, List } from 'lucide-react';
import type { LevelSummary } from '@/lib/repository';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { getQuestLevelTheme } from '@/lib/utils/category-theme';
import { QuestCard, type QuestPlayMode } from '@/components/quests/QuestCard';
import { QuestListRow } from '@/components/quests/QuestListRow';

export type QuestViewMode = 'card' | 'list';

export interface ForYouQuestsTabProps {
  quests: LevelSummary[];
  userId?: string | null;
  userRole?: string;
  isGuest?: boolean;
  isAdminOrCreator?: boolean;
  startingTestId: string | null;
  startingMode?: QuestPlayMode | null;
  onStartQuest: (level: LevelSummary, mode: QuestPlayMode) => void;
  onOpenCodeModal: () => void;
}

const LEVEL_SORT_ORDER: Record<string, number> = {
  'Level 1': 1,
  'Level 2': 2,
  'Level 3': 3
};

export function ForYouQuestsTab({
  quests,
  userId = null,
  userRole = 'user',
  isGuest = false,
  isAdminOrCreator,
  startingTestId,
  startingMode = null,
  onStartQuest,
  onOpenCodeModal
}: ForYouQuestsTabProps): React.ReactElement {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedLevelChip, setSelectedLevelChip] = useState<string>('all');
  const [selectedStatusChip, setSelectedStatusChip] = useState<'all' | 'not_started' | 'completed'>('all');
  const [isDraftsOpen, setIsDraftsOpen] = useState<boolean>(false);

  const effectiveGuest = Boolean(isGuest || userRole === 'guest');
  const effectiveAdminOrCreator = useMemo(() => {
    if (typeof isAdminOrCreator === 'boolean') return isAdminOrCreator;
    if (effectiveGuest) return false;
    if (userRole === 'admin' || userRole === 'educator') return true;
    return quests.some(
      (q) => Boolean(userId) && Boolean(q.createdBy) && String(q.createdBy) === String(userId)
    );
  }, [isAdminOrCreator, effectiveGuest, userRole, quests, userId]);

  const defaultViewMode: QuestViewMode = effectiveAdminOrCreator ? 'list' : 'card';
  const viewParam = searchParams.get('view');
  const activeView: QuestViewMode =
    viewParam === 'card' || viewParam === 'list' ? viewParam : defaultViewMode;

  const handleViewChange = (nextView: QuestViewMode) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('view', nextView);
    router.replace(`/quests?${params.toString()}`, { scroll: false });
  };

  const resolveQuestLevelLabel = (q: LevelSummary): string => {
    const theme = getQuestLevelTheme(q);
    return theme.canonicalLabel || q.levelLabel || q.testCategory || t('quests.categoryOther');
  };

  const availableLevels = useMemo(() => {
    const set = new Set<string>();
    quests.forEach((q) => {
      const lbl = resolveQuestLevelLabel(q);
      if (lbl) set.add(lbl);
    });
    return Array.from(set).sort((a, b) => {
      const orderA = LEVEL_SORT_ORDER[a] ?? 99;
      const orderB = LEVEL_SORT_ORDER[b] ?? 99;
      if (orderA !== orderB) return orderA - orderB;
      return a.localeCompare(b);
    });
  }, [quests, t]);

  const filteredQuests = useMemo(() => {
    return quests
      .filter((q) => {
        if (selectedLevelChip !== 'all') {
          if (resolveQuestLevelLabel(q) !== selectedLevelChip) return false;
        }
        if (selectedStatusChip !== 'all') {
          const status = q.attemptStatus || 'not_started';
          if (status !== selectedStatusChip) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (timeB !== timeA) return timeB - timeA;
        return (a.name || '').localeCompare(b.name || '');
      });
  }, [quests, selectedLevelChip, selectedStatusChip, t]);

  const publishedQuests = useMemo(
    () => filteredQuests.filter((q) => q.isPublished !== false),
    [filteredQuests]
  );

  const draftQuests = useMemo(
    () => (effectiveAdminOrCreator ? filteredQuests.filter((q) => q.isPublished === false) : []),
    [filteredQuests, effectiveAdminOrCreator]
  );

  const groupedPublishedByLevel = useMemo(() => {
    const groupsMap = new Map<string, LevelSummary[]>();
    publishedQuests.forEach((q) => {
      const lbl = resolveQuestLevelLabel(q);
      const list = groupsMap.get(lbl) || [];
      list.push(q);
      groupsMap.set(lbl, list);
    });

    return Array.from(groupsMap.entries())
      .sort(([a], [b]) => {
        const orderA = LEVEL_SORT_ORDER[a] ?? 99;
        const orderB = LEVEL_SORT_ORDER[b] ?? 99;
        if (orderA !== orderB) return orderA - orderB;
        return a.localeCompare(b);
      })
      .map(([levelName, items]) => ({
        levelName,
        topBarClass: getQuestLevelTheme(levelName).topBar,
        items
      }));
  }, [publishedQuests, t]);

  const renderQuestItems = (items: LevelSummary[]) => {
    if (activeView === 'card') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" id="for-you-quests-grid">
          {items.map((level) => (
            <QuestCard
              key={level.id}
              level={level}
              userId={userId}
              userRole={userRole}
              isGuest={isGuest}
              isStarting={startingTestId === level.id}
              startingMode={startingTestId === level.id ? startingMode : null}
              onStart={onStartQuest}
              onOpenCodeModal={onOpenCodeModal}
            />
          ))}
        </div>
      );
    }

    return (
      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {items.map((level) => (
          <QuestListRow
            key={level.id}
            level={level}
            userRole={userRole}
            isGuest={isGuest}
            isStarting={startingTestId === level.id}
            startingMode={startingTestId === level.id ? startingMode : null}
            onStart={onStartQuest}
            onOpenCodeModal={onOpenCodeModal}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-5" id="for-you-quests-tab">
      {/* Single-Row Compact Filter Bar + View Switcher */}
      <div
        id="for-you-filters-bar"
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 px-3.5 py-3 shadow-2xs flex items-center justify-between gap-2.5"
      >
        {/* Mobile Dropdowns: Level & Status on a single row */}
        <div className="flex sm:hidden items-center gap-2 flex-1 min-w-0" id="for-you-mobile-dropdowns">
          <div className="relative flex-1 min-w-0">
            <select
              id="mobile-level-filter-select"
              value={selectedLevelChip}
              onChange={(e) => setSelectedLevelChip(e.target.value)}
              aria-label={t('quests.levelFilterLabel')}
              className="w-full appearance-none bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-2.5 pr-7 py-2 text-xs font-bold text-ink dark:text-slate-100 outline-none focus:border-primary truncate cursor-pointer"
            >
              <option value="all">{t('quests.levelAllOption', { count: quests.length })}</option>
              {availableLevels.map((lvl) => {
                const count = quests.filter((q) => resolveQuestLevelLabel(q) === lvl).length;
                return (
                  <option key={lvl} value={lvl}>
                    {lvl} ({count})
                  </option>
                );
              })}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative flex-1 min-w-0">
            <select
              id="mobile-status-filter-select"
              value={selectedStatusChip}
              onChange={(e) => setSelectedStatusChip(e.target.value as 'all' | 'not_started' | 'completed')}
              aria-label={t('quests.statusFilterLabel')}
              className="w-full appearance-none bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-2.5 pr-7 py-2 text-xs font-bold text-ink dark:text-slate-100 outline-none focus:border-primary truncate cursor-pointer"
            >
              <option value="all">{t('quests.statusAllOption')}</option>
              <option value="not_started">{t('quests.statusNotStarted')}</option>
              <option value="completed">{t('quests.statusCompleted')}</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Desktop Single-Row Filter Chips: Level + Status */}
        <div className="hidden sm:flex flex-wrap items-center gap-x-3 gap-y-2 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5" id="for-you-level-chips">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-0.5">
              {t('quests.levelFilterLabel')}
            </span>
            <button
              type="button"
              id="chip-level-all"
              onClick={() => setSelectedLevelChip('all')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
                selectedLevelChip === 'all'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {t('quests.allFilterChip')} ({quests.length})
            </button>
            {availableLevels.map((lvl) => {
              const count = quests.filter((q) => resolveQuestLevelLabel(q) === lvl).length;
              return (
                <button
                  key={lvl}
                  type="button"
                  id={`chip-level-${lvl.replace(/\s+/g, '-').toLowerCase()}`}
                  onClick={() => setSelectedLevelChip(lvl === selectedLevelChip ? 'all' : lvl)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
                    selectedLevelChip === lvl
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {lvl} ({count})
                </button>
              );
            })}
          </div>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 shrink-0" aria-hidden="true" />

          <div className="flex flex-wrap items-center gap-1.5" id="for-you-status-chips">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-0.5">
              {t('quests.statusFilterLabel')}
            </span>
            {(['all', 'not_started', 'completed'] as const).map((statusKey) => {
              const label =
                statusKey === 'all'
                  ? t('quests.allFilterChip')
                  : statusKey === 'not_started'
                  ? t('quests.statusNotStarted')
                  : t('quests.statusCompleted');
              const isSelected = selectedStatusChip === statusKey;
              return (
                <button
                  key={statusKey}
                  type="button"
                  id={`chip-status-${statusKey.replace('_', '-')}`}
                  onClick={() => setSelectedStatusChip(statusKey)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Card / List Toggle Switch (Synced in URL ?view=card|list) */}
        <div
          id="for-you-view-toggle"
          role="group"
          aria-label={t('quests.viewModeAria')}
          className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shrink-0"
        >
          <button
            type="button"
            id="view-toggle-card-btn"
            aria-pressed={activeView === 'card'}
            onClick={() => handleViewChange('card')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer ${
              activeView === 'card'
                ? 'bg-white dark:bg-slate-900 text-ink dark:text-slate-100 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-ink dark:hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">{t('quests.viewCard')}</span>
          </button>

          <button
            type="button"
            id="view-toggle-list-btn"
            aria-pressed={activeView === 'list'}
            onClick={() => handleViewChange('list')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer ${
              activeView === 'list'
                ? 'bg-white dark:bg-slate-900 text-ink dark:text-slate-100 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-ink dark:hover:text-slate-200'
            }`}
          >
            <List className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">{t('quests.viewList')}</span>
          </button>
        </div>
      </div>

      {/* Main Content: Empty State vs Card View vs Level-Grouped List View */}
      {publishedQuests.length === 0 && draftQuests.length === 0 ? (
        <div
          id="for-you-empty-state"
          className="text-center py-14 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xs"
        >
          <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Compass className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-black text-ink dark:text-slate-100 mb-1">
            {t('quests.noTestsFound')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-4">
            {t('quests.noMatchingFilter')}
          </p>
          {(selectedLevelChip !== 'all' || selectedStatusChip !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedLevelChip('all');
                setSelectedStatusChip('all');
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {t('quests.clearFiltersAndShowAll')}
            </button>
          )}
        </div>
      ) : (
        <>
          {publishedQuests.length > 0 && (
            activeView === 'card' ? (
              renderQuestItems(publishedQuests)
            ) : (
              <div className="space-y-4" id="for-you-quests-list-grouped">
                {groupedPublishedByLevel.map((group) => (
                  <section
                    key={group.levelName}
                    id={`quest-level-group-${group.levelName.replace(/\s+/g, '-').toLowerCase()}`}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-2xs"
                  >
                    <div className={`h-[3px] w-full ${group.topBarClass}`} aria-hidden="true" />
                    <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                      <h3 className="text-xs sm:text-sm font-bold text-ink dark:text-slate-100 tracking-tight">
                        {group.levelName}
                      </h3>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        {group.items.length}
                      </span>
                    </div>
                    {renderQuestItems(group.items)}
                  </section>
                ))}
              </div>
            )
          )}

          {/* Collapsible Drafts Section at the Bottom for Admin/Creator */}
          {effectiveAdminOrCreator && draftQuests.length > 0 && (
            <section
              id="for-you-drafts-group"
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-2xs"
            >
              <button
                type="button"
                id="for-you-drafts-toggle"
                aria-expanded={isDraftsOpen}
                onClick={() => setIsDraftsOpen((prev) => !prev)}
                className="w-full px-4 py-3 flex items-center justify-between text-left bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors duration-200 cursor-pointer"
              >
                <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                  {t('quests.draftGroupTitle', { count: draftQuests.length })}
                </span>
                <ChevronRight
                  className={`w-4 h-4 text-slate-500 transition-transform duration-200 motion-reduce:transition-none ${
                    isDraftsOpen ? 'rotate-90' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isDraftsOpen && (
                <div
                  id="for-you-drafts-content"
                  className={`border-t border-slate-200/80 dark:border-slate-800 ${
                    activeView === 'card' ? 'p-4' : ''
                  }`}
                >
                  {renderQuestItems(draftQuests)}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
