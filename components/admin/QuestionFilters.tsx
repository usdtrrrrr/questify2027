'use client';

import { Search, Plus, Upload, X, RotateCcw, FileSpreadsheet, ChevronDown } from 'lucide-react';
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
  selectedExplanationStatus?: string;
  onExplanationStatusChange?: (value: string) => void;
  availableLevels?: string[];
  availableTypes: string[];
  testOptions?: Array<{ id: string; title: string }>;
  totalCount?: number;
  onResetFilters?: () => void;
  onNewQuestion?: () => void;
  onSmartUpload?: () => void;
  onOpenGuide?: () => void;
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
  selectedExplanationStatus = '',
  onExplanationStatusChange,
  availableLevels = [],
  availableTypes,
  testOptions,
  totalCount,
  onResetFilters,
  onNewQuestion,
  onSmartUpload,
  onOpenGuide,
}: QuestionFiltersProps) {
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';
  const currentSelectedTest = selectedTestId ?? selectedLevel ?? '';
  
  const handleTestSelect = (val: string) => {
    if (onTestChange) onTestChange(val);
    else if (onLevelChange) onLevelChange(val);
  };

  const hasActiveFilters = Boolean(searchTerm || currentSelectedTest || selectedType || selectedExplanationStatus);

  return (
    <div className="p-6 border-b border-gray-200 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center bg-gray-50/50">
      <div className="flex flex-col">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-bold text-[#1E1B4B]">{t('admin.questionBankTitle')}</h2>
          {typeof totalCount === 'number' && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
              {totalCount} {isVi ? 'câu hỏi' : 'questions'}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 mt-0.5">{t('admin.questionBankSubtitle')}</p>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto items-stretch sm:items-center">
        {/* Search Input */}
        <div className="relative flex-1 sm:flex-none">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            id="input-admin-question-search"
            type="text"
            placeholder={t('admin.searchQuestionPlaceholder')}
            className="pl-9 pr-8 py-2 w-full sm:w-56 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-sm bg-white text-gray-800"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
              title={isVi ? 'Xóa tìm kiếm' : 'Clear search'}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filters Group */}
        <div className="flex gap-2 flex-wrap sm:flex-nowrap items-center">
          <div className="relative">
            <select
              id="select-admin-question-test"
              value={currentSelectedTest}
              onChange={(e) => handleTestSelect(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[150px] max-w-[260px] truncate text-gray-800 cursor-pointer"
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
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
              <ChevronDown className="w-3.5 h-3.5" />
            </div>
          </div>

          <div className="relative">
            <select
              id="select-admin-question-type"
              value={selectedType}
              onChange={(e) => onTypeChange(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[130px] capitalize text-gray-800 cursor-pointer"
            >
              <option value="">{t('admin.allTypes')}</option>
              {availableTypes.map((tItem) => (
                <option key={tItem} value={tItem}>
                  {tItem.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
              <ChevronDown className="w-3.5 h-3.5" />
            </div>
          </div>

          {onExplanationStatusChange && (
            <div className="relative">
              <select
                id="select-admin-question-explanation"
                value={selectedExplanationStatus}
                onChange={(e) => onExplanationStatusChange(e.target.value)}
                className="appearance-none pl-3 pr-8 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[155px] text-gray-800 cursor-pointer"
              >
                <option value="">{t('admin.allExplanations') || 'All Explanations'}</option>
                <option value="missing">{t('admin.missingExplanation') || 'Thiếu giải thích'}</option>
                <option value="has">{t('admin.hasExplanation') || 'Đã có giải thích'}</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          )}

          {hasActiveFilters && onResetFilters && (
            <button
              id="btn-reset-question-filters"
              type="button"
              onClick={onResetFilters}
              className="p-2 border border-gray-300 rounded-xl text-xs font-semibold text-gray-600 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors flex items-center gap-1 shrink-0"
              title={isVi ? 'Đặt lại bộ lọc' : 'Reset filters'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isVi ? 'Đặt lại' : 'Reset'}</span>
            </button>
          )}
        </div>

        {onOpenGuide && (
          <button
            id="btn-admin-question-csv-guide"
            type="button"
            onClick={onOpenGuide}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold text-sm rounded-xl transition-colors shadow-xs shrink-0 cursor-pointer"
            title="View CSV Template Structure & Columns"
          >
            <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
            <span>CSV Guide</span>
          </button>
        )}

        {onSmartUpload && (
          <button
            id="btn-admin-question-smart-upload"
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
            id="btn-admin-question-new"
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


