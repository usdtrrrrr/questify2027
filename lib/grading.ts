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
}

export interface GradeResult {
  totalScore: number;
  maxPossibleScore: number;
  categoryScores: CategoryScore[];
  questionResults: QuestionResult[];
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
  // Load full unstripped questions from repository (contains correct_answer)
  const questions = await repository.getQuestionsByLevel(testId);
  
  if (!questions || questions.length === 0) {
    throw new Error(`No questions found for test: ${testId}`);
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
      statements: (question as any).statements,
      imageUrl: (question as any).image_url,
      image_url: (question as any).image_url,
      zones: (question as any).zones,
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
