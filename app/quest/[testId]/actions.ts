// app/quest/[testId]/actions.ts — Server actions for fetching quest data, preview mode, and attempt validation
'use server';

import { testRepo, questionBankRepo, resultsRepo, isAttemptOverdue } from '@/lib/repository';
import { connectToDatabase } from '@/lib/repository/db';
import { Question, stripAnswerKey } from '@/lib/types';
import { getServerSession } from 'next-auth/next';
import { headers } from 'next/headers';
import { authOptions } from '@/lib/auth';

export interface QuestAttemptData {
  id: string;
  mode: 'train' | 'test' | 'perfect';
  status?: 'in_progress' | 'completed' | 'abandoned';
  answers?: Record<string, any>;
  startedAt: string;
  completedAt?: string;
  testId: string;
  levelId: string;
  totalTimeSeconds?: number;
  resetCount?: number;
  wrongByQuestion?: Record<string, number>;
  bestStreak?: number;
}

export interface QuestDataResult {
  questions: Question[];
  allowedModes: string[];
  testTitle: string;
  duration?: string;
  durationMinutes?: number;
  attempt?: QuestAttemptData | null;
  isPreview?: boolean;
  isDraft?: boolean;
  isCompletedAttempt?: boolean;
  completedResultId?: string | null;
  completedAttemptId?: string | null;
}

export async function getLevelQuestions(testId: string): Promise<Question[]> {
  const data = await getQuestData(testId);
  return data.questions;
}

export async function getTestQuestions(testId: string): Promise<Question[]> {
  const data = await getQuestData(testId);
  return data.questions;
}

export async function getQuestData(
  testId: string,
  attemptId?: string | null,
  providedCode?: string | null,
  preview?: boolean | string | null
): Promise<QuestDataResult> {
  const test = await testRepo.getTestById(testId);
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
  const isPreviewRequested = preview === true || preview === 'true';

  let clientIp = '127.0.0.1';
  try {
    const hdrs = await headers();
    const fwd = hdrs.get('x-forwarded-for');
    clientIp = fwd ? fwd.split(',')[0].trim() : (hdrs.get('x-real-ip') || '127.0.0.1');
  } catch {
    // outside request scope
  }

  const evalResult = test ? await testRepo.evaluateTestAccess(
    test,
    { userId, userEmail, username, userRole },
    providedCode || undefined,
    { ip: clientIp, preview: isPreviewRequested }
  ) : { allowed: false, reason: 'restricted', message: 'Test not found' };

  if (!evalResult.allowed) {
    if (evalResult.reason === 'test_not_live') {
      throw new Error('Đề thi hiện đang tạm ẩn (chưa Live). Vui lòng quay lại sau.');
    }
    if (!session?.user && !providedCode) {
      throw new Error('Please sign in to access this quest.');
    }
    throw new Error(evalResult.message || 'Access Restricted: You do not have permission to access this test.');
  }

  let attemptData: QuestAttemptData | null = null;

  if (attemptId) {
    const attempt = await resultsRepo.getAttemptById(attemptId);
    if (!attempt) {
      throw new Error('Quest attempt not found or has expired.');
    }

    let matchesTest = (attempt.testId || attempt.levelId) === testId;
    if (!matchesTest && test) {
      const altTestId = test.id || test._id?.toString();
      const mongoId = test._id?.toString();
      matchesTest = (attempt.testId === altTestId || attempt.levelId === altTestId || attempt.testId === mongoId || attempt.levelId === mongoId);
    }

    if (!matchesTest) {
      throw new Error('Quest attempt does not match this test.');
    }

    // Check if attempt is expired or overdue
    const isExpired = attempt.status === 'expired' || isAttemptOverdue(attempt, test);
    if (isExpired && attempt.status !== 'completed') {
      const { db } = await connectToDatabase();
      const now = new Date();
      await db.collection('attempts').updateOne(
        { _id: (attempt as any)._id },
        {
          $set: {
            status: 'expired',
            expiredAt: attempt.expiredAt || now,
            updatedAt: now
          }
        }
      ).catch(() => {});
      throw new Error('Bài thi này đã hết hạn làm bài và không thể tiếp tục.');
    }

    const isLive = test ? (test.is_published !== false && test.isLive !== false) : true;
    const allowedModes = (test && Array.isArray(test.allowedModes) && test.allowedModes.length > 0)
      ? test.allowedModes
      : ['test', 'train'];

    if (attempt.status === 'completed') {
      const { db } = await connectToDatabase();
      const resultDoc = await db.collection('results').findOne({
        $or: [
          { attemptId: attemptId },
          { attemptId: attempt._id.toString() }
        ]
      });
      const resolvedResultId = resultDoc?._id ? resultDoc._id.toString() : attemptId;

      return {
        questions: [],
        allowedModes,
        testTitle: test?.title || testId,
        duration: test?.duration || '45m',
        attempt: null,
        isPreview: isPreviewRequested || !isLive,
        isDraft: !isLive,
        isCompletedAttempt: true,
        completedAttemptId: attemptId,
        completedResultId: resolvedResultId
      };
    }

    if (attempt.userId && attempt.userId !== 'anonymous') {
      const isOwner =
        userRole === 'admin' ||
        (userId && attempt.userId === userId) ||
        (userEmail && attempt.userId === userEmail) ||
        attempt.isGuest === true ||
        String(attempt.userId).startsWith('guest_') ||
        !!providedCode;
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
      completedAt: attempt.completedAt ? new Date(attempt.completedAt).toISOString() : undefined,
      testId: attempt.testId || attempt.levelId,
      levelId: attempt.levelId || attempt.testId,
      totalTimeSeconds: typeof attempt.totalTimeSeconds === 'number' ? attempt.totalTimeSeconds : undefined,
      resetCount: typeof attempt.resetCount === 'number' ? attempt.resetCount : undefined,
      wrongByQuestion: attempt.wrongByQuestion || undefined,
      bestStreak: typeof attempt.bestStreak === 'number' ? attempt.bestStreak : undefined
    };
  }

  const rawQuestions = await questionBankRepo.getQuestionsByTest(testId);
  const questions = rawQuestions.map(stripAnswerKey);
  const allowedModes = (test && Array.isArray(test.allowedModes) && test.allowedModes.length > 0)
    ? test.allowedModes
    : ['test', 'train'];

  const isLive = test ? (test.is_published !== false && test.isLive !== false) : true;

  return {
    questions,
    allowedModes,
    testTitle: test?.title || testId,
    duration: test?.duration || '45m',
    attempt: attemptData,
    isPreview: isPreviewRequested || !isLive,
    isDraft: !isLive
  };
}
