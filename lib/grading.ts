/**
 * lib/grading.ts — Server-Side Grading Engine
 *
 * NOTE: This module interacts directly with the database repository to load
 * full question definitions (including hidden correct answers) and execute
 * comprehensive grading on entire test submissions.
 *
 * For pure/client-safe single question evaluation without database dependencies,
 * import from `@/lib/grading-core`.
 */

import { repository } from './repository';
import {
  isSetEqual,
  isArrayEqual,
  evaluateSvgColoringAnswer,
  QuestionResult,
  gradeSingleQuestion
} from './grading-core';

export { isSetEqual, isArrayEqual, evaluateSvgColoringAnswer, gradeSingleQuestion };
export type { QuestionResult };

export interface CategoryScore {
  category: string;
  score: number;
  maxScore: number;
}

export interface GradeResult {
  totalScore: number;
  maxPossibleScore: number;
  categoryScores: CategoryScore[];
  questionResults: QuestionResult[];
}

export async function gradeAnswers(levelId: string, answers: Record<string, unknown>): Promise<GradeResult> {
  // Load full unstripped questions from repository (contains correct_answer)
  const questions = await repository.getQuestionsByLevel(levelId);
  
  if (!questions || questions.length === 0) {
    throw new Error(`No questions found for level: ${levelId}`);
  }
  
  let totalScore = 0;
  let maxPossibleScore = 0;
  const categoryMap = new Map<string, { score: number, max: number }>();
  const questionResults: QuestionResult[] = [];

  for (const question of questions) {
    const submitted = answers[question.id];
    const { correct, correctAnswer } = gradeSingleQuestion(question, submitted);
    const maxPoints = question.points || 10; // Default to 10 points
    const pointsAwarded = correct ? maxPoints : 0;
    totalScore += pointsAwarded;
    maxPossibleScore += maxPoints;

    const cat = question.category || 'Uncategorized';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { score: 0, max: 0 });
    }
    const catStats = categoryMap.get(cat)!;
    catStats.score += pointsAwarded;
    catStats.max += maxPoints;

    questionResults.push({
      id: question.id,
      questionType: question.question_type,
      questionText: question.question_text,
      correct,
      submittedAnswer: submitted || null,
      correctAnswer,
      explanation: question.explanation,
      pointsAwarded,
      maxPoints,
      options: (question as any).options,
      zones: ['hotspot', 'svg_coloring', 'coloring', 'target_identification'].includes(question.question_type)
        ? ((question as any).zones || []).map((z: any) => ({
            id: z.id,
            label: z.label,
            seedX: z.seedX,
            seedY: z.seedY
          }))
        : undefined,
    });
  }

  const categoryScores: CategoryScore[] = Array.from(categoryMap.entries()).map(([category, stats]) => ({
    category,
    score: stats.score,
    maxScore: stats.max
  }));

  return {
    totalScore,
    maxPossibleScore,
    categoryScores,
    questionResults
  };
}

