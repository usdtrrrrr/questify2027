'use client';

import { Search, ArrowUpDown, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { SubmissionHistorySortOption } from '@/hooks/useSubmissionHistory';

interface HistoryFilterBarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  statusFilter: 'all' | 'passed' | 'failed';
  setStatusFilter: (filter: 'all' | 'passed' | 'failed') => void;
  sortBy: SubmissionHistorySortOption;
  setSortBy: (sort: SubmissionHistorySortOption) => void;
  totalCount: number;
  passedCount: number;
  failedCount: number;
}

export function HistoryFilterBar({
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  sortBy,
  setSortBy,
  totalCount,
  passedCount,
  failedCount
}: HistoryFilterBarProps) {
  const { t } = useLanguage();

  return (
    <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-gray-50/50" id="history-filter-bar">
      <div className="relative flex-1 sm:w-72">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          type="text"
          id="history-search-input"
          placeholder={t('history.searchPlaceholder')}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 pr-4 py-2 w-full text-sm bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2" id="history-filter-buttons">
        <span className="text-xs font-bold text-gray-500 mr-1 hidden lg:inline">{t('history.filterLabel')}:</span>
        <button
          type="button"
          id="filter-all-btn"
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-[#1E1B4B] text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          {t('history.allFilter')} ({totalCount})
        </button>
        <button
          type="button"
          id="filter-passed-btn"
          onClick={() => setStatusFilter('passed')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            statusFilter === 'passed'
              ? 'bg-emerald-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          {t('history.passedFilter')} ({passedCount})
        </button>
        <button
          type="button"
          id="filter-failed-btn"
          onClick={() => setStatusFilter('failed')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            statusFilter === 'failed'
              ? 'bg-red-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          {t('history.failedFilter')} ({failedCount})
        </button>

        {/* Sort selector */}
        <div className="relative flex items-center bg-white border border-gray-300 pl-2.5 pr-7 py-1.5 rounded-lg text-xs font-semibold text-gray-700">
          <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 mr-1 shrink-0" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SubmissionHistorySortOption)}
            className="appearance-none bg-transparent outline-none cursor-pointer text-xs font-bold text-gray-700 pr-1"
          >
            <option value="date-desc">Mới nhất</option>
            <option value="date-asc">Cũ nhất</option>
            <option value="score-desc">Điểm cao nhất</option>
            <option value="score-asc">Điểm thấp nhất</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-2" />
        </div>
      </div>
    </div>
  );
}
