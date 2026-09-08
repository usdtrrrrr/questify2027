'use client';

import { Search, Plus, Upload, Download, FileSpreadsheet, FileCode } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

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
  onBulkImport?: () => void;
  onExportCSV?: () => void;
  onExportJSON?: () => void;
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
  onBulkImport,
  onExportCSV,
  onExportJSON,
}: QuestionFiltersProps) {
  const { t } = useLanguage();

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
            value={selectedLevel}
            onChange={(e) => onLevelChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[120px]"
          >
            <option value="">{t('admin.allLevels')}</option>
            {availableLevels.map((lvl) => (
              <option key={lvl} value={lvl}>{lvl}</option>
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

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {(onExportCSV || onExportJSON) && (
            <div className="flex items-center gap-1 border border-gray-300 rounded-xl p-0.5 bg-white shadow-2xs">
              {onExportCSV && (
                <button
                  type="button"
                  onClick={onExportCSV}
                  className="flex items-center gap-1 px-2.5 py-1.5 hover:bg-gray-100 text-gray-700 rounded-lg text-xs font-bold transition-all cursor-pointer"
                  title="Export Filtered Questions to CSV"
                >
                  <Download className="w-3.5 h-3.5 text-gray-500" />
                  <span>CSV</span>
                </button>
              )}
              {onExportJSON && (
                <button
                  type="button"
                  onClick={onExportJSON}
                  className="flex items-center gap-1 px-2.5 py-1.5 hover:bg-gray-100 text-gray-700 rounded-lg text-xs font-bold transition-all cursor-pointer"
                  title="Export Filtered Questions to JSON"
                >
                  <FileCode className="w-3.5 h-3.5 text-gray-500" />
                  <span>JSON</span>
                </button>
              )}
            </div>
          )}

          {onBulkImport && (
            <button
              type="button"
              onClick={onBulkImport}
              className="flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl transition-colors shrink-0 cursor-pointer"
              title="Bulk Import Questions from CSV or JSON"
            >
              <Upload className="w-4 h-4" />
              <span>Bulk Import</span>
            </button>
          )}

          {onNewQuestion && (
            <button
              type="button"
              onClick={onNewQuestion}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-xs rounded-xl transition-colors shadow-sm shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('admin.newQuestionBtn')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}


