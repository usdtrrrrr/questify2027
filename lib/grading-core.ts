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
  options?: string[];
  zones?: { id: string; label: string }[];
}

/**
 * Pure client/server grading function for an individual question.
 * Contains no server-side repository or database dependencies.
 */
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
