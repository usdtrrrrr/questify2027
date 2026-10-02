// components/results/CommonResultHeader.tsx — Unified meta summary header for Test, Train, and Perfect result pages
'use client';

import React from 'react';
import { User, Clock, Calendar, BookOpen, Award, Zap, Timer } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { formatDurationHuman } from '@/lib/utils/duration-formatter';
import { formatVietnamDateTime } from '@/lib/utils/date';

export interface CommonResultHeaderProps {
  testTitle: string;
  userName?: string | null;
  startedAt?: Date | string | null;
  completedAt?: Date | string | null;
  durationSeconds: number;
  mode: 'test' | 'train' | 'perfect';
  variant?: 'light' | 'dark';
  isGuest?: boolean;
}

export function CommonResultHeader({
  testTitle,
  userName,
  startedAt,
  completedAt,
  durationSeconds,
  mode,
  variant = 'light',
  isGuest = false
}: CommonResultHeaderProps) {
  const { t, locale } = useLanguage();

  const formattedDuration = formatDurationHuman(durationSeconds, locale);
  const formattedStartedAt = formatVietnamDateTime(startedAt);
  const formattedCompletedAt = formatVietnamDateTime(completedAt || (startedAt ? new Date() : null));

  const candidateDisplayName = userName?.trim() || (isGuest ? (locale === 'vi' ? 'Khách vãng lai' : 'Guest Student') : (locale === 'vi' ? 'Học viên' : 'Student'));

  if (variant === 'dark') {
    return (
      <div 
        id="common-result-header-dark"
        className="w-full bg-slate-900/90 border border-amber-500/30 rounded-2xl p-5 sm:p-6 mb-8 backdrop-blur-md shadow-lg shadow-black/20"
      >
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-800 text-amber-400 text-xs font-bold uppercase tracking-wider">
          <Zap className="w-4 h-4 text-amber-400" />
          <span>{t('results.summaryInformation')}</span>
          <span className="text-slate-500 text-[10px] font-normal lowercase tracking-normal">
            ({t('results.vietnamTimezone')})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Candidate */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-amber-400/10 text-amber-400 flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-slate-400 text-[11px] block">{t('results.candidateName')}</span>
              <div className="flex items-center gap-1.5 truncate">
                <strong className="text-slate-100 font-bold truncate block">{candidateDisplayName}</strong>
                {isGuest && (
                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[9px] font-black uppercase">
                    Guest
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Test Name */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-indigo-400/10 text-indigo-400 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-slate-400 text-[11px] block">{t('results.testName')}</span>
              <strong className="text-slate-100 font-bold truncate block" title={testTitle}>{testTitle}</strong>
            </div>
          </div>

          {/* Time range */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-sky-400/10 text-sky-400 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-slate-400 text-[11px] block">{t('results.startTime')} → {t('results.completionTime')}</span>
              <div className="text-slate-200 font-medium text-[11px] leading-tight">
                <div>{formattedStartedAt}</div>
                <div className="text-slate-400 font-normal">→ {formattedCompletedAt}</div>
              </div>
            </div>
          </div>

          {/* Duration */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-emerald-400/10 text-emerald-400 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-slate-400 text-[11px] block">{t('results.duration')}</span>
              <strong className="text-emerald-400 font-bold text-sm block">{formattedDuration}</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Light / Standard Theme (for Test Mode and Train Mode)
  return (
    <div 
      id="common-result-header-light"
      className="w-full bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 mb-6 shadow-xs"
    >
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider">
        {mode === 'test' ? (
          <Award className="w-4 h-4 text-indigo-600" />
        ) : (
          <Timer className="w-4 h-4 text-emerald-600" />
        )}
        <span>{t('results.summaryInformation')}</span>
        <span className="text-slate-400 text-[10px] font-normal lowercase tracking-normal">
          ({t('results.vietnamTimezone')})
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {/* Candidate */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 text-[11px] block">{t('results.candidateName')}</span>
            <div className="flex items-center gap-1.5 truncate">
              <strong className="text-slate-800 font-bold truncate block">{candidateDisplayName}</strong>
              {isGuest && (
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-300 text-[9px] font-black uppercase">
                  Guest
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Test Name */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 text-[11px] block">{t('results.testName')}</span>
            <strong className="text-slate-800 font-bold truncate block" title={testTitle}>{testTitle}</strong>
          </div>
        </div>

        {/* Time range */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 text-[11px] block">{t('results.startTime')} → {t('results.completionTime')}</span>
            <div className="text-slate-700 font-medium text-[11px] leading-tight">
              <div>{formattedStartedAt}</div>
              <div className="text-slate-500 font-normal">→ {formattedCompletedAt}</div>
            </div>
          </div>
        </div>

        {/* Duration */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 text-[11px] block">{t('results.duration')}</span>
            <strong className="text-emerald-700 font-bold text-sm block">{formattedDuration}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
