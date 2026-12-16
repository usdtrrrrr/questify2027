'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Loader2, School, Search, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface SchoolOption {
  name: string;
  classCount: number;
  studentCount: number;
}

interface SchoolAutocompleteProps {
  schools: SchoolOption[];
  selectedSchool: string;
  loading: boolean;
  onSelectSchool: (schoolName: string) => void;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function SchoolAutocomplete({
  schools,
  selectedSchool,
  loading,
  onSelectSchool,
}: SchoolAutocompleteProps) {
  const { t } = useLanguage();
  const inputId = useId();
  const listboxId = useId();

  const [query, setQuery] = useState<string>('');
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredSchools = useMemo(() => {
    const normalizedQuery = normalizeSearchText(query);
    if (!normalizedQuery) return schools;

    const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);

    return schools
      .map((school) => {
        const normalizedName = normalizeSearchText(school.name);
        const matchesAllTokens = queryTokens.every((token) => normalizedName.includes(token));
        if (!matchesAllTokens) return null;

        let rank = 2;
        if (normalizedName.startsWith(normalizedQuery)) {
          rank = 0;
        } else {
          const words = normalizedName.split(/\s+/);
          if (words.some((w) => w.startsWith(queryTokens[0]))) {
            rank = 1;
          }
        }

        return { school, rank };
      })
      .filter((entry): entry is { school: SchoolOption; rank: number } => entry !== null)
      .sort((a, b) => a.rank - b.rank || a.school.name.localeCompare(b.school.name))
      .map((entry) => entry.school);
  }, [schools, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const activeEl = optionRefs.current[activeIndex];
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isOpen]);

  const selectedSchoolObj = useMemo(
    () => schools.find((s) => s.name === selectedSchool) || null,
    [schools, selectedSchool]
  );

  const handleSelect = (schoolName: string) => {
    onSelectSchool(schoolName);
    setQuery('');
    setIsOpen(false);
  };

  const handleClearSelection = () => {
    onSelectSchool('');
    setQuery('');
    setIsOpen(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (filteredSchools.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredSchools.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (filteredSchools.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filteredSchools.length) % filteredSchools.length);
      }
    } else if (e.key === 'Enter') {
      if (isOpen && filteredSchools.length > 0) {
        e.preventDefault();
        const chosen = filteredSchools[activeIndex] || filteredSchools[0];
        if (chosen) handleSelect(chosen.name);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const activeOptionId =
    isOpen && filteredSchools[activeIndex]
      ? `${listboxId}-option-${activeIndex}`
      : undefined;

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={inputId}
        className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between"
      >
        <span className="flex items-center gap-1.5">
          <School className="w-3.5 h-3.5 text-indigo-600" />
          <span>1. {t('auth.stepSchool')}</span>
        </span>
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />
        ) : (
          !selectedSchool &&
          schools.length > 0 && (
            <span className="text-[11px] font-normal text-slate-400 tabular-nums">
              {t('auth.selectSchoolHint', { count: String(schools.length) })}
            </span>
          )
        )}
      </label>

      {selectedSchool ? (
        <div className="flex items-center justify-between gap-3 p-3 bg-indigo-50/70 border border-indigo-200 rounded-2xl">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <School className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-900 truncate leading-tight">
                {selectedSchool}
              </h4>
              {selectedSchoolObj && (
                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  <span>{t('auth.classesCount', { count: String(selectedSchoolObj.classCount) })}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{t('auth.studentsCount', { count: String(selectedSchoolObj.studentCount) })}</span>
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClearSelection}
            className="px-3 py-1.5 min-h-[36px] text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            {t('auth.changeSchool')}
          </button>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-autocomplete="list"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            autoComplete="off"
            disabled={loading || schools.length === 0}
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              !loading && schools.length === 0
                ? t('auth.noSchoolsFound')
                : t('auth.searchSchoolPlaceholder')
            }
            className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none transition-all disabled:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setIsOpen(true);
                inputRef.current?.focus();
              }}
              aria-label={t('auth.clearSearch')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {isOpen && !loading && (
            <div
              id={listboxId}
              role="listbox"
              className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-40 max-h-60 overflow-y-auto divide-y divide-slate-100"
            >
              {schools.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500">
                  {t('auth.noSchoolsFound')}
                </div>
              ) : filteredSchools.length > 0 ? (
                filteredSchools.map((school, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={school.name}
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      id={`${listboxId}-option-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(school.name);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 min-h-[44px] flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isActive ? 'bg-indigo-50/90' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                          {school.name}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          <span>{t('auth.classesCount', { count: String(school.classCount) })}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{t('auth.studentsCount', { count: String(school.studentCount) })}</span>
                        </p>
                      </div>
                      {isActive && (
                        <Check className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })
              ) : (
                <div className="p-4 text-center text-xs text-slate-500">
                  {t('auth.noMatchingSchool', { query: query.trim() })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
