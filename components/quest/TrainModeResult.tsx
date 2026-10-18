// components/quest/TrainModeResult.tsx — Dedicated results component for Train Mode sharing QuestionReviewSection and single-source-of-truth helpers
'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  RotateCcw,
  ArrowRight,
  Flame,
  Zap
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Question } from '@/lib/types';
import { SingleQuestionEvaluation } from '@/hooks/quiz/types';
import { QuestionResult, CategoryScore } from '@/lib/grading';
import { extractQuestionCorrectAnswer } from '@/lib/question-types';
import {
  CommonResultHeader,
  ResultsHeader,
  CategoryBreakdownSection,
  QuestionReviewSection
} from '@/components/results';

export interface TrainModeResultProps {
  testId: string;
  testTitle: string;
  questions: Question[];
  evaluations: Record<string, SingleQuestionEvaluation>;
  firstTryResults: Record<string, boolean>;
  bestStreak: number;
  totalTimeSeconds: number;
  userName?: string | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  onRestartAll: () => void;
  onPracticeWrongOnly: (ids: string[]) => void;
}

export const TrainModeResult: React.FC<TrainModeResultProps> = ({
  testId,
  testTitle,
  questions,
  evaluations,
  firstTryResults,
  bestStreak,
  totalTimeSeconds,
  userName,
  startedAt,
  completedAt,
  onRestartAll,
  onPracticeWrongOnly
}) => {
  const { t } = useLanguage();

  const {
    questionResults,
    categoryScores,
    totalScore,
    maxPossibleScore,
    wrongQuestionIds,
    firstTryCorrectCount
  } = useMemo(() => {
    const qResults: QuestionResult[] = [];
    const catMap = new Map<
      string,
      { score: number; max: number; correctCount: number; totalCount: number; answeredCount: number }
    >();
    let earnedTotal = 0;
    let maxTotal = 0;
    const wrongIds: string[] = [];
    let firstTryCount = 0;

    for (const q of questions) {
      const ev = evaluations[q.id];
      const hasAttempt = ev !== undefined;
      const isCorrect = Boolean(ev?.correct);
      const maxPts = q.points || 10;
      const awardedPts = isCorrect ? maxPts : 0;

      earnedTotal += awardedPts;
      maxTotal += maxPts;

      if (firstTryResults[q.id]) {
        firstTryCount += 1;
      }
      if (!isCorrect) {
        wrongIds.push(q.id);
      }

      const cat = q.category || 'Uncategorized';
      if (!catMap.has(cat)) {
        catMap.set(cat, { score: 0, max: 0, correctCount: 0, totalCount: 0, answeredCount: 0 });
      }
      const cStat = catMap.get(cat)!;
      cStat.score += awardedPts;
      cStat.max += maxPts;
      cStat.totalCount += 1;
      if (isCorrect) cStat.correctCount += 1;
      if (hasAttempt) cStat.answeredCount += 1;

      const correctAns = ev?.correctAnswer ?? extractQuestionCorrectAnswer(q);

      qResults.push({
        id: q.id,
        category: cat,
        questionType: q.question_type,
        questionText: q.question_text,
        correct: isCorrect,
        submittedAnswer: hasAttempt ? (ev as unknown as Record<string, unknown>).submittedAnswer ?? (isCorrect ? correctAns : 'attempted') : null,
        correctAnswer: correctAns,
        explanation: ev?.explanation || q.explanation || '',
        pointsAwarded: awardedPts,
        maxPoints: maxPts,
        options: (q as unknown as Record<string, unknown>).options as unknown[],
        statements: (q as unknown as Record<string, unknown>).statements as string[],
        imageUrl: (q as unknown as Record<string, unknown>).image_url as string,
        image_url: (q as unknown as Record<string, unknown>).image_url as string,
        zones: (q as unknown as Record<string, unknown>).zones as unknown[]
      });
    }

    const cScores: CategoryScore[] = Array.from(catMap.entries()).map(([category, st]) => ({
      category,
      score: st.score,
      maxScore: st.max,
      correctCount: st.correctCount,
      totalCount: st.totalCount,
      answeredCount: st.answeredCount
    }));

    return {
      questionResults: qResults,
      categoryScores: cScores,
      totalScore: earnedTotal,
      maxPossibleScore: maxTotal,
      wrongQuestionIds: wrongIds,
      firstTryCorrectCount: firstTryCount
    };
  }, [questions, evaluations, firstTryResults]);

  const firstTryAccuracy =
    questions.length > 0 ? Math.round((firstTryCorrectCount / questions.length) * 100) : 0;

  return (
    <div className="w-full max-w-5xl mx-auto self-center flex flex-col gap-6 py-6 pb-28 sm:pb-12 px-4 sm:px-6">
      <CommonResultHeader
        testTitle={testTitle || t('results.trainModeTitle')}
        userName={userName}
        startedAt={startedAt}
        completedAt={completedAt}
        durationSeconds={totalTimeSeconds}
        mode="train"
        variant="light"
      />

      <ResultsHeader
        totalScore={totalScore}
        maxPossibleScore={maxPossibleScore}
        testId={testId}
        questionResults={questionResults}
      />

      {/* Train Mode Specific Streak & First-Try Accuracy Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {t('results.bestStreakLabel')}
            </div>
            <div className="text-lg font-black text-slate-900 dark:text-white">
              {bestStreak}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {t('results.firstTryAccuracyLabel')}
            </div>
            <div className="text-lg font-black text-slate-900 dark:text-white">
              {firstTryAccuracy}% ({firstTryCorrectCount}/{questions.length})
            </div>
          </div>
        </div>
      </div>

      <CategoryBreakdownSection
        categoryScores={categoryScores}
        questionResults={questionResults}
      />

      <QuestionReviewSection questionResults={questionResults} />

      {/* Mobile Fixed Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shadow-lg sm:static sm:z-auto sm:bg-transparent sm:backdrop-blur-none sm:shadow-none sm:px-0 sm:pt-4 sm:pb-8 flex flex-row items-center justify-end gap-3">
        {wrongQuestionIds.length > 0 && (
          <button
            type="button"
            onClick={() => onPracticeWrongOnly(wrongQuestionIds)}
            className="flex-1 sm:flex-none px-4 py-3 bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs rounded-2xl hover:bg-rose-100 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {t('results.practiceWrongOnlyBtn', { count: wrongQuestionIds.length })}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onRestartAll}
          className="flex-1 sm:flex-none px-4 sm:px-5 py-3 bg-white text-indigo-600 border border-indigo-200 font-bold text-xs rounded-2xl hover:bg-indigo-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span className="truncate">{t('results.retakeQuest')}</span>
        </button>

        <Link
          href="/quests"
          className="flex-1 sm:flex-none px-5 sm:px-6 py-3 bg-indigo-600 text-white font-bold text-xs rounded-2xl hover:bg-indigo-700 transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <span className="truncate">{t('results.exploreMore')}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </Link>
      </div>
    </div>
  );
};

export default TrainModeResult;
