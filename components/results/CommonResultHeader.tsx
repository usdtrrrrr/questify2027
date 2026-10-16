// components/results/CommonResultHeader.tsx — Unified meta summary header for Test, Train, and Perfect result pages
'use client';

import React from 'react';
import { User, Clock, Calendar, Award, Zap, Timer } from 'lucide-react';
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
  const formattedCompletedAt = formatVietnamDateTime(completedAt);

  const candidateDisplayName = userName?.trim() || (isGuest ? (locale === 'vi' ? 'Khách vãng lai' : 'Guest Student') : (locale === 'vi' ? 'Học viên' : 'Student'));

  // Mode badge styling & labels
  const modeConfig = {
    perfect: {
      label: 'Perfect Mode',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
      icon: Zap
    },
    train: {
      label: locale === 'vi' ? 'Luyện tập (Train)' : 'Train Mode',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      icon: Timer
    },
    test: {
      label: locale === 'vi' ? 'Bài thi (Test)' : 'Test Mode',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
      icon: Award
    }
  }[mode] || {
    label: mode,
    badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
    icon: Award
  };

  const ModeIcon = modeConfig.icon;

  if (variant === 'dark') {
    return (
      <div 
        id="common-result-header-dark"
        className="w-full bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-7 mb-6 shadow-lg shadow-black/20 text-slate-100"
      >
        {/* Top Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 mb-4 border-b border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/30">
              <ModeIcon className="w-3.5 h-3.5" />
              <span>{modeConfig.label}</span>
            </span>
            {isGuest && (
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-black uppercase">
                Guest
              </span>
            )}
          </div>
          <span className="text-slate-400 text-[11px] font-medium">
            {t('results.vietnamTimezone')} (GMT+7)
          </span>
        </div>

        {/* Tên bài làm là tiêu đề lớn nhất */}
        <div className="mb-5 sm:mb-6">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            {t('results.testName')}
          </span>
          <h1 
            id="common-result-test-title"
            className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-snug break-words whitespace-normal"
          >
            {testTitle}
          </h1>
        </div>

        {/* Tên người dùng to, đậm, rõ, tách khỏi thẻ nhỏ, xuống dòng thay vì cắt */}
        <div className="pt-4 border-t border-slate-800 mb-5">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-amber-400/10 border border-amber-400/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <User className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                {t('results.candidateName')}
              </span>
              <div 
                id="common-result-candidate-name"
                className="text-lg sm:text-xl lg:text-2xl font-black text-slate-100 break-words whitespace-normal leading-snug"
              >
                {candidateDisplayName}
              </div>
            </div>
          </div>
        </div>

        {/* Giờ bắt đầu/kết thúc và thời lượng thành thông tin phụ, chữ nhỏ hơn */}
        <div className="pt-4 border-t border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 text-slate-400 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              <span className="font-medium">{t('results.startTime')} → {t('results.completionTime')}:</span>
            </div>
            <span className="font-semibold text-slate-200 break-words">
              {formattedStartedAt} <span className="text-slate-500 mx-1">→</span> {formattedCompletedAt}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 pt-1 md:pt-0 border-t md:border-t-0 border-slate-800">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-medium">{t('results.duration')}:</span>
            </div>
            <strong className="font-bold text-emerald-400 text-sm">
              {formattedDuration}
            </strong>
          </div>
        </div>
      </div>
    );
  }

  // Light / Standard Theme (default for Perfect, Train, and Test modes)
  return (
    <div 
      id="common-result-header-light"
      className="w-full bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 mb-6 shadow-xs relative overflow-hidden"
    >
      {/* Top Meta Bar: Mode Pill & Timezone */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 mb-4 border-b border-slate-100 text-xs">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${modeConfig.badgeClass}`}>
            <ModeIcon className="w-3.5 h-3.5" />
            <span>{modeConfig.label}</span>
          </span>
          {isGuest && (
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-300 text-[10px] font-black uppercase">
              Guest
            </span>
          )}
        </div>
        <span className="text-slate-400 text-[11px] font-medium">
          {t('results.vietnamTimezone')} (GMT+7)
        </span>
      </div>

      {/* Tên bài làm là tiêu đề lớn nhất */}
      <div className="mb-5 sm:mb-6">
        <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
          {t('results.testName')}
        </span>
        <h1 
          id="common-result-test-title"
          className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-snug break-words whitespace-normal"
        >
          {testTitle}
        </h1>
      </div>

      {/* Tên người dùng to, đậm, rõ, tách khỏi thẻ nhỏ, xuống dòng thay vì cắt */}
      <div className="pt-4 border-t border-slate-100/90 mb-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            <User className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
              {t('results.candidateName')}
            </span>
            <div 
              id="common-result-candidate-name"
              className="text-lg sm:text-xl lg:text-2xl font-black text-slate-800 break-words whitespace-normal leading-snug"
            >
              {candidateDisplayName}
            </div>
          </div>
        </div>
      </div>

      {/* Giờ bắt đầu/kết thúc và thời lượng thành thông tin phụ, chữ nhỏ hơn */}
      <div className="pt-4 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 text-slate-400 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-medium">{t('results.startTime')} → {t('results.completionTime')}:</span>
          </div>
          <span className="font-semibold text-slate-700 break-words">
            {formattedStartedAt} <span className="text-slate-400 mx-1">→</span> {formattedCompletedAt}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 pt-1 md:pt-0 border-t md:border-t-0 border-slate-50">
          <div className="flex items-center gap-1.5 text-slate-400">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-medium">{t('results.duration')}:</span>
          </div>
          <strong className="font-bold text-emerald-600 text-sm">
            {formattedDuration}
          </strong>
        </div>
      </div>
    </div>
  );
}
