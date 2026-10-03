// components/shared/TestCategorySelect.tsx — Reusable custom-styled test category / level selector
'use client';

import React, { useState, useEffect } from 'react';
import { Layers, ChevronDown, Plus, Sparkles, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface TestCategorySelectProps {
  value: string;
  onChange: (val: string) => void;
  label?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
}

const PREDEFINED_CATEGORIES = ['Level 1', 'Level 2', 'Level 3'];

export function TestCategorySelect({
  value,
  onChange,
  label,
  id = 'test-category-select',
  className = '',
  disabled = false
}: TestCategorySelectProps) {
  const { locale } = useLanguage();
  const isVi = locale === 'vi';

  // Check if current value matches one of predefined options
  const isPredefined = PREDEFINED_CATEGORIES.includes(value) || value === '';
  const [isCustomMode, setIsCustomMode] = useState<boolean>(!isPredefined && value.trim().length > 0);
  const [customValue, setCustomValue] = useState<string>(!isPredefined ? value : '');

  useEffect(() => {
    if (!PREDEFINED_CATEGORIES.includes(value) && value.trim().length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsCustomMode(true);
      setCustomValue(value);
    } else if (value === '' || PREDEFINED_CATEGORIES.includes(value)) {
      if (!isCustomMode) {
        setCustomValue('');
      }
    }
  }, [value, isCustomMode]);

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value;
    if (selected === '__custom__') {
      setIsCustomMode(true);
      onChange(customValue || '');
    } else {
      setIsCustomMode(false);
      onChange(selected);
    }
  };

  const handleCustomInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomValue(val);
    onChange(val);
  };

  const selectValue = isCustomMode ? '__custom__' : value;

  return (
    <div className={`space-y-2 ${className}`}>
      {label !== undefined ? (
        <label htmlFor={id} className="block text-xs font-bold text-slate-700 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>{label}</span>
          </span>
          {value && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{value}</span>
            </span>
          )}
        </label>
      ) : (
        <div className="flex items-center justify-between">
          <label htmlFor={id} className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>{isVi ? 'Cấp độ / Phân loại đề thi (Test Category)' : 'Test Category / Level'}</span>
          </label>
          {value && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{value}</span>
            </span>
          )}
        </div>
      )}

      <div className="relative">
        <select
          id={id}
          value={selectValue}
          onChange={handleSelectChange}
          disabled={disabled}
          className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all shadow-2xs cursor-pointer hover:border-slate-400 disabled:bg-slate-100 disabled:cursor-not-allowed"
        >
          <option value="">
            {isVi ? '-- Chưa phân loại (Không có Level) --' : '-- Unassigned (No Level) --'}
          </option>
          <option value="Level 1">
            Level 1 {isVi ? '(Căn bản Công nghệ)' : '(Technology Basics)'}
          </option>
          <option value="Level 2">
            Level 2 {isVi ? '(Nền tảng Kỹ thuật số)' : '(Digital Foundations)'}
          </option>
          <option value="Level 3">
            Level 3 {isVi ? '(Cuộc sống Số)' : '(Digital Living)'}
          </option>
          <option value="__custom__">
            {isVi ? '+ Nhập cấp độ tùy chỉnh khác...' : '+ Custom Category / Level...'}
          </option>
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>

      {isCustomMode && (
        <div className="p-2.5 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-1.5 animate-in fade-in slide-in-from-top-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-indigo-900">
            <span className="flex items-center gap-1">
              <Plus className="w-3 h-3 text-indigo-600" />
              <span>{isVi ? 'Tên cấp độ / phân loại mới' : 'New Category / Level Name'}</span>
            </span>
            <span className="text-slate-500 font-normal">
              {isVi ? 'Ví dụ: Level 4, HSG, Luyện đề...' : 'e.g. Level 4, Advanced...'}
            </span>
          </div>
          <input
            type="text"
            value={customValue}
            onChange={handleCustomInputChange}
            placeholder={isVi ? 'Nhập tên cấp độ tùy chỉnh...' : 'Enter custom category name...'}
            disabled={disabled}
            className="w-full px-3 py-1.5 bg-white border border-indigo-200 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all shadow-2xs"
            autoFocus
          />
        </div>
      )}
    </div>
  );
}

export default TestCategorySelect;
