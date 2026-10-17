// components/quest/TrainModeResult.tsx — Dedicated results component for Train Mode sharing QuestionReviewSection and single-source-of-truth helpers
'use client';

import React from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Sparkles,
  Flame,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Target,
  ArrowLeft,
  MinusCircle,
  AlertTriangle,
  Compass
} from 'lucide-react';
import { Question } from '@/lib/types';
import { SingleQuestionEvaluation } from '@/hooks/useQuizEngine';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { formatDurationMMSS } from '@/lib/utils/duration-formatter';
import { CommonResultHeader } from '@/components/results/CommonResultHeader';
import { CategoryBreakdownSection } from '@/components/results/CategoryBreakdownSection';
import { QuestionReviewSection } from '@/components/results/QuestionReviewSection';
import { resolveGradeBand } from '@/components/results/types';
import { CategoryScore } from '@/lib/grading';

export interface TrainModeResultProps {
  testId: string;
  testTitle?: string;
  questions: Question[];
  evaluations: Record<string, SingleQuestionEvaluation>;
  firstTryResults?: Record<string, boolean>;
  bestStreak: number;
  totalTimeSeconds: number;
  userName?: string | null;
  startedAt?: Date | string | null;
  completedAt?: Date | string | null;
  onRestartAll: () => void;
  onPracticeWrongOnly: (wrongQuestionIds: string[]) => void;
}

