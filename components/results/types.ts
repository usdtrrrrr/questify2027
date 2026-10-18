// components/results/types.ts — Shared TypeScript interfaces and single-source-of-truth helpers for result pages
'use client';

import { GradeResult, QuestionResult } from '@/lib/grading';

export interface ExtendedGradeResult extends GradeResult {
  _id?: string;
  attemptId?: string;
  userId?: string;
  levelId?: string;
  testId?: string;
  testTitle?: string;
  userName?: string | null;
  startedAt?: string | Date | null;
  submittedAt?: string | Date | null;
  completedAt?: string | Date | null;
  totalTimeSeconds?: number;
  timeSpentSeconds?: number;
  percentage?: number;
  passed?: boolean;
  maxScore?: number;
  mode?: 'test' | 'train' | 'perfect';
  viewerRole?: string;
  questionsWithAnswers?: Array<{
    question: Record<string, unknown>;
    userAnswer: unknown;
    isCorrect: boolean;
    earnedPoints: number;
    maxPoints: number;
    explanation?: string;
  }>;
}

export type ReviewFilterType = 'all' | 'correct' | 'incorrect' | 'skipped';
export type QuestionReviewStatus = 'correct' | 'incorrect' | 'skipped';

export type ReviewableQuestionItem =
  | QuestionResult
  | {
      correct?: boolean;
      isCorrect?: boolean;
      submittedAnswer?: unknown;
      userAnswer?: unknown;
    };

/**
 * Checks whether a user's answer for a question is empty/unanswered (skipped).
 */
export function isAnswerEmpty(ans: unknown): boolean {
  if (ans === null || ans === undefined || ans === '') return true;
  if (typeof ans === 'string') return ans.trim() === '';
  if (Array.isArray(ans)) {
    if (ans.length === 0) return true;
    return ans.every(
      (item) =>
        item === null ||
        item === undefined ||
        (typeof item === 'string' && item.trim() === '')
    );
  }
  if (typeof ans === 'object') {
    const obj = ans as Record<string, unknown>;
    const values = Object.values(obj);
    if (values.length === 0) return true;
    if ('coloredPathIds' in obj && Array.isArray(obj.coloredPathIds) && obj.coloredPathIds.length === 0) {
      return true;
    }
    if ('pathColors' in obj) {
      const pc = obj.pathColors as Record<string, unknown> | undefined;
      if (!pc || Object.keys(pc).length === 0) return true;
    }
    const allEmpty = values.every(
      (v) =>
        v === null ||
        v === undefined ||
        v === '' ||
        (Array.isArray(v) && v.length === 0)
    );
    if (allEmpty) return true;
  }
  return false;
}

/**
 * Single source of truth for classifying a question's review status into:
 * - 'skipped': user left the answer blank (and not marked correct)
 * - 'correct': user answered and got full credit
 * - 'incorrect': user answered and got wrong
 */
export function getQuestionReviewStatus(item: ReviewableQuestionItem): QuestionReviewStatus {
  const isCorrect = Boolean(
    'correct' in item && item.correct !== undefined
      ? item.correct
      : 'isCorrect' in item
      ? item.isCorrect
      : false
  );
  const rawAns = 'submittedAnswer' in item ? item.submittedAnswer : 'userAnswer' in item ? item.userAnswer : undefined;

  if (!isCorrect && isAnswerEmpty(rawAns)) {
    return 'skipped';
  }
  return isCorrect ? 'correct' : 'incorrect';
}

export interface QuestionBreakdownStats {
  total: number;
  correct: number;
  incorrect: number;
  skipped: number;
  answered: number;
}

/**
 * Computes Correct, Incorrect, and Skipped counts from `questionResults` (or `questionsWithAnswers`)
 * using the exact same `getQuestionReviewStatus` predicate used by `QuestionReviewSection` filters.
 */
export function computeQuestionBreakdownStats(
  items: ReviewableQuestionItem[] = []
): QuestionBreakdownStats {
  let correct = 0;
  let incorrect = 0;
  let skipped = 0;

  for (const item of items) {
    const status = getQuestionReviewStatus(item);
    if (status === 'skipped') {
      skipped++;
    } else if (status === 'correct') {
      correct++;
    } else {
      incorrect++;
    }
  }

  const total = items.length;
  const answered = correct + incorrect;
  return { total, correct, incorrect, skipped, answered };
}

export interface GradeBandInfo {
  labelKey: string;
  subKey: string;
  isIncomplete: boolean;
}

/**
 * Resolves the grade classification band.
 * When `skipped > 0`, returns `incompleteGradeLabel` ("Chưa hoàn thành") instead of Novice/Developing/etc.
 */
export function resolveGradeBand(pct: number, skipped: number): GradeBandInfo {
  if (skipped > 0) {
    return {
      labelKey: 'results.incompleteGradeLabel',
      subKey: 'results.incompleteGradeSub',
      isIncomplete: true
    };
  }
  if (pct >= 90) {
    return {
      labelKey: 'results.gradeExpertLabel',
      subKey: 'results.gradeExpertSub',
      isIncomplete: false
    };
  }
  if (pct >= 75) {
    return {
      labelKey: 'results.gradeProficientLabel',
      subKey: 'results.gradeProficientSub',
      isIncomplete: false
    };
  }
  if (pct >= 60) {
    return {
      labelKey: 'results.gradeDevelopingLabel',
      subKey: 'results.gradeDevelopingSub',
      isIncomplete: false
    };
  }
  return {
    labelKey: 'results.gradeNoviceLabel',
    subKey: 'results.gradeNoviceSub',
    isIncomplete: false
  };
}
