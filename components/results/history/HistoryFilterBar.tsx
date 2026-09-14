'use client';

import { Search } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface HistoryFilterBarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  statusFilter: 'all' | 'passed' | 'failed';
  setStatusFilter: (filter: 'all' | 'passed' | 'failed') => void;
  totalCount: number;
  passedCount: number;
  failedCount: number;
}

export function HistoryFilterBar({
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  totalCount,
  passedCount,
  failedCount
}: HistoryFilterBarProps) {
  const { t } = useLanguage();

  return (
    <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50/50" id="history-filter-bar">
      <div className="relative w-full sm:w-72">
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

      <div className="flex items-center gap-2 w-full sm:w-auto" id="history-filter-buttons">
        <span className="text-xs font-bold text-gray-500 mr-1 hidden sm:inline">{t('history.filterLabel')}:</span>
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
      </div>
    </div>
  );
}
