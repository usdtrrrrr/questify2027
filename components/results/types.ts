// components/results/types.ts — Shared TypeScript interfaces and single-source-of-truth helpers for result pages
'use client';

import { GradeResult } from '@/lib/grading';

export interface ExtendedGradeResult extends GradeResult {
  _id?: string;
  testId?: string;
  testTitle?: string;
  userName?: string;
  startedAt?: string | Date | null;
  submittedAt?: string | Date | null;
  totalTimeSeconds?: number;
  mode?: 'test' | 'train' | 'perfect' | string;
  viewerRole?: string;
}

export function isAnswerEmpty(answerData: unknown): boolean {
  if (answerData === undefined || answerData === null) return true;
  if (typeof answerData === 'string') return answerData.trim() === '';
  if (Array.isArray(answerData)) {
    if (answerData.length === 0) return true;
    return answerData.every(
      (item) => item === null || item === undefined || (typeof item === 'string' && item.trim() === '')
    );
  }
  if (typeof answerData === 'object') {
    const keys = Object.keys(answerData as object);
    if (keys.length === 0) return true;
    const obj = answerData as Record<string, unknown>;
    const allValuesEmpty = Object.values(obj).every(
      (val) => val === null || val === undefined || (typeof val === 'string' && val.trim() === '')
    );
    if (allValuesEmpty) return true;
    if ('coloredPathIds' in obj) {
      const paths = obj.coloredPathIds;
      if (Array.isArray(paths) && paths.length === 0) return true;
    }
    if ('pathColors' in obj) {
      const pathColors = obj.pathColors as Record<string, unknown>;
      if (!pathColors || Object.keys(pathColors).length === 0) return true;
    }
  }
  return false;
}

export function getQuestionReviewStatus(q: {
  correct?: boolean;
  submittedAnswer?: unknown;
}): 'correct' | 'incorrect' | 'skipped' {
  if (q.correct) return 'correct';
  if (isAnswerEmpty(q.submittedAnswer)) return 'skipped';
  return 'incorrect';
}

export interface QuestionBreakdownStats {
  totalCount: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
}

export function computeQuestionBreakdownStats(
  questionResults: Array<{ correct?: boolean; submittedAnswer?: unknown }> = []
): QuestionBreakdownStats {
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;

  for (const q of questionResults) {
    const status = getQuestionReviewStatus(q);
    if (status === 'correct') {
      correctCount += 1;
    } else if (status === 'skipped') {
      skippedCount += 1;
    } else {
      incorrectCount += 1;
    }
  }

  return {
    totalCount: questionResults.length,
    correctCount,
    incorrectCount,
    skippedCount
  };
}

export function resolveGradeBand(
  percentage: number,
  skippedCount: number,
  t: (key: string) => string
): { label: string; colorClass: string; subLabel: string } {
  if (skippedCount > 0) {
    return {
      label: t('results.gradeIncomplete'),
      colorClass: 'text-amber-600',
      subLabel: t('results.incompleteSub')
    };
  }

  if (percentage >= 85) {
    return {
      label: t('results.gradeMaster'),
      colorClass: 'text-emerald-600',
      subLabel: t('results.targetMetSub')
    };
  }

  if (percentage >= 70) {
    return {
      label: t('results.gradeProficient'),
      colorClass: 'text-indigo-600',
      subLabel: t('results.targetMetSub')
    };
  }

  if (percentage >= 40) {
    return {
      label: t('results.gradeDeveloping'),
      colorClass: 'text-amber-600',
      subLabel: t('results.needsReviewSub')
    };
  }

  return {
    label: t('results.gradeNovice'),
    colorClass: 'text-rose-600',
    subLabel: t('results.needsReviewSub')
  };
}
