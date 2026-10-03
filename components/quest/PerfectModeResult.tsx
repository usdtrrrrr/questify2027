// components/quest/PerfectModeResult.tsx — Light celebration results screen for Perfect Mode
'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Trophy, 
  Crown, 
  RotateCcw, 
  Zap, 
  Clock, 
  Flame, 
  Sparkles, 
  AlertOctagon, 
  CheckCircle2, 
  ArrowLeft,
  User
} from 'lucide-react';
import { Question } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { formatDurationMMSS } from '@/lib/utils/duration-formatter';
import { CommonResultHeader } from '@/components/results/CommonResultHeader';

export interface PerfectModeResultProps {
  testId: string;
  testTitle?: string;
  questions: Question[];
  totalTimeSeconds: number;
  resetCount: number;
  wrongByQuestion: Record<string, number>;
  userName?: string | null;
  startedAt?: Date | string | null;
  completedAt?: Date | string | null;
  onRetryToBeatRecord: () => void;
}

export function PerfectModeResult({
  testId,
  testTitle,
  questions,
  totalTimeSeconds,
  resetCount,
  wrongByQuestion = {},
  userName,
  startedAt,
  completedAt,
  onRetryToBeatRecord
}: PerfectModeResultProps) {
  const { t, locale } = useLanguage();

  // Static duration locked to final totalTimeSeconds recorded for this attempt
  const formattedTime = formatDurationMMSS(totalTimeSeconds || 0);

  const candidateDisplayName = userName?.trim() || (locale === 'vi' ? 'Học viên' : 'Student');

  // Identify the hardest question (the one causing the most resets)
  let toughestQuestionId: string | null = null;
  let maxWrongCount = 0;

  for (const [qId, count] of Object.entries(wrongByQuestion)) {
    if (count > maxWrongCount) {
      maxWrongCount = count;
      toughestQuestionId = qId;
    }
  }

  const toughestQuestion = toughestQuestionId 
    ? questions.find(q => q.id === toughestQuestionId) 
    : null;

  return (
    <div className="w-full max-w-4xl mx-auto self-center flex flex-col py-6 pb-20 text-slate-900" id="perfect-mode-result-container">
      {/* Top Navigation */}
      <div className="mb-6 flex items-center justify-between">
        <Link 
          href="/quests" 
          className="text-xs font-bold text-amber-700 hover:text-amber-800 transition-colors inline-flex items-center gap-1.5"
          id="perfect-back-quests-btn"
        >
          <ArrowLeft className="w-4 h-4" /> {t('results.backToList')}
        </Link>
        <div className="text-xs text-slate-500 font-medium">
          <span>{testTitle || testId}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span className="text-amber-600 font-bold uppercase tracking-wider">Perfect Mode</span>
        </div>
      </div>

      {/* General Information Header (Light Theme Variant) */}
      <CommonResultHeader 
        testTitle={testTitle || testId}
        userName={userName}
        startedAt={startedAt}
        completedAt={completedAt}
        durationSeconds={totalTimeSeconds || 0}
        mode="perfect"
        variant="light"
      />

      {/* Main Light Celebration Hero Container */}
      <div className="relative overflow-hidden bg-gradient-to-b from-amber-50/80 via-white to-orange-50/50 border-2 border-amber-300 rounded-3xl p-6 sm:p-10 md:p-12 shadow-xl shadow-amber-500/5 text-center">
        {/* Subtle Ambient Glows */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-80 h-80 bg-orange-400/10 rounded-full blur-3xl pointer-events-none" />

        {/* Celebration Trophy & Glowing Crown */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="relative mb-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 p-[2px] shadow-lg shadow-amber-500/25 flex items-center justify-center">
              <div className="w-full h-full bg-amber-50 rounded-[22px] flex items-center justify-center">
                <Trophy className="w-10 h-10 sm:w-12 sm:h-12 text-amber-600 animate-bounce" style={{ animationDuration: '2.5s' }} />
              </div>
            </div>
            <div className="absolute -top-2.5 -right-2 bg-gradient-to-r from-amber-400 to-orange-500 text-white p-1.5 rounded-full shadow-md">
              <Crown className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Badge PERFECT */}
          <div 
            id="perfect-victory-badge"
            className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs sm:text-sm font-black tracking-widest uppercase mb-3 shadow-2xs"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>{t('results.perfectBadge')}</span>
            <Sparkles className="w-4 h-4 text-amber-600" />
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 tracking-tight mb-2.5">
            {t('results.perfectHeader')}
          </h1>

          <p className="text-slate-600 text-sm sm:text-base max-w-lg mx-auto leading-relaxed mb-8 font-medium">
            {t('results.perfectSubtitle')}
          </p>

          {/* Top 3 Prioritized Core Metrics (Score, Candidate, Total Time) */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            {/* Core Metric 1: Total Score */}
            <div className="bg-white border-2 border-emerald-300 rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-center shadow-md shadow-emerald-500/5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{t('results.totalScore')}</span>
              </div>
              <div className="text-4xl sm:text-5xl font-black text-emerald-600 tracking-tight" id="perfect-final-score">
                100%
              </div>
              <div className="text-xs text-slate-500 font-semibold mt-1">
                {questions.length}/{questions.length} {locale === 'vi' ? 'câu đúng' : 'correct'}
              </div>
            </div>

            {/* Core Metric 2: Candidate Name */}
            <div className="bg-white border-2 border-amber-300 rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-center shadow-md shadow-amber-500/5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 uppercase tracking-wider mb-1.5">
                <User className="w-4 h-4 text-amber-600" />
                <span>{t('results.candidateName')}</span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 truncate max-w-full px-2" id="perfect-candidate-name" title={candidateDisplayName}>
                {candidateDisplayName}
              </div>
              <div className="text-xs text-amber-700/80 font-semibold mt-1">
                Chế độ Hoàn Hảo
              </div>
            </div>

            {/* Core Metric 3: Total Static Time */}
            <div className="bg-white border-2 border-amber-300 rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-center shadow-md shadow-amber-500/5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 uppercase tracking-wider mb-1.5">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>{t('results.totalTime')}</span>
              </div>
              <div className="text-3xl sm:text-4xl font-black font-mono text-amber-700 tracking-tight" id="perfect-total-time">
                {formattedTime}
              </div>
              <div className="text-xs text-slate-500 font-semibold mt-1">
                {locale === 'vi' ? 'Thời gian hoàn thành' : 'Total duration'}
              </div>
            </div>
          </div>

          {/* Secondary Metrics Row (Resets, Achievement Title) */}
          <div className="w-full grid grid-cols-2 gap-4 mb-6">
            {/* Metric 4: Resets Count */}
            <div className="bg-white/90 border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>{t('results.resetCount')}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-800" id="perfect-reset-count">
                {resetCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-medium">
                {resetCount === 0 ? (locale === 'vi' ? 'Hoàn hảo không reset!' : 'Flawless run!') : (locale === 'vi' ? 'Lần reset' : 'Resets')}
              </div>
            </div>

            {/* Metric 5: Flawless Run Achievement */}
            <div className="bg-white/90 border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 uppercase tracking-wider mb-1">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                <span>{locale === 'vi' ? 'Thành tích' : 'Achievement'}</span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-amber-700 leading-tight text-center">
                {resetCount === 0 ? '👑 Master' : '⚡ Champion'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-medium">
                {locale === 'vi' ? 'Xong toàn bộ bài thi' : 'Completed all questions'}
              </div>
            </div>
          </div>

          {/* Toughest Question Box */}
          <div className="w-full bg-white border border-slate-200 rounded-2xl p-5 mb-8 text-left shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider">
                <AlertOctagon className="w-4 h-4 text-amber-600" />
                <span>{t('results.hardestQuestion')}</span>
              </div>
              {maxWrongCount > 0 && (
                <span className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
                  {locale === 'vi' ? `Gây reset ${maxWrongCount} lần` : `Caused ${maxWrongCount} resets`}
                </span>
              )}
            </div>

            {toughestQuestion ? (
              <div>
                <p className="text-sm font-semibold text-slate-800 line-clamp-2 leading-relaxed">
                  {toughestQuestion.question_text}
                </p>
                <div className="text-[11px] font-mono text-slate-400 mt-1.5">
                  {locale === 'vi' ? 'Mã câu hỏi:' : 'Question ID:'} {toughestQuestion.id} {toughestQuestion.category ? `· ${toughestQuestion.category}` : ''}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600 font-medium">
                ✨ {t('results.firstTryWin')}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 w-full">
            <button
              onClick={onRetryToBeatRecord}
              id="perfect-retry-record-btn"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-black text-sm rounded-2xl shadow-lg shadow-amber-500/20 transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>{t('results.retryBreakRecord')}</span>
            </button>

            <Link
              href="/quests"
              id="perfect-back-list-btn"
              className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-2xl border border-slate-300 transition-colors shadow-2xs"
            >
              <span>{t('results.backToList')}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
