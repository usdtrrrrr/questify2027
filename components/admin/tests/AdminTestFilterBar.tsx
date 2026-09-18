'use client';

import React from 'react';
import Link from 'next/link';
import { Search, Grid, List, Plus, X, Filter } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export type ViewMode = 'grid' | 'compact';
export type StatusFilter = 'all' | 'published' | 'draft';
export type AccessFilter = 'all' | 'public' | 'protected';

interface AdminTestFilterBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (status: StatusFilter) => void;
  accessFilter: AccessFilter;
  onAccessFilterChange: (access: AccessFilter) => void;
  selectedTag: string;
  onTagChange: (tag: string) => void;
  availableTags: string[];
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onResetFilters: () => void;
  isFiltered: boolean;
  totalFiltered: number;
}

export function AdminTestFilterBar({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  accessFilter,
  onAccessFilterChange,
  selectedTag,
  onTagChange,
  availableTags,
  viewMode,
  onViewModeChange,
  onResetFilters,
  isFiltered,
  totalFiltered
}: AdminTestFilterBarProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3.5" id="admin-test-filter-bar">
      {/* Top Search & Primary Action Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            id="admin-tests-search-input"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('admin.searchTestsPlaceholder', undefined, 'Search assessments by title, ID, tag, or creator...')}
            className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* View Mode Switcher & Create Test Button */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          {/* View Mode Toggle: Grid vs Compact */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/80">
            <button
              type="button"
              id="view-mode-grid-btn"
              onClick={() => onViewModeChange('grid')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Card Grid View"
            >
              <Grid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              type="button"
              id="view-mode-compact-btn"
              onClick={() => onViewModeChange('compact')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'compact'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Compact Card Stream View"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Stream</span>
            </button>
          </div>

          {/* Create Assessment Button */}
          <Link
            href="/educator/tests/new"
            id="admin-create-test-btn"
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Test</span>
          </Link>
        </div>
      </div>

      {/* Filter Chips Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/70 text-xs">
            <button
              type="button"
              onClick={() => onStatusFilterChange('all')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All Status
            </button>
            <button
              type="button"
              onClick={() => onStatusFilterChange('published')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                statusFilter === 'published'
                  ? 'bg-emerald-50 text-emerald-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              🟢 Published
            </button>
            <button
              type="button"
              onClick={() => onStatusFilterChange('draft')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                statusFilter === 'draft'
                  ? 'bg-slate-200 text-slate-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Draft
            </button>
          </div>

          {/* Access Filter */}
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/70 text-xs">
            <button
              type="button"
              onClick={() => onAccessFilterChange('all')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                accessFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All Access
            </button>
            <button
              type="button"
              onClick={() => onAccessFilterChange('public')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                accessFilter === 'public'
                  ? 'bg-emerald-50 text-emerald-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Public
            </button>
            <button
              type="button"
              onClick={() => onAccessFilterChange('protected')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                accessFilter === 'protected'
                  ? 'bg-amber-50 text-amber-800 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              🔒 Protected
            </button>
          </div>

          {/* Tag / Category Filter */}
          {availableTags.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1">Tags:</span>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => onTagChange('')}
                  className={`px-2 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    !selectedTag
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  All
                </button>
                {availableTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onTagChange(selectedTag === tag ? '' : tag)}
                    className={`px-2 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      selectedTag === tag
                        ? 'bg-indigo-600 text-white border border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Filter Count & Reset Button */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Showing <strong className="text-slate-900 font-bold">{totalFiltered}</strong> assessments</span>
          {isFiltered && (
            <button
              type="button"
              onClick={onResetFilters}
              className="flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-bold hover:underline cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
