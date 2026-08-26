'use server';

import { repository } from '@/lib/repository';
import { Question, stripAnswerKey } from '@/lib/types';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function getLevelQuestions(levelId: string): Promise<Question[]> {
  const data = await getQuestData(levelId);
  return data.questions;
}

export async function getQuestData(levelId: string): Promise<{ questions: Question[]; allowedModes: string[]; testTitle: string }> {
  const test = await repository.getTestById(levelId);
  if (test && Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id || null;
    const userEmail = session?.user?.email || null;
    const userRole = (session?.user as any)?.role;

    const isAllowed =
      userRole === 'admin' ||
      (userId && test.allowedUsers.includes(userId)) ||
      (userEmail && test.allowedUsers.includes(userEmail));

    if (!isAllowed) {
      throw new Error('Access Restricted: You do not have permission to access this test.');
    }
  }

  const rawQuestions = await repository.getQuestionsByLevel(levelId);
  const questions = rawQuestions.map(stripAnswerKey);
  const allowedModes = (test && Array.isArray(test.allowedModes) && test.allowedModes.length > 0)
    ? test.allowedModes
    : ['test'];

  return {
    questions,
    allowedModes,
    testTitle: test?.title || levelId
  };
}

