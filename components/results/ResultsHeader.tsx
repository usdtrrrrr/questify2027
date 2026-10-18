// components/results/ResultsHeader.tsx — Bento scorecard and separated Correct/Incorrect/Skipped statistics sharing single source of truth with QuestionReviewSection
'use client';

import React from 'react';
import { useSession } from 'next-auth/react';
import {
  Target,
  CheckCircle2,
  XCircle,
  Award,
  AlertCircle,
  MinusCircle
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestionResult } from '@/lib/grading';
import {
  ExtendedGradeResult,
  computeQuestionBreakdownStats,
  resolveGradeBand
} from './types';

export interface ResultsHeaderProps {
  totalScore?: number;
  maxPossibleScore?: number;
  testId?: string;
  questionResults?: QuestionResult[];
  result?: ExtendedGradeResult;
}

export const CircularScoreRing: React.FC<{
  percentage: number;
  passed: boolean;
  isIncomplete: boolean;
  scoreLabel: string;
}> = ({ percentage, passed, isIncomplete, scoreLabel }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor = isIncomplete
    ? 'stroke-amber-500 dark:stroke-amber-400'
    : passed
    ? 'stroke-emerald-500 dark:stroke-emerald-400'
    : 'stroke-indigo-600 dark:stroke-indigo-400';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <svg className="w-32 h-32 sm:w-36 sm:h-36 -rotate-90 transform" viewBox="0 0 128 128">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="transparent"
          strokeWidth="10"
          className="stroke-slate-100 dark:stroke-slate-800"
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="transparent"
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className={`${strokeColor} transition-all duration-700 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white leading-none">
          {clamped}%
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mt-1">
          {scoreLabel}
        </span>
      </div>
    </div>
  );
};

export const ResultsHeader: React.FC<ResultsHeaderProps> = ({
  totalScore: propTotalScore,
  maxPossibleScore: propMaxPossibleScore,
  testId: propTestId,
  questionResults: propQuestionResults,
  result
}) => {
  const { t } = useLanguage();
  const { data: session } = useSession();

  const role = (session?.user as { role?: string } | undefined)?.role;
  const isAdminOrCreator = role === 'admin' || role === 'creator' || role === 'superadmin';

  const resolvedTotalScore = propTotalScore ?? result?.totalScore ?? 0;
  const resolvedMaxScore =
    propMaxPossibleScore ?? result?.maxPossibleScore ?? result?.maxScore ?? 0;
  const resolvedTestId = propTestId ?? result?.testId;
  const items =
    propQuestionResults ??
    result?.questionResults ??
    result?.questionsWithAnswers ??
    [];

  // Shared single-source-of-truth breakdown with QuestionReviewSection
  const stats = computeQuestionBreakdownStats(items);
  const totalQuestions = stats.total;
  const correctQuestions = stats.correct;
  const incorrectQuestions = stats.incorrect;
  const skippedQuestions = stats.skipped;

  const percentage =
    resolvedMaxScore > 0
      ? Math.round((resolvedTotalScore / resolvedMaxScore) * 100)
      : result?.percentage ?? 0;

  const passed = skippedQuestions === 0 && percentage >= 70;
  const grade = resolveGradeBand(percentage, skippedQuestions);

  return (
    <div className="space-y-4" id="results-header-section">
      {/* Unanswered Warning Banner when skippedQuestions > 0 */}
      {skippedQuestions > 0 && (
        <div
          role="alert"
          id="unanswered-warning-banner"
          className="rounded-2xl p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/70 flex items-center gap-3 text-amber-900 dark:text-amber-200 shadow-xs"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold">
            {t('results.unansweredWarningBanner', {
              skipped: skippedQuestions,
              total: totalQuestions
            })}
          </p>
        </div>
      )}

      {/* Main Bento Scorecard */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
          {/* Score Ring & Grade Classification */}
          <div className="flex items-center gap-5 sm:gap-6">
            <CircularScoreRing
              percentage={percentage}
              passed={passed}
              isIncomplete={grade.isIncomplete}
              scoreLabel={t('results.scoreLabel')}
            />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                <Award className="w-3.5 h-3.5 text-indigo-500" />
                <span>{t('results.totalScore')}</span>
              </div>
              <div
                id="results-grade-classification"
                className={`text-xl sm:text-2xl font-black leading-tight ${
                  grade.isIncomplete
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {t(grade.labelKey)}
              </div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t(grade.subKey)}
              </div>
              <div className="pt-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {resolvedTotalScore} / {resolvedMaxScore} {t('quests.points')}
              </div>
            </div>
          </div>

          {/* Admin-only Test ID badge (hidden for students) */}
          {isAdminOrCreator && resolvedTestId && (
            <div className="self-start lg:self-center">
              <span className="text-xs font-mono text-slate-400 dark:text-slate-500 px-2.5 py-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700 rounded-lg">
                {t('results.testIdLabel')} {resolvedTestId}
              </span>
            </div>
          )}
        </div>

        {/* Bottom 4-Card Metric Grid: Accuracy (x/y câu), Correct, Incorrect, Skipped */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-6">
          {/* Accuracy Card (x/y câu without repeating %) */}
          <div
            id="stat-card-accuracy"
            className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
                {t('results.accuracy')}
              </div>
              <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                {t('results.questionsCorrectUnit', {
                  correct: correctQuestions,
                  total: totalQuestions
                })}
              </div>
            </div>
          </div>

          {/* Correct Card */}
          <div
            id="stat-card-correct"
            className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700/80 dark:text-emerald-400/80 truncate">
                {t('results.correct')}
              </div>
              <div className="text-lg font-black text-emerald-700 dark:text-emerald-300 leading-tight mt-0.5">
                {correctQuestions}
              </div>
            </div>
          </div>

          {/* Incorrect Card */}
          <div
            id="stat-card-incorrect"
            className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-800/40 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700/80 dark:text-rose-400/80 truncate">
                {t('results.incorrect')}
              </div>
              <div className="text-lg font-black text-rose-700 dark:text-rose-300 leading-tight mt-0.5">
                {incorrectQuestions}
              </div>
            </div>
          </div>

          {/* Skipped / Unanswered Card */}
          <div
            id="stat-card-skipped"
            className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-500/10 text-slate-600 dark:text-slate-400 flex items-center justify-center shrink-0">
              <MinusCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {t('results.skipped')}
              </div>
              <div className="text-lg font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                {skippedQuestions}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
