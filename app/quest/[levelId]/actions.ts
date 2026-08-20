'use server';

import { repository } from '@/lib/repository';
import { Question, stripAnswerKey } from '@/lib/types';

export async function getLevelQuestions(levelId: string): Promise<Question[]> {
  const rawQuestions = await repository.getQuestionsByLevel(levelId);
  return rawQuestions.map(stripAnswerKey);
}
