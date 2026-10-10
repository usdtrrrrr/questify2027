import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { repository, resultsRepo } from '@/lib/repository';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id || !id.trim()) {
      return NextResponse.json({ error: 'Result ID is required' }, { status: 400 });
    }

    const cleanId = id.trim();
    const resultDoc = await repository.getResultById(cleanId);

    if (!resultDoc) {
      return NextResponse.json({ error: 'Result not found' }, { status: 404 });
    }

    // Check ownership / authorization
    const session = await getServerSession(authOptions);
    const sessionUserId = (session?.user as any)?.id || null;
    const sessionUserEmail = session?.user?.email || null;
    const sessionUserRole = (session?.user as any)?.role || 'user';

    const docUserId = resultDoc.userId;

    const isAnonymousOrGuest =
      docUserId === 'anonymous' ||
      docUserId === 'guest' ||
      docUserId === null ||
      docUserId === undefined;

    const isOwner =
      isAnonymousOrGuest ||
      (sessionUserId && docUserId === sessionUserId) ||
      (sessionUserEmail && docUserId === sessionUserEmail);

    const isAdmin = sessionUserRole === 'admin';

    if (!isOwner && !isAdmin) {
      if (!session?.user) {
        return NextResponse.json(
          { error: 'Unauthorized. Please sign in to view this result.' },
          { status: 401 }
        );
      }
      return NextResponse.json(
        { error: 'Forbidden. You do not have permission to view this result.' },
        { status: 403 }
      );
    }

    const resolvedTestId = resultDoc.levelId || resultDoc.testId || '';

    let attemptDoc: any = null;
    if (resultDoc.attemptId) {
      attemptDoc = await resultsRepo.getAttemptById(resultDoc.attemptId);
    }

    const testDoc = await repository.getTestById(resolvedTestId);
    const testTitle = testDoc?.title || resultDoc.testTitle || resolvedTestId;

    let userName = (session?.user as any)?.name || (session?.user as any)?.username || null;
    if (!userName && resultDoc.userId && resultDoc.userId !== 'anonymous') {
      const user = await repository.getUserById(resultDoc.userId);
      userName = user?.displayName || user?.username || user?.email || null;
    }

    let calculatedDurationSeconds = resultDoc.totalTimeSeconds;
    if (typeof calculatedDurationSeconds !== 'number') {
      if (attemptDoc?.startedAt && resultDoc.submittedAt) {
        calculatedDurationSeconds = Math.max(
          0,
          Math.floor((new Date(resultDoc.submittedAt).getTime() - new Date(attemptDoc.startedAt).getTime()) / 1000)
        );
      } else {
        calculatedDurationSeconds = 0;
      }
    }

    return NextResponse.json({
      _id: resultDoc._id.toString(),
      totalScore: resultDoc.totalScore ?? 0,
      maxPossibleScore: resultDoc.maxPossibleScore ?? 0,
      categoryScores: resultDoc.categoryScores || [],
      questionResults: resultDoc.questionResults || [],
      levelId: resolvedTestId,
      testId: resolvedTestId,
      testTitle,
      userName: userName || (resultDoc.userId === 'anonymous' ? 'Anonymous Candidate' : resultDoc.userId),
      startedAt: attemptDoc?.startedAt || resultDoc.startedAt || null,
      submittedAt: resultDoc.submittedAt || attemptDoc?.completedAt || null,
      totalTimeSeconds: calculatedDurationSeconds,
      mode: resultDoc.mode || 'test'
    });
  } catch (error) {
    console.error('Error in GET /api/results/[id]:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
