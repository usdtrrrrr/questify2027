// components/quests/MyQuestsTab.tsx — Reuses in-progress attempts and submission history for the "Bài của tôi" tab
'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, GraduationCap, School } from 'lucide-react';
import type { LevelSummary, AttemptRecord } from '@/lib/repository';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { InProgressQuestCard } from '@/components/quests/InProgressQuestCard';
import { useSubmissionHistory } from '@/hooks/useSubmissionHistory';
import {
  HistoryStatsSummary,
  HistoryFilterBar,
  HistoryList,
  HistoryLoadingState,
  HistoryErrorState,
  HistoryEmptyState
} from '@/components/results/history';

export interface MyQuestsTabProps {
  levels: LevelSummary[];
  attempts: AttemptRecord[];
  isGuest?: boolean;
  onAttemptDiscarded: (attemptId: string) => void;
}

export function MyQuestsTab({
  levels,
  attempts,
  isGuest = false,
  onAttemptDiscarded
}: MyQuestsTabProps): React.ReactElement {
  const { t } = useLanguage();
  const {
    authStatus,
    history,
    loading,
    error,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    sortBy,
    setSortBy,
    filteredHistory,
    stats,
    refetch,
    formatDate
  } = useSubmissionHistory();

  if (isGuest || authStatus === 'unauthenticated') {
    return (
      <div
        id="my-quests-guest-state"
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-8 sm:p-10 text-center max-w-xl mx-auto shadow-xs"
      >
        <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
          <GraduationCap className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-black text-ink dark:text-slate-100 mb-2">
          {t('quests.guestMyQuestsSignInTitle')}
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
          {t('quests.guestMyQuestsSignInDesc')}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/student-login"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all"
          >
            <GraduationCap className="w-4 h-4" />
            <span>{t('quests.studentLoginBtn')}</span>
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm rounded-xl transition-all"
          >
            <School className="w-4 h-4" />
            <span>{t('quests.teacherAdminLoginBtn')}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" id="my-quests-tab-content">
      {/* Active In-Progress Attempts */}
      {attempts.length > 0 && (
        <section id="my-quests-in-progress-section">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center border border-amber-500/20 shadow-xs">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-ink dark:text-slate-100 flex items-center gap-2">
                <span>{t('quests.inProgressTitle')}</span>
                <span className="px-2.5 py-0.5 bg-amber-500/15 text-amber-800 border border-amber-500/30 text-xs font-bold rounded-full">
                  {attempts.length}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('quests.inProgressSubtitle')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {attempts.map((attempt) => {
              const matchingLevel = levels.find((l) => l.id === (attempt.testId || attempt.levelId));
              const totalQuestions = attempt.totalQuestions || matchingLevel?.questionCount || 0;
              return (
                <InProgressQuestCard
                  key={attempt._id}
                  attempt={attempt}
                  totalQuestions={totalQuestions}
                  onDiscardSuccess={onAttemptDiscarded}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Completed Submission History */}
      <section id="my-quests-history-section" className="space-y-6">
        {loading ? (
          <HistoryLoadingState />
        ) : error ? (
          <HistoryErrorState error={error} onRetry={refetch} />
        ) : (
          <>
            {stats && <HistoryStatsSummary stats={stats} />}
            {history.length === 0 ? (
              <HistoryEmptyState />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
                <HistoryFilterBar
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  statusFilter={statusFilter}
                  setStatusFilter={setStatusFilter}
                  sortBy={sortBy}
                  setSortBy={setSortBy}
                  totalCount={history.length}
                  passedCount={history.filter((h) => h.passed).length}
                  failedCount={history.filter((h) => !h.passed).length}
                />
                <HistoryList items={filteredHistory} formatDate={formatDate} />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
