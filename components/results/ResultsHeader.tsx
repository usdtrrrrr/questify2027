// components/results/ResultsHeader.tsx — Bento scorecard and separated Correct/Incorrect/Skipped statistics
'use client';

import React from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Compass,
  Target,
  Award,
  MinusCircle,
  AlertTriangle
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { isAnswerEmpty } from './QuestionReviewSection';

interface ResultsHeaderProps {
  totalScore: number;
  maxPossibleScore: number;
  testId?: string;
  questionResults?: any[];
  passingThreshold?: number;
  viewerRole?: string;
}

export function ResultsHeader({
  totalScore,
  maxPossibleScore,
  testId,
  questionResults = [],
  passingThreshold = 70,
  viewerRole
}: ResultsHeaderProps): React.ReactElement {
  const activeTestId = testId;
  const { t } = useLanguage();
  const { data: session } = useSession();

  const resolvedRole = viewerRole || (session?.user as any)?.role || 'user';
  const isAdminOrEducator = resolvedRole === 'admin' || resolvedRole === 'educator';

  const percentage = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;

  // Separate Correct, Incorrect, and Skipped counts matching QuestionReviewSection
  const totalQuestions = questionResults.length;
  const correctQuestions = questionResults.filter((q) => q.correct).length;
  const skippedQuestions = questionResults.filter((q) => !q.correct && isAnswerEmpty(q.submittedAnswer)).length;
  const incorrectQuestions = questionResults.filter((q) => !q.correct && !isAnswerEmpty(q.submittedAnswer)).length;

  const isPassed = percentage >= passingThreshold && skippedQuestions === 0;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  const gradeBandLabel =
    skippedQuestions > 0
      ? t('results.gradeIncomplete')
      : percentage >= 85
      ? t('results.gradeMaster')
      : percentage >= 70
      ? t('results.gradeProficient')
      : percentage >= 40
      ? t('results.gradeDeveloping')
      : t('results.gradeNovice');

  const gradeBandColor =
    skippedQuestions > 0
      ? 'text-amber-600'
      : percentage >= 85
      ? 'text-emerald-600'
      : percentage >= 70
      ? 'text-indigo-600'
      : percentage >= 40
      ? 'text-amber-600'
      : 'text-rose-600';

  const gradeBandSub =
    skippedQuestions > 0
      ? t('results.incompleteSub')
      : percentage >= 70
      ? t('results.targetMetSub')
      : t('results.needsReviewSub');

  return (
    <div className="space-y-4" id="results-header-wrapper">
      {/* Unanswered Warning Banner when skippedQuestions > 0 */}
      {skippedQuestions > 0 && (
        <div
          id="results-skipped-warning-banner"
          className="w-full p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-3 shadow-2xs"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="text-sm font-bold">
            {t('results.skippedWarningBanner', { skipped: skippedQuestions, total: totalQuestions })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4" id="results-bento-header">
        {/* CARD 1: PRIMARY SCORECARD (6 COLS ON DESKTOP) */}
        <div
          id="results-primary-scorecard"
          className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs relative overflow-hidden flex flex-col justify-between"
        >
          <div
            className={`absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 rounded-full blur-2xl pointer-events-none opacity-40 ${
              isPassed ? 'bg-emerald-200' : 'bg-rose-200'
            }`}
          />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <span
                id="results-status-badge"
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase border ${
                  isPassed
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {isPassed ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{t('results.passedBadge')}</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>{t('results.needsPracticeBadge')}</span>
                  </>
                )}
              </span>

              {/* Hide testId from students; only show for admin/educator */}
              {activeTestId && isAdminOrEducator && (
                <span className="text-xs font-bold text-slate-400 font-mono tracking-wider" id="results-admin-test-id">
                  {activeTestId}
                </span>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight" id="results-hero-title">
              {isPassed ? t('results.heroTitlePassed') : t('results.heroTitleCompleted')}
            </h2>
            <p className="text-sm font-semibold text-slate-500 mt-1 max-w-md">
              {isPassed ? t('results.heroSubtitlePassed') : t('results.heroSubtitleReview')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 mt-6 border-t border-slate-100 relative z-10">
            <div className="flex items-center gap-5">
              {/* Circular Gauge (sole place showing %) */}
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    className="stroke-slate-100"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    className={`transition-all duration-1000 ease-out ${
                      isPassed ? 'stroke-emerald-500' : percentage >= 40 ? 'stroke-amber-500' : 'stroke-rose-500'
                    }`}
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black text-slate-900 leading-none" id="results-percentage-value">
                    {percentage}%
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider">
                    {t('results.scoreShort')}
                  </span>
                </div>
              </div>

              <div className="flex flex-col">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-slate-900" id="results-total-score-value">
                    {totalScore}
                  </span>
                  <span className="text-sm font-bold text-slate-400">
                    / {maxPossibleScore} {t('results.pointsLabel')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mt-1">
                  <Target className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t('results.benchmarkLabel', { threshold: passingThreshold })}</span>
                </div>
              </div>
            </div>

            <div className="hidden sm:flex sm:flex-col items-center gap-2">
              {activeTestId && (
                <Link
                  href={`/quest/${activeTestId}`}
                  id="results-retake-btn"
                  className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('results.retakeShort')}</span>
                </Link>
              )}
              <Link
                href="/quests"
                id="results-more-quests-btn"
                className="w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-slate-500" />
                <span>{t('results.exploreShort')}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* CARD 2: ANALYTICS BENTO TILES (6 COLS ON DESKTOP) */}
        <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-4" id="results-bento-metrics">
          {/* Metric 1: Accuracy (x/y câu, no duplicate %) */}
          <div
            id="results-metric-accuracy"
            className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">{t('results.accuracyLabel')}</span>
              <Target className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="my-2">
              <span className="text-2xl sm:text-3xl font-black text-slate-900">
                {correctQuestions}/{totalQuestions} {t('results.questionsUnit')}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-400 truncate">{t('results.correctQuestionsSub')}</p>
          </div>

          {/* Metric 2: Grade Band / Xếp loại */}
          <div
            id="results-metric-grade"
            className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between col-span-1 sm:col-span-2"
          >
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">{t('results.gradeBandLabel')}</span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <div className="my-2">
              <span id="results-grade-band-value" className={`text-xl sm:text-2xl font-black tracking-tight ${gradeBandColor}`}>
                {gradeBandLabel}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-400">{gradeBandSub}</p>
          </div>

          {/* Metric 3: Correct Questions (Đúng) */}
          <div
            id="results-metric-correct"
            className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">{t('results.statCorrect')}</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="my-2">
              <span id="results-stat-correct-count" className="text-3xl font-black text-emerald-600">
                {correctQuestions}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-400">{t('results.questionsUnit')}</p>
          </div>

          {/* Metric 4: Incorrect Questions (Sai) */}
          <div
            id="results-metric-incorrect"
            className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">{t('results.statIncorrect')}</span>
              <XCircle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="my-2">
              <span id="results-stat-incorrect-count" className="text-3xl font-black text-rose-600">
                {incorrectQuestions}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-400">{t('results.questionsUnit')}</p>
          </div>

          {/* Metric 5: Skipped Questions (Chưa làm) */}
          <div
            id="results-metric-skipped"
            className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between col-span-2 sm:col-span-1"
          >
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">{t('results.statSkipped')}</span>
              <MinusCircle className="w-4 h-4 text-slate-400" />
            </div>
            <div className="my-2">
              <span id="results-stat-skipped-count" className="text-3xl font-black text-slate-600">
                {skippedQuestions}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-400">{t('results.questionsUnit')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
