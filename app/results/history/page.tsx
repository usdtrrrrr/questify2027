'use client';

import Link from 'next/link';
import { History, Zap } from 'lucide-react';
import { useSubmissionHistory } from '@/hooks/useSubmissionHistory';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  HistoryStatsSummary,
  HistoryFilterBar,
  HistoryList,
  HistoryLoadingState,
  HistoryUnauthenticatedState,
  HistoryErrorState,
  HistoryEmptyState
} from '@/components/results/history';

export default function HistoryPage() {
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

  if (authStatus === 'loading' || (loading && authStatus === 'authenticated')) {
    return <HistoryLoadingState />;
  }

  if (authStatus === 'unauthenticated') {
    return <HistoryUnauthenticatedState />;
  }

  if (error) {
    return <HistoryErrorState error={error} onRetry={refetch} />;
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8" id="history-page">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-6" id="history-header">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center shadow-sm">
              <History className="w-5 h-5" />
            </div>
            <h1 className="text-3xl font-black text-[#1E1B4B] tracking-tight">{t('history.title')}</h1>
          </div>
          <p className="text-sm text-gray-600 mt-1.5">
            {t('history.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/quests"
            id="history-explore-btn"
            className="px-5 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-sm rounded-xl transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <span>{t('results.exploreMore')}</span>
            <Zap className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Summary Stats Overview */}
      {stats && <HistoryStatsSummary stats={stats} />}

      {/* History List or Empty State */}
      {history.length === 0 ? (
        <HistoryEmptyState />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col" id="history-content-card">
          {/* Controls: Search and Filter */}
          <HistoryFilterBar
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            sortBy={sortBy}
            setSortBy={setSortBy}
            totalCount={history.length}
            passedCount={history.filter(h => h.passed).length}
            failedCount={history.filter(h => !h.passed).length}
          />

          {/* Table / List */}
          <HistoryList items={filteredHistory} formatDate={formatDate} />
        </div>
      )}
    </div>
  );
}
