// hooks/quiz/types.ts — Shared types and shuffle helpers for quiz engine
import { Question } from '@/lib/types';

export interface SingleQuestionEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation: string;
}

/**
 * Fisher-Yates shuffle algorithm for client-side question randomization in test mode
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function shuffleQuestionsAndOptions(questionsList: Question[]): Question[] {
  return shuffleArray(questionsList).map(q => {
    if ((q.question_type === 'single_choice' || q.question_type === 'multiple_choice') && Array.isArray(q.options)) {
      return { ...q, options: shuffleArray(q.options) };
    }
    return { ...q };
  });
}
