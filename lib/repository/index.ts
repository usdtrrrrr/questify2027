import { Question } from '../types';
import { MongoQuestionRepository } from './mongo-repository';

export interface LevelSummary {
  id: string;
  name: string;
  questionCount: number;
  stats: { name: string; count: number }[];
  difficulty?: string;
  duration?: string;
  passingThreshold?: number;
}

export interface QuestionRepository {
  getQuestions(): Promise<Question[]>;
  getQuestionsByLevel(levelId: string): Promise<Question[]>;
  getQuestionsByCategory(category: string): Promise<Question[]>;
  listLevels(): Promise<LevelSummary[]>;
  getResultsByUser?(userId: string): Promise<any[]>;
}

// Export the implementation to be used by the app.
// Can be swapped to a MongoDB implementation later without changing callers.
export const repository: QuestionRepository = new MongoQuestionRepository();
