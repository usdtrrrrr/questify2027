'use client';

import { Search, Plus } from 'lucide-react';

interface QuestionFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedLevel: string;
  onLevelChange: (value: string) => void;
  selectedType: string;
  onTypeChange: (value: string) => void;
  availableLevels: string[];
  availableTypes: string[];
  onNewQuestion?: () => void;
}

export function QuestionFilters({
  searchTerm,
  onSearchChange,
  selectedLevel,
  onLevelChange,
  selectedType,
  onTypeChange,
  availableLevels,
  availableTypes,
  onNewQuestion,
}: QuestionFiltersProps) {
  return (
    <div className="p-6 border-b border-gray-200 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center bg-gray-50/50">
      <div className="flex flex-col">
        <h2 className="text-xl font-bold text-[#1E1B4B]">Question Bank</h2>
        <p className="text-xs text-gray-500 mt-0.5">Manage and create questions across all quest levels.</p>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto items-stretch sm:items-center">
        <div className="relative flex-1 sm:flex-none">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search text..."
            className="pl-10 pr-4 py-2 w-full sm:w-56 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-sm bg-white"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="flex gap-2 flex-wrap sm:flex-nowrap">
          <select
            value={selectedLevel}
            onChange={(e) => onLevelChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[120px]"
          >
            <option value="">All Levels</option>
            {availableLevels.map((lvl) => (
              <option key={lvl} value={lvl}>{lvl}</option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => onTypeChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[130px] capitalize"
          >
            <option value="">All Types</option>
            {availableTypes.map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>

        {onNewQuestion && (
          <button
            type="button"
            onClick={onNewQuestion}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-sm rounded-xl transition-colors shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Question</span>
          </button>
        )}
      </div>
    </div>
  );
}

