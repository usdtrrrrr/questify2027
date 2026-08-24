'use client';

import { Search } from 'lucide-react';

interface QuestionFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedLevel: string;
  onLevelChange: (value: string) => void;
  selectedType: string;
  onTypeChange: (value: string) => void;
  availableLevels: string[];
  availableTypes: string[];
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
}: QuestionFiltersProps) {
  return (
    <div className="p-6 border-b border-gray-200 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center bg-gray-50/50">
      <h2 className="text-xl font-bold text-[#1E1B4B]">Question Bank</h2>
      
      <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
        <div className="relative flex-1 sm:flex-none">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search text..."
            className="pl-10 pr-4 py-2 w-full sm:w-64 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-sm bg-white"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="flex gap-3">
          <select
            value={selectedLevel}
            onChange={(e) => onLevelChange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[120px]"
          >
            <option value="">All Levels</option>
            {availableLevels.map((lvl) => (
              <option key={lvl} value={lvl}>{lvl}</option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => onTypeChange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[150px] capitalize"
          >
            <option value="">All Types</option>
            {availableTypes.map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
