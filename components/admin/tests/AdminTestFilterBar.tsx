'use client';

import React from 'react';
import Link from 'next/link';
import {
  Search,
  Grid,
  List,
  Plus,
  X,
  Filter,
  Shield,
  CheckCircle2,
  Lock,
  Globe,
  SlidersHorizontal,
  ArrowUpDown,
  ChevronDown
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export type ViewMode = 'grid' | 'compact';
export type StatusFilter = 'all' | 'published' | 'draft';
export type AccessFilter = 'all' | 'public' | 'protected';
export type CreatorFilter = 'all' | 'admin' | 'educator' | 'system';
export type DifficultyFilter = 'all' | 'easy' | 'medium' | 'hard';
export type SortOption = 'newest' | 'title_asc' | 'questions_desc' | 'passing_desc';

interface AdminTestFilterBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (status: StatusFilter) => void;
  accessFilter: AccessFilter;
  onAccessFilterChange: (access: AccessFilter) => void;
  creatorFilter: CreatorFilter;
  onCreatorFilterChange: (creator: CreatorFilter) => void;
  difficultyFilter: DifficultyFilter;
  onDifficultyFilterChange: (diff: DifficultyFilter) => void;
  categoryFilter: string;
  onCategoryFilterChange: (cat: string) => void;
  availableCategories: string[];
  selectedTag: string;
  onTagChange: (tag: string) => void;
  availableTags: string[];
  sortBy: SortOption;
  onSortByChange: (sort: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onResetFilters: () => void;
  isFiltered: boolean;
  totalFiltered: number;
  totalCount: number;
  publishedCount: number;
  draftCount: number;
  adminCount: number;
  protectedCount: number;
}

export function AdminTestFilterBar({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  accessFilter,
  onAccessFilterChange,
  creatorFilter,
  onCreatorFilterChange,
  difficultyFilter,
  onDifficultyFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  availableCategories,
  selectedTag,
  onTagChange,
  availableTags,
  sortBy,
  onSortByChange,
  viewMode,
  onViewModeChange,
  onResetFilters,
  isFiltered,
  totalFiltered,
  totalCount,
  publishedCount,
  draftCount,
  adminCount,
  protectedCount
}: AdminTestFilterBarProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3.5" id="admin-test-filter-bar">
      {/* 1. Main Search and Primary Action Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input Box */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            id="admin-tests-search-input"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('admin.searchTestsPlaceholder', undefined, 'Search assessments by title, ID, tag, creator, or passcode...')}
            className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all shadow-2xs"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Clear search query"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* View Mode Toggle & Create Test Button */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto shrink-0">
          {/* View Mode Switcher */}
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
              title="Card Grid View (Recommended)"
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Card Grid</span>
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
              title="Compact Stream View"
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
            <span>Create Test</span>
          </Link>
        </div>
      </div>

      {/* 2. Quick Preset Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
        {/* All Tab */}
        <button
          type="button"
          onClick={() => {
            onStatusFilterChange('all');
            onCreatorFilterChange('all');
            onAccessFilterChange('all');
          }}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            statusFilter === 'all' && creatorFilter === 'all' && accessFilter === 'all'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <span>All Assessments</span>
          <span className="px-1.5 py-0.2 bg-black/20 rounded-md text-[10px] font-black">
            {totalCount}
          </span>
        </button>

        {/* Published Tab */}
        <button
          type="button"
          onClick={() => onStatusFilterChange(statusFilter === 'published' ? 'all' : 'published')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            statusFilter === 'published'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/60'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Published (Live)</span>
          <span className="px-1.5 py-0.2 bg-black/15 rounded-md text-[10px] font-black">
            {publishedCount}
          </span>
        </button>

        {/* Draft Tab */}
        <button
          type="button"
          onClick={() => onStatusFilterChange(statusFilter === 'draft' ? 'all' : 'draft')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            statusFilter === 'draft'
              ? 'bg-slate-700 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
          }`}
        >
          <span>Drafts</span>
          <span className="px-1.5 py-0.2 bg-black/15 rounded-md text-[10px] font-black">
            {draftCount}
          </span>
        </button>

        {/* Created By Admin Tab (Direct User Request Highlight) */}
        <button
          type="button"
          onClick={() => onCreatorFilterChange(creatorFilter === 'admin' ? 'all' : 'admin')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            creatorFilter === 'admin'
              ? 'bg-purple-700 text-white shadow-xs'
              : 'bg-purple-50 text-purple-800 hover:bg-purple-100 border border-purple-200/70'
          }`}
        >
          <Shield className="w-3.5 h-3.5 text-purple-600 fill-purple-200" />
          <span>Created By Admin</span>
          <span className="px-1.5 py-0.2 bg-black/15 rounded-md text-[10px] font-black">
            {adminCount}
          </span>
        </button>

        {/* Passcode Protected Tab */}
        <button
          type="button"
          onClick={() => onAccessFilterChange(accessFilter === 'protected' ? 'all' : 'protected')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            accessFilter === 'protected'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/70'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Protected</span>
          <span className="px-1.5 py-0.2 bg-black/15 rounded-md text-[10px] font-black">
            {protectedCount}
          </span>
        </button>

        {/* Public Access Tab */}
        <button
          type="button"
          onClick={() => onAccessFilterChange(accessFilter === 'public' ? 'all' : 'public')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            accessFilter === 'public'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200/70'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Public</span>
        </button>
      </div>

      {/* 3. Dropdown Filters and Sorting Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Creator Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Creator:</span>
            <div className="relative">
              <select
                value={creatorFilter}
                onChange={(e) => onCreatorFilterChange(e.target.value as CreatorFilter)}
                className="appearance-none pl-2.5 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="all">All Creators</option>
                <option value="admin">Created by Admin</option>
                <option value="educator">Educators / Custom</option>
                <option value="system">System Defaults</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Access Control Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Access:</span>
            <div className="relative">
              <select
                value={accessFilter}
                onChange={(e) => onAccessFilterChange(e.target.value as AccessFilter)}
                className="appearance-none pl-2.5 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="all">All Access Types</option>
                <option value="public">Public (No Passcode)</option>
                <option value="protected">Passcode / Restricted</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Difficulty Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Difficulty:</span>
            <div className="relative">
              <select
                value={difficultyFilter}
                onChange={(e) => onDifficultyFilterChange(e.target.value as DifficultyFilter)}
                className="appearance-none pl-2.5 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Category Dropdown (if categories exist) */}
          {availableCategories.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Category:</span>
              <div className="relative">
                <select
                  value={categoryFilter}
                  onChange={(e) => onCategoryFilterChange(e.target.value)}
                  className="appearance-none pl-2.5 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer max-w-[160px] truncate"
                >
                  <option value="">All Categories</option>
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          )}

          {/* Tags Dropdown or Pills */}
          {availableTags.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Tag:</span>
              <div className="relative">
                <select
                  value={selectedTag}
                  onChange={(e) => onTagChange(e.target.value)}
                  className="appearance-none pl-2.5 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer max-w-[130px] truncate"
                >
                  <option value="">All Tags</option>
                  {availableTags.map((tag) => (
                    <option key={tag} value={tag}>
                      #{tag}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right side: Sorting & Result Counts */}
        <div className="flex items-center gap-3">
          {/* Sort By Dropdown */}
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => onSortByChange(e.target.value as SortOption)}
                className="appearance-none pl-2.5 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="newest">Recently Updated</option>
                <option value="title_asc">Title (A to Z)</option>
                <option value="questions_desc">Most Questions</option>
                <option value="passing_desc">Passing Score %</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          <div className="text-slate-500 font-medium whitespace-nowrap">
            Showing <strong className="text-slate-900 font-black">{totalFiltered}</strong> of {totalCount}
          </div>
        </div>
      </div>

      {/* 4. Active Filters Chips Banner (Only shown if filtered) */}
      {isFiltered && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Active Filters:</span>

          {searchTerm && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200/70 font-semibold">
              Search: &quot;{searchTerm}&quot;
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="hover:text-indigo-950 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {statusFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/70 font-semibold">
              Status: {statusFilter === 'published' ? 'Published' : 'Draft'}
              <button
                type="button"
                onClick={() => onStatusFilterChange('all')}
                className="hover:text-emerald-950 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {creatorFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200/70 font-semibold">
              Creator: {creatorFilter === 'admin' ? 'Admin' : creatorFilter === 'educator' ? 'Educators' : 'System'}
              <button
                type="button"
                onClick={() => onCreatorFilterChange('all')}
                className="hover:text-purple-950 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {accessFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/70 font-semibold">
              Access: {accessFilter === 'public' ? 'Public' : 'Protected'}
              <button
                type="button"
                onClick={() => onAccessFilterChange('all')}
                className="hover:text-amber-950 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {difficultyFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 font-semibold capitalize">
              Difficulty: {difficultyFilter}
              <button
                type="button"
                onClick={() => onDifficultyFilterChange('all')}
                className="hover:text-slate-950 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {categoryFilter && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-800 border border-sky-200/70 font-semibold">
              Category: {categoryFilter}
              <button
                type="button"
                onClick={() => onCategoryFilterChange('')}
                className="hover:text-sky-950 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {selectedTag && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200/70 font-semibold">
              Tag: #{selectedTag}
              <button
                type="button"
                onClick={() => onTagChange('')}
                className="hover:text-indigo-950 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={onResetFilters}
            className="ml-auto text-indigo-600 hover:text-indigo-800 font-bold hover:underline cursor-pointer flex items-center gap-1 text-xs"
          >
            <X className="w-3.5 h-3.5" />
            <span>Reset All Filters</span>
          </button>
        </div>
      )}
    </div>
  );
}
