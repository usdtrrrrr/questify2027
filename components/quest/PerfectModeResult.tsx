// components/quest/PerfectModeResult.tsx — Dark luxury celebration results screen for Perfect Mode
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
  ArrowLeft 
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
  const { t } = useLanguage();

  const formattedTime = formatDurationMMSS(totalTimeSeconds || 0);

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
    <div className="w-full max-w-3xl mx-auto self-center flex flex-col py-8 pb-20 text-slate-100" id="perfect-mode-result-container">
      {/* Top Navigation */}
      <div className="mb-6 flex items-center justify-between">
        <Link 
          href="/quests" 
          className="text-xs font-bold text-amber-400 hover:text-amber-300 transition-colors inline-flex items-center gap-1.5"
          id="perfect-back-quests-btn"
        >
          <ArrowLeft className="w-4 h-4" /> {t('results.backToList')}
        </Link>
        <div className="text-xs text-slate-400 font-medium">
          <span>{testTitle || testId}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span className="text-amber-400 font-bold uppercase tracking-wider">Perfect Mode</span>
        </div>
      </div>

      {/* Common Result Header (Dark Luxury Variant) */}
      <CommonResultHeader 
        testTitle={testTitle || testId}
        userName={userName}
        startedAt={startedAt}
        completedAt={completedAt}
        durationSeconds={totalTimeSeconds || 0}
        mode="perfect"
        variant="dark"
      />

      {/* Main Luxury Dark Hero Container */}
      <div className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-950 to-black border-2 border-amber-500/40 rounded-3xl p-8 sm:p-12 shadow-2xl shadow-amber-500/10 text-center">
        {/* Ambient Glows */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-80 h-80 bg-orange-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Celebration Trophy & Glowing Crown */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="relative mb-6">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 p-[2px] shadow-lg shadow-amber-500/30 flex items-center justify-center">
              <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center">
                <Trophy className="w-12 h-12 sm:w-14 sm:h-14 text-amber-400 animate-bounce" style={{ animationDuration: '2.5s' }} />
              </div>
            </div>
            <div className="absolute -top-3 -right-2 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 p-1.5 rounded-full shadow-md">
              <Crown className="w-4 h-4" />
            </div>
          </div>

          {/* Badge PERFECT */}
          <div 
            id="perfect-victory-badge"
            className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 border border-amber-400/50 text-amber-300 text-xs sm:text-sm font-black tracking-widest uppercase mb-4 shadow-sm backdrop-blur-xs"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>{t('results.perfectBadge')}</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 tracking-tight mb-3">
            {t('results.perfectHeader')}
          </h1>

          <p className="text-slate-300 text-sm sm:text-base max-w-lg mx-auto leading-relaxed mb-8">
            {t('results.perfectSubtitle')}
          </p>

          {/* 4 Sleek Metrics Grid */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4 mb-8">
            {/* Metric 1: Perfect Score */}
            <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-center shadow-md">
              <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('results.totalScore')}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white" id="perfect-final-score">
                100%
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {questions.length}/{questions.length} đúng
              </div>
            </div>

            {/* Metric 2: Total Stopwatch Time */}
            <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-center shadow-md">
              <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{t('results.totalTime')}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight" id="perfect-total-time">
                {formattedTime}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Đếm liên tục
              </div>
            </div>

            {/* Metric 3: Resets Count */}
            <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-center shadow-md">
              <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-1">
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('results.resetCount')}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white" id="perfect-reset-count">
                {resetCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {resetCount === 0 ? 'Hoàn hảo!' : 'Lần reset'}
              </div>
            </div>

            {/* Metric 4: Flawless Run status */}
            <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-center shadow-md">
              <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-1">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                <span>Thành tích</span>
              </div>
              <div className="text-lg sm:text-xl font-black text-amber-300 leading-tight text-center">
                {resetCount === 0 ? '👑 Master' : '⚡ Champion'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Xong toàn bộ
              </div>
            </div>
          </div>

          {/* Toughest Question Box */}
          <div className="w-full bg-slate-900/70 border border-slate-800 rounded-2xl p-5 mb-8 text-left">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                <AlertOctagon className="w-4 h-4 text-amber-400" />
                <span>{t('results.hardestQuestion')}</span>
              </div>
              {maxWrongCount > 0 && (
                <span className="text-xs font-semibold text-rose-400 bg-rose-950/60 border border-rose-800/60 px-2.5 py-0.5 rounded-full">
                  Gây reset {maxWrongCount} lần
                </span>
              )}
            </div>

            {toughestQuestion ? (
              <div>
                <p className="text-sm font-semibold text-slate-200 line-clamp-2">
                  {toughestQuestion.question_text}
                </p>
                <div className="text-[11px] font-mono text-slate-400 mt-1">
                  Mã câu hỏi: {toughestQuestion.id} {toughestQuestion.category ? `· ${toughestQuestion.category}` : ''}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-300">
                ✨ {t('results.firstTryWin')}
              </p>
            )}
          </div>

          {/* Luxury Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 w-full">
            <button
              onClick={onRetryToBeatRecord}
              id="perfect-retry-record-btn"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm rounded-2xl shadow-lg shadow-amber-500/25 transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>{t('results.retryBreakRecord')}</span>
            </button>

            <Link
              href="/quests"
              id="perfect-back-list-btn"
              className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-slate-800/80 hover:bg-slate-800 text-slate-200 font-bold text-sm rounded-2xl border border-slate-700 transition-colors"
            >
              <span>{t('results.backToList')}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
