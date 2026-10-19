// components/quests/ForYouQuestsTab.tsx — Flat server-filtered quest list with Level & Status filter chips sorted newest first
'use client';

import React, { useState, useMemo } from 'react';
import { Compass } from 'lucide-react';
import type { LevelSummary } from '@/lib/repository';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestCard, type QuestPlayMode } from '@/components/quests/QuestCard';

export interface ForYouQuestsTabProps {
  quests: LevelSummary[];
  userId?: string | null;
  userRole?: string;
  isGuest?: boolean;
  startingTestId: string | null;
  startingMode?: QuestPlayMode | null;
  onStartQuest: (level: LevelSummary, mode: QuestPlayMode) => void;
  onOpenCodeModal: () => void;
}

export function ForYouQuestsTab({
  quests,
  userId = null,
  userRole = 'user',
  isGuest = false,
  startingTestId,
  startingMode = null,
  onStartQuest,
  onOpenCodeModal
}: ForYouQuestsTabProps): React.ReactElement {
  const { t } = useLanguage();
  const [selectedLevelChip, setSelectedLevelChip] = useState<string>('all');
  const [selectedStatusChip, setSelectedStatusChip] = useState<'all' | 'not_started' | 'completed'>('all');

  const availableLevels = useMemo(() => {
    const set = new Set<string>();
    quests.forEach((q) => {
      const lbl = q.levelLabel || q.testCategory || t('quests.categoryOther');
      if (lbl) set.add(lbl);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [quests, t]);

  const filteredQuests = useMemo(() => {
    return quests
      .filter((q) => {
        if (selectedLevelChip !== 'all') {
          const lbl = q.levelLabel || q.testCategory || t('quests.categoryOther');
          if (lbl !== selectedLevelChip) return false;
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

  return (
    <div className="space-y-5" id="for-you-quests-tab">
      {/* Filter Chips Toolbar: Level & Status */}
      <div
        id="for-you-filters-bar"
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
      >
        {/* Level Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5" id="for-you-level-chips">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">
            {t('quests.levelFilterLabel')}
          </span>
          <button
            type="button"
            id="chip-level-all"
            onClick={() => setSelectedLevelChip('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedLevelChip === 'all'
                ? 'bg-primary text-white shadow-2xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            {t('quests.allFilterChip')} ({quests.length})
          </button>
          {availableLevels.map((lvl) => {
            const count = quests.filter((q) => (q.levelLabel || q.testCategory || t('quests.categoryOther')) === lvl).length;
            return (
              <button
                key={lvl}
                type="button"
                id={`chip-level-${lvl.replace(/\s+/g, '-').toLowerCase()}`}
                onClick={() => setSelectedLevelChip(lvl === selectedLevelChip ? 'all' : lvl)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedLevelChip === lvl
                    ? 'bg-primary text-white shadow-2xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {lvl} ({count})
              </button>
            );
          })}
        </div>

        {/* Status Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5" id="for-you-status-chips">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">
            {t('quests.statusFilterLabel')}
          </span>
          <button
            type="button"
            id="chip-status-all"
            onClick={() => setSelectedStatusChip('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedStatusChip === 'all'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            {t('quests.allFilterChip')}
          </button>
          <button
            type="button"
            id="chip-status-not-started"
            onClick={() => setSelectedStatusChip('not_started')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedStatusChip === 'not_started'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            {t('quests.statusNotStarted')}
          </button>
          <button
            type="button"
            id="chip-status-completed"
            onClick={() => setSelectedStatusChip('completed')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedStatusChip === 'completed'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            {t('quests.statusCompleted')}
          </button>
        </div>
      </div>

      {/* Shared QuestCard Grid */}
      {filteredQuests.length === 0 ? (
        <div
          id="for-you-empty-state"
          className="text-center py-14 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xs"
        >
          <div className="w-14 h-14 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-3">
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
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {t('quests.clearFiltersAndShowAll')}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" id="for-you-quests-grid">
          {filteredQuests.map((level) => (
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
      )}
    </div>
  );
}
