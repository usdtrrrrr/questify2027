// lib/grading.ts — Question and test grading engine with category breakdown statistics
import { repository } from './repository';
import { Question } from './types';
import {
  isSetEqual,
  isArrayEqual,
  evaluateSvgColoringAnswer,
  extractQuestionCorrectAnswer,
  evaluateQuestionAnswer
} from './question-types';

export { isSetEqual, isArrayEqual, evaluateSvgColoringAnswer };

export interface QuestionResult {
  id: string;
  category?: string;
  questionType?: string;
  questionText: string;
  correct: boolean;
  submittedAnswer: unknown;
  correctAnswer: unknown;
  explanation?: string;
  pointsAwarded: number;
  maxPoints: number;
  options?: any[];
  statements?: string[];
  imageUrl?: string;
  image_url?: string;
  zones?: any[];
}

export interface CategoryScore {
  category: string;
  score: number;
  maxScore: number;
  correctCount?: number;
  totalCount?: number;
  answeredCount?: number;
}

export interface GradeResult {
  totalScore: number;
  maxPossibleScore: number;
  categoryScores: CategoryScore[];
  questionResults: QuestionResult[];
}

function isSubmittedAnswerEmpty(answerData: unknown): boolean {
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

export function gradeSingleQuestion(
  question: Question | any,
  submitted: unknown
): { correct: boolean; correctAnswer: unknown; explanation: string } {
  const correctAnswer = extractQuestionCorrectAnswer(question);
  const correct = evaluateQuestionAnswer(question, submitted);

  return {
    correct,
    correctAnswer,
    explanation: question.explanation || ''
  };
}

export async function gradeAnswers(testId: string, answers: Record<string, unknown>): Promise<GradeResult> {
  const questions = await repository.getQuestionsByLevel(testId);

  if (!questions || questions.length === 0) {
    throw new Error(`No questions found for test: ${testId}`);
  }

  let totalScore = 0;
  let maxPossibleScore = 0;
  const categoryMap = new Map<
    string,
    { score: number; max: number; correctCount: number; totalCount: number; answeredCount: number }
  >();
  const questionResults: QuestionResult[] = [];

  for (const question of questions) {
    const submitted = answers[question.id];
    const isEmpty = isSubmittedAnswerEmpty(submitted);
    const { correct, correctAnswer } = gradeSingleQuestion(question, submitted);
    const maxPoints = question.points || 10;
    const pointsAwarded = correct ? maxPoints : 0;
    totalScore += pointsAwarded;
    maxPossibleScore += maxPoints;

    const cat = question.category || 'Uncategorized';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { score: 0, max: 0, correctCount: 0, totalCount: 0, answeredCount: 0 });
    }
    const catStats = categoryMap.get(cat)!;
    catStats.score += pointsAwarded;
    catStats.max += maxPoints;
    catStats.totalCount += 1;
    if (correct) catStats.correctCount += 1;
    if (!isEmpty) catStats.answeredCount += 1;

    questionResults.push({
      id: question.id,
      category: cat,
      questionType: question.question_type,
      questionText: question.question_text,
      correct,
      submittedAnswer: submitted ?? null,
      correctAnswer,
      explanation: question.explanation,
      pointsAwarded,
      maxPoints,
      options: (question as any).options,
      statements: (question as any).statements,
      imageUrl: (question as any).image_url,
      image_url: (question as any).image_url,
      zones: (question as any).zones
    });
  }

  const categoryScores: CategoryScore[] = Array.from(categoryMap.entries()).map(([category, stats]) => ({
    category,
    score: stats.score,
    maxScore: stats.max,
    correctCount: stats.correctCount,
    totalCount: stats.totalCount,
    answeredCount: stats.answeredCount
  }));

  return {
    totalScore,
    maxPossibleScore,
    categoryScores,
    questionResults
  };
}
