'use client';

import { Search, Plus, Trash2, RefreshCw, X, Filter } from 'lucide-react';

interface AdminResultsFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedTest: string;
  onTestChange: (testId: string) => void;
  selectedMode: string;
  onModeChange: (mode: string) => void;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  availableTests: { id: string; title: string }[];
  selectedCount: number;
  onOpenCreate: () => void;
  onOpenBulkDelete: () => void;
  onRefresh: () => void;
  loading: boolean;
}

export function AdminResultsFilters({
  searchTerm,
  onSearchChange,
  selectedTest,
  onTestChange,
  selectedMode,
  onModeChange,
  selectedStatus,
  onStatusChange,
  sortBy,
  onSortChange,
  availableTests,
  selectedCount,
  onOpenCreate,
  onOpenBulkDelete,
  onRefresh,
  loading
}: AdminResultsFiltersProps) {
  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedTest !== 'all' ||
    selectedMode !== 'all' ||
    selectedStatus !== 'all' ||
    sortBy !== 'date-desc';

  const handleClearFilters = () => {
    onSearchChange('');
    onTestChange('all');
    onModeChange('all');
    onStatusChange('all');
    onSortChange('date-desc');
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs space-y-3.5">
      {/* Top row: Search, Primary Action buttons */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search by student email, name, test, or result ID..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-9 py-2 text-sm bg-gray-50/70 border border-gray-200 rounded-xl focus:bg-white focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none transition-all placeholder:text-gray-400 font-medium"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {selectedCount > 0 && (
            <button
              type="button"
              onClick={onOpenBulkDelete}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100/70 transition-colors shadow-2xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Selected ({selectedCount})
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh results"
            className="p-2 text-gray-600 bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#4F46E5]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#4F46E5] rounded-xl hover:bg-[#4338CA] transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Record Result
          </button>
        </div>
      </div>

      {/* Bottom row: Dropdown filters */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 text-xs">
        <div className="flex items-center gap-1.5 text-gray-400 font-bold uppercase tracking-wider text-[10px] mr-1">
          <Filter className="w-3.5 h-3.5 text-gray-500" />
          <span>Filters:</span>
        </div>

        {/* Test Filter */}
        <select
          value={selectedTest}
          onChange={(e) => onTestChange(e.target.value)}
          className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-700 font-semibold focus:outline-none focus:border-[#4F46E5] focus:bg-white cursor-pointer max-w-[200px] truncate"
        >
          <option value="all">All Assessments ({availableTests.length})</option>
          {availableTests.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>

        {/* Mode Filter */}
        <select
          value={selectedMode}
          onChange={(e) => onModeChange(e.target.value)}
          className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-700 font-semibold focus:outline-none focus:border-[#4F46E5] focus:bg-white cursor-pointer"
        >
          <option value="all">All Modes</option>
          <option value="test">Timed Tests</option>
          <option value="train">Practice Mode</option>
        </select>

        {/* Status Filter */}
        <select
          value={selectedStatus}
          onChange={(e) => onStatusChange(e.target.value)}
          className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-700 font-semibold focus:outline-none focus:border-[#4F46E5] focus:bg-white cursor-pointer"
        >
          <option value="all">All Status</option>
          <option value="passed">Passed Only</option>
          <option value="failed">Failed Only</option>
        </select>

        {/* Sort */}
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-700 font-semibold focus:outline-none focus:border-[#4F46E5] focus:bg-white cursor-pointer ml-auto"
        >
          <option value="date-desc">Newest First</option>
          <option value="date-asc">Oldest First</option>
          <option value="score-desc">Highest Score</option>
          <option value="score-asc">Lowest Score</option>
        </select>

        {/* Clear filters */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-gray-500 hover:text-gray-800 font-bold hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
