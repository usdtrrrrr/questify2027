'use client';

import { Search, Plus, Upload } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuestionFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedLevel?: string;
  selectedTestId?: string;
  onLevelChange?: (value: string) => void;
  onTestChange?: (value: string) => void;
  selectedType: string;
  onTypeChange: (value: string) => void;
  availableLevels?: string[];
  availableTypes: string[];
  testOptions?: Array<{ id: string; title: string }>;
  onNewQuestion?: () => void;
  onSmartUpload?: () => void;
}

export function QuestionFilters({
  searchTerm,
  onSearchChange,
  selectedLevel,
  selectedTestId,
  onLevelChange,
  onTestChange,
  selectedType,
  onTypeChange,
  availableLevels = [],
  availableTypes,
  testOptions,
  onNewQuestion,
  onSmartUpload,
}: QuestionFiltersProps) {
  const { t } = useLanguage();
  const currentSelectedTest = selectedTestId ?? selectedLevel ?? '';
  const handleTestSelect = (val: string) => {
    if (onTestChange) onTestChange(val);
    else if (onLevelChange) onLevelChange(val);
  };

  return (
    <div className="p-6 border-b border-gray-200 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center bg-gray-50/50">
      <div className="flex flex-col">
        <h2 className="text-xl font-bold text-[#1E1B4B]">{t('admin.questionBankTitle')}</h2>
        <p className="text-xs text-gray-500 mt-0.5">{t('admin.questionBankSubtitle')}</p>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto items-stretch sm:items-center">
        <div className="relative flex-1 sm:flex-none">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder={t('admin.searchQuestionPlaceholder')}
            className="pl-10 pr-4 py-2 w-full sm:w-56 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-sm bg-white"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="flex gap-2 flex-wrap sm:flex-nowrap">
          <select
            value={currentSelectedTest}
            onChange={(e) => handleTestSelect(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[150px] max-w-[260px] truncate"
          >
            <option value="">{t('admin.allTests', undefined, 'All Tests')}</option>
            {testOptions && testOptions.length > 0
              ? testOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.title}
                  </option>
                ))
              : availableLevels.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => onTypeChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[130px] capitalize"
          >
            <option value="">{t('admin.allTypes')}</option>
            {availableTypes.map((tItem) => (
              <option key={tItem} value={tItem}>{tItem.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>

        {onSmartUpload && (
          <button
            type="button"
            onClick={onSmartUpload}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold text-sm rounded-xl transition-colors shadow-xs shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-emerald-600" />
            <span>Upload CSV</span>
          </button>
        )}

        {onNewQuestion && (
          <button
            type="button"
            onClick={onNewQuestion}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-sm rounded-xl transition-colors shadow-sm shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('admin.newQuestionBtn')}</span>
          </button>
        )}
      </div>
    </div>
  );
}