export function TrainModeResult({
  testId,
  testTitle,
  questions,
  evaluations,
  firstTryResults = {},
  bestStreak,
  totalTimeSeconds,
  userName,
  startedAt,
  completedAt,
  onRestartAll,
  onPracticeWrongOnly
}: TrainModeResultProps): React.ReactElement {
  const { t } = useLanguage();
  const { data: session } = useSession();
  const viewerRole = (session?.user as { role?: string } | undefined)?.role || 'user';
  const isAdminOrEducator = viewerRole === 'admin' || viewerRole === 'educator';

  const totalQuestions = questions.length;

  const getQuestionState = (q: Question): 'correct' | 'incorrect' | 'skipped' => {
    const ev = evaluations[q.id];
    if (!ev) return 'skipped';
    if (ev.correct && firstTryResults[q.id] !== false) return 'correct';
    return 'incorrect';
  };

  const correctQuestionsList = questions.filter((q) => getQuestionState(q) === 'correct');
  const incorrectQuestionsList = questions.filter((q) => getQuestionState(q) === 'incorrect');
  const skippedQuestionsList = questions.filter((q) => getQuestionState(q) === 'skipped');

  const correctCount = correctQuestionsList.length;
  const incorrectCount = incorrectQuestionsList.length;
  const skippedCount = skippedQuestionsList.length;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const wrongQuestionIds = incorrectQuestionsList.map((q) => q.id);

  // Build unified questionResults for QuestionReviewSection
  const trainQuestionResults = questions.map((q) => {
    const ev = evaluations[q.id];
    const state = getQuestionState(q);
    const maxPts = q.points || 10;
    return {
      id: q.id,
      category: q.category || 'General',
      questionType: q.question_type,
      questionText: q.question_text,
      correct: state === 'correct',
      submittedAnswer: state === 'skipped' ? null : (ev as any)?.submittedAnswer ?? ev?.correctAnswer ?? '__attempted__',
      correctAnswer: ev?.correctAnswer ?? (q as any).correct_answer,
      explanation: ev?.explanation || q.explanation,
      pointsAwarded: state === 'correct' ? maxPts : 0,
      maxPoints: maxPts,
      options: (q as any).options,
      statements: (q as any).statements,
      imageUrl: (q as any).image_url,
      image_url: (q as any).image_url,
      zones: (q as any).zones
    };
  });

  // Build category breakdown scores for Train mode
  const categoryMap = new Map<string, { correct: number; total: number; answered: number }>();
  questions.forEach((q) => {
    const cat = q.category || 'General';
    const current = categoryMap.get(cat) || { correct: 0, total: 0, answered: 0 };
    const state = getQuestionState(q);
    current.total += 1;
    if (state !== 'skipped') current.answered += 1;
    if (state === 'correct') current.correct += 1;
    categoryMap.set(cat, current);
  });

  const categoryScores: CategoryScore[] = Array.from(categoryMap.entries()).map(([category, stats]) => ({
    category,
    score: stats.correct * 10,
    maxScore: stats.total * 10,
    correctCount: stats.correct,
    totalCount: stats.total,
    answeredCount: stats.answered
  }));

  const { label: gradeBandLabel } = resolveGradeBand(percentage, skippedCount, t);

  const formattedTime = formatDurationMMSS(totalTimeSeconds || 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  const getEncouragement = () => {
    if (skippedCount > 0) return t('results.heroSubtitleReview');
    if (percentage >= 90) return t('results.encouragementMaster');
    if (percentage >= 60) return t('results.encouragementGood');
    return t('results.encouragementNeedsWork');
  };

  return (
    <div
      className="w-full max-w-4xl mx-auto self-center flex flex-col gap-6 py-6 pb-28 sm:pb-20 px-4 sm:px-6"
      id="train-mode-result-container"
    >
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/quests"
          className="text-xs font-bold text-slate-600 hover:text-primary transition-colors inline-flex items-center gap-1.5"
          id="train-back-quests-btn"
        >
          <ArrowLeft className="w-4 h-4" /> {t('results.backToQuests')}
        </Link>
        <div className="text-xs text-slate-600 font-medium flex items-center gap-2">
          <span>{testTitle || t('results.modeTrainBadge')}</span>
          {isAdminOrEducator && testId && (
            <span className="font-mono text-slate-400 text-[11px]">({testId})</span>
          )}
        </div>
      </div>

      {/* Common Result Header */}
      <CommonResultHeader
        testTitle={testTitle || t('results.modeTrainBadge')}
        userName={userName}
        startedAt={startedAt}
        completedAt={completedAt}
        durationSeconds={totalTimeSeconds || 0}
        mode="train"
        variant="light"
      />

      {/* Unanswered Warning Banner when skippedCount > 0 */}
      {skippedCount > 0 && (
        <div
          id="train-skipped-warning-banner"
          className="w-full p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-3 shadow-2xs"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="text-sm font-bold">
            {t('results.skippedWarningBanner', { skipped: skippedCount, total: totalQuestions })}
          </div>
        </div>
      )}

      {/* Hero Card with Circular Score Gauge & Separated Stats */}
      <div className="bg-gradient-to-br from-emerald-50/80 via-teal-50/40 to-sky-50/70 border border-emerald-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-emerald-700 font-bold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>{t('results.trainHeader')}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {percentage >= 80 && skippedCount === 0
                ? t('results.heroTitlePassed')
                : t('results.heroTitleCompleted')}
            </h2>
            <p className="text-slate-600 text-sm max-w-xl leading-relaxed">{getEncouragement()}</p>
          </div>

          {/* Circular Score Gauge (sole % display) */}
          <div className="flex items-center gap-4 bg-white/90 backdrop-blur-xs p-4 rounded-2xl border border-emerald-200 shadow-xs self-start md:self-auto">
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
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
                  className="stroke-emerald-500 transition-all duration-1000 ease-out"
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-black text-slate-900 leading-none" id="train-percentage-value">
                  {percentage}%
                </span>
                <span className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider">
                  {t('results.scoreShort')}
                </span>
              </div>
            </div>

            <div className="pr-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {t('results.gradeBandLabel')}
              </div>
              <div className="text-lg font-black text-slate-900" id="train-grade-band">
                {gradeBandLabel}
              </div>
              <div className="text-xs text-slate-500 font-semibold flex items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500" /> {bestStreak || correctCount}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Clock className="w-3.5 h-3.5 text-sky-600" /> {formattedTime}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Separated Stat Cards: Accuracy (x/y câu), Correct, Incorrect, Skipped */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-6 pt-6 border-t border-emerald-200/60">
          <div className="bg-white/90 rounded-2xl p-4 border border-emerald-100/90 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              <Target className="w-4 h-4 text-indigo-600" />
              <span>{t('results.accuracyLabel')}</span>
            </div>
            <div className="text-2xl font-black text-slate-900" id="train-final-score">
              {correctCount}/{totalQuestions}{' '}
              <span className="text-xs text-slate-500 font-bold">{t('results.questionsUnit')}</span>
            </div>
          </div>

          <div className="bg-white/90 rounded-2xl p-4 border border-emerald-100/90 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{t('results.statCorrect')}</span>
            </div>
            <div className="text-2xl font-black text-emerald-600" id="train-first-try-correct">
              {correctCount}{' '}
              <span className="text-xs text-slate-500 font-bold">{t('results.questionsUnit')}</span>
            </div>
          </div>

          <div className="bg-white/90 rounded-2xl p-4 border border-rose-100/90 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700 mb-1">
              <XCircle className="w-4 h-4 text-rose-600" />
              <span>{t('results.statIncorrect')}</span>
            </div>
            <div className="text-2xl font-black text-rose-600" id="train-first-try-incorrect">
              {incorrectCount}{' '}
              <span className="text-xs text-slate-500 font-bold">{t('results.questionsUnit')}</span>
            </div>
          </div>

          <div className="bg-white/90 rounded-2xl p-4 border border-slate-200/90 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              <MinusCircle className="w-4 h-4 text-slate-500" />
              <span>{t('results.statSkipped')}</span>
            </div>
            <div className="text-2xl font-black text-slate-700" id="train-skipped-count">
              {skippedCount}{' '}
              <span className="text-xs text-slate-500 font-bold">{t('results.questionsUnit')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown Section */}
      <CategoryBreakdownSection categoryScores={categoryScores} />

      {/* Shared Unified Question Review Section */}
      <QuestionReviewSection questionResults={trainQuestionResults} />

      {/* Fixed Bottom Action Bar on Mobile, normal bar on Desktop */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shadow-lg sm:static sm:z-auto sm:bg-transparent sm:backdrop-blur-none sm:shadow-none sm:px-0 sm:pt-4 sm:pb-4 flex flex-wrap items-center justify-between gap-2.5"
        id="train-action-buttons-bar"
      >
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {wrongQuestionIds.length > 0 && (
            <button
              type="button"
              onClick={() => onPracticeWrongOnly(wrongQuestionIds)}
              id="train-practice-wrong-btn"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Target className="w-4 h-4 shrink-0" />
              <span>
                {t('results.practiceWrong')} ({wrongQuestionIds.length})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onRestartAll}
            id="train-restart-all-btn"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>{t('results.retakeShort')}</span>
          </button>

          <Link
            href="/quests"
            id="train-return-quests-btn"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>{t('results.exploreShort')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
