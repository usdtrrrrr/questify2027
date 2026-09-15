// app/quest/[levelId]/actions.ts — Server actions for fetching quest data and validating attempt access
'use server';

import { testRepo, questionBankRepo, resultsRepo } from '@/lib/repository';
import { Question, stripAnswerKey } from '@/lib/types';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export interface QuestAttemptData {
  id: string;
  mode: 'train' | 'test';
  status?: 'in_progress' | 'completed' | 'abandoned';
  answers?: Record<string, any>;
  startedAt: string;
  levelId: string;
}

export interface QuestDataResult {
  questions: Question[];
  allowedModes: string[];
  testTitle: string;
  attempt?: QuestAttemptData | null;
}

export async function getLevelQuestions(levelId: string): Promise<Question[]> {
  const data = await getQuestData(levelId);
  return data.questions;
}

export async function getQuestData(
  levelId: string,
  attemptId?: string | null,
  providedCode?: string | null
): Promise<QuestDataResult> {
  const test = await testRepo.getTestById(levelId);
  let session: any = null;
  try {
    session = await getServerSession(authOptions);
  } catch (e) {
    // Graceful fallback when invoked outside HTTP request store
    session = null;
  }
  const userId = (session?.user as any)?.id || null;
  const userEmail = session?.user?.email || null;
  const username = (session?.user as any)?.username || null;
  const userRole = (session?.user as any)?.role;

  const hasAccess = test ? testRepo.checkTestAccess(test, { userId, userEmail, username, userRole }, providedCode || undefined) : false;

  if (!hasAccess) {
    if (!session?.user) {
      throw new Error('Please sign in to access this quest.');
    }
    throw new Error('Access Restricted: You do not have permission to access this test.');
  }

  let attemptData: QuestAttemptData | null = null;

  if (attemptId) {
    const attempt = await resultsRepo.getAttemptById(attemptId);
    if (!attempt) {
      throw new Error('Quest attempt not found or has expired.');
    }

    const matchesLevel = attempt.levelId === levelId;

    if (!matchesLevel) {
      throw new Error('Quest attempt does not match this level.');
    }

    if (attempt.status === 'completed') {
      throw new Error('ATTEMPT_ALREADY_COMPLETED');
    }

    if (attempt.userId && attempt.userId !== 'anonymous') {
      const isOwner =
        userRole === 'admin' ||
        (userId && attempt.userId === userId) ||
        (userEmail && attempt.userId === userEmail);
      if (!isOwner) {
        throw new Error('Unauthorized access to this quest attempt.');
      }
    }

    attemptData = {
      id: attempt._id.toString(),
      mode: attempt.mode,
      status: (attempt.status as 'in_progress' | 'completed' | 'abandoned') || 'in_progress',
      answers: attempt.answers || {},
      startedAt: attempt.startedAt ? new Date(attempt.startedAt).toISOString() : new Date().toISOString(),
      levelId: attempt.levelId
    };
  }

  const rawQuestions = await questionBankRepo.getQuestionsByLevel(levelId);
  const questions = rawQuestions.map(stripAnswerKey);
  const allowedModes = (test && Array.isArray(test.allowedModes) && test.allowedModes.length > 0)
    ? test.allowedModes
    : ['test', 'train'];

  return {
    questions,
    allowedModes,
    testTitle: test?.title || levelId,
    attempt: attemptData
  };
}
