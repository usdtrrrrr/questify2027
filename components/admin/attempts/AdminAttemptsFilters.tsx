// components/admin/attempts/AdminAttemptsFilters.tsx — Filter controls for search, status, test, mode, and hanging time
'use client';

import React from 'react';
import { Search, Filter, RotateCcw, ChevronDown, Clock } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AdminAttemptsFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  status: string;
  onStatusChange: (val: string) => void;
  testId: string;
  onTestIdChange: (val: string) => void;
  mode: string;
  onModeChange: (val: string) => void;
  staleOnly: boolean;
  onStaleOnlyChange: (val: boolean) => void;
  availableTests: { id: string; title: string }[];
  onReset: () => void;
}

export function AdminAttemptsFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  testId,
  onTestIdChange,
  mode,
  onModeChange,
  staleOnly,
  onStaleOnlyChange,
  availableTests,
  onReset
}: AdminAttemptsFiltersProps) {
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800 shadow-2xs mb-5 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* 1. Search Bar */}
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={isVi ? 'Tìm theo tên, email, test ID...' : 'Search student, email, test ID...'}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-primary focus:bg-white dark:focus:bg-slate-900 transition-all"
          />
        </div>

        {/* 2. Status Filter */}
        <div className="lg:col-span-2 relative">
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            aria-label={t('admin.filterStatus')}
            className="w-full appearance-none pl-3 pr-8 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:outline-hidden focus:ring-2 focus:ring-primary cursor-pointer"
          >
            <option value="all">{t('admin.allStatuses') || (isVi ? 'Tất cả trạng thái' : 'All Statuses')}</option>
            <option value="in_progress">{t('admin.statusInProgress') || (isVi ? 'Đang làm dở' : 'In Progress')}</option>
            <option value="expired">{t('admin.statusExpired') || (isVi ? 'Đã hết hạn' : 'Expired')}</option>
            <option value="flagged">{t('admin.statusFlagged') || (isVi ? 'Cần kiểm tra (Flagged)' : 'Flagged')}</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 3. Test Filter */}
        <div className="lg:col-span-3 relative">
          <select
            value={testId}
            onChange={(e) => onTestIdChange(e.target.value)}
            aria-label={t('admin.filterTest')}
            className="w-full appearance-none pl-3 pr-8 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:outline-hidden focus:ring-2 focus:ring-primary cursor-pointer truncate"
          >
            <option value="">{t('admin.filterTest') || (isVi ? 'Tất cả bài thi' : 'All Tests')}</option>
            {availableTests.map((tItem) => (
              <option key={tItem.id} value={tItem.id}>
                {tItem.title}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 4. Mode Filter */}
        <div className="lg:col-span-2 relative">
          <select
            value={mode}
            onChange={(e) => onModeChange(e.target.value)}
            aria-label={t('admin.filterMode')}
            className="w-full appearance-none pl-3 pr-8 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:outline-hidden focus:ring-2 focus:ring-primary cursor-pointer"
          >
            <option value="">{isVi ? 'Tất cả chế độ' : 'All Modes'}</option>
            <option value="test">{isVi ? 'Thi thử (Test)' : 'Test Mode'}</option>
            <option value="train">{isVi ? 'Luyện tập (Train)' : 'Train Mode'}</option>
            <option value="perfect">{isVi ? 'Thử thách (Perfect)' : 'Perfect Mode'}</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 5. Reset Button */}
        <div className="lg:col-span-1 flex justify-end">
          <button
            type="button"
            onClick={onReset}
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title={isVi ? 'Đặt lại bộ lọc' : 'Reset filters'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick toggle chips */}
      <div className="flex items-center gap-2 pt-1 text-xs">
        <button
          type="button"
          onClick={() => onStaleOnlyChange(!staleOnly)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border font-semibold transition-all cursor-pointer ${
            staleOnly
              ? 'bg-amber-500 text-white border-amber-600 shadow-2xs'
              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{t('admin.staleOnly') || (isVi ? 'Chỉ xem bài treo > 24h' : 'Only stale > 24h')}</span>
        </button>
      </div>
    </div>
  );
}
