'use server';

import { repository } from '@/lib/repository';
import { Question, stripAnswerKey } from '@/lib/types';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export interface QuestAttemptData {
  id: string;
  mode: 'train' | 'test';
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

export async function getQuestData(levelId: string, attemptId?: string | null): Promise<QuestDataResult> {
  const test = await repository.getTestById(levelId);
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id || null;
  const userEmail = session?.user?.email || null;
  const userRole = (session?.user as any)?.role;

  if (test && Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) {
    const isAllowed =
      userRole === 'admin' ||
      (userId && test.allowedUsers.some((u: any) => String(u) === String(userId))) ||
      (userEmail && test.allowedUsers.some((u: any) => String(u).toLowerCase() === String(userEmail).toLowerCase())) ||
      (userId && test.createdBy && String(test.createdBy) === String(userId)) ||
      (userEmail && test.creatorEmail && String(test.creatorEmail).toLowerCase() === String(userEmail).toLowerCase());

    if (!isAllowed) {
      throw new Error('Access Restricted: You do not have permission to access this test.');
    }
  }

  let attemptData: QuestAttemptData | null = null;

  if (attemptId) {
    const client = await clientPromise;
    const db = client.db();

    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(attemptId)) {
      query = { _id: new ObjectId(attemptId) };
    } else {
      query = { _id: attemptId };
    }

    const attempt = await db.collection('attempts').findOne(query);
    if (!attempt) {
      throw new Error('Quest attempt not found or has expired.');
    }

    const matchesLevel = attempt.levelId === levelId ||
      (levelId === 'level1' && attempt.levelId === 'level1_gm_1') ||
      (levelId === 'level1_gm_1' && attempt.levelId === 'level1') ||
      (levelId === 'level2' && attempt.levelId === 'level2_gm_1') ||
      (levelId === 'level2_gm_1' && attempt.levelId === 'level2');

    if (!matchesLevel) {
      throw new Error('Quest attempt does not match this level.');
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
      startedAt: attempt.startedAt ? new Date(attempt.startedAt).toISOString() : new Date().toISOString(),
      levelId: attempt.levelId
    };
  }

  const rawQuestions = await repository.getQuestionsByLevel(levelId);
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
