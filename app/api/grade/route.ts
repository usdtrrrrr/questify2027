import { NextResponse } from 'next/server';
import { gradeAnswers } from '@/lib/grading';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { repository } from '@/lib/repository';
import { ObjectId } from 'mongodb';

export async function POST(req: Request) {
  try {
    const { levelId, answers, attemptId } = await req.json();
    
    if (!levelId || !answers) {
      return NextResponse.json(
        { success: false, error: 'Missing levelId or answers payload' },
        { status: 400 }
      );
    }

    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id || null;
    const userEmail = session?.user?.email || null;
    const userRole = (session?.user as any)?.role;

    // Check per-test access control
    const test = await repository.getTestById(levelId);
    if (test && Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) {
      const isAllowed =
        userRole === 'admin' ||
        (userId && test.allowedUsers.some((u: any) => String(u) === String(userId))) ||
        (userEmail && test.allowedUsers.some((u: any) => String(u).toLowerCase() === String(userEmail).toLowerCase())) ||
        (userId && test.createdBy && String(test.createdBy) === String(userId)) ||
        (userEmail && test.creatorEmail && String(test.creatorEmail).toLowerCase() === String(userEmail).toLowerCase());

      if (!isAllowed) {
        return NextResponse.json(
          { success: false, error: 'Access Restricted: You do not have permission to take this test.' },
          { status: 403 }
        );
      }
    }

    const client = await clientPromise;
    const db = client.db();

    // Verify attempt if provided
    let attemptRecord: any = null;
    if (attemptId) {
      let attemptQuery: any;
      if (/^[0-9a-fA-F]{24}$/.test(attemptId)) {
        attemptQuery = { _id: new ObjectId(attemptId) };
      } else {
        attemptQuery = { _id: attemptId };
      }

      attemptRecord = await db.collection('attempts').findOne(attemptQuery);
      if (!attemptRecord) {
        return NextResponse.json(
          { success: false, error: 'Invalid or non-existent attempt record' },
          { status: 400 }
        );
      }

      if (attemptRecord.levelId !== levelId) {
        return NextResponse.json(
          { success: false, error: 'Attempt does not match this level' },
          { status: 400 }
        );
      }

      if (attemptRecord.userId && attemptRecord.userId !== 'anonymous') {
        const isOwner =
          userRole === 'admin' ||
          (userId && attemptRecord.userId === userId) ||
          (userEmail && attemptRecord.userId === userEmail);
        if (!isOwner) {
          return NextResponse.json(
            { success: false, error: 'Unauthorized: Attempt belongs to another user' },
            { status: 403 }
          );
        }
      }
    }
    
    const result = await gradeAnswers(levelId, answers);

    let resultId: string | null = null;

    try {
      const resultDoc = {
        attemptId: attemptId || null,
        mode: attemptRecord?.mode || 'test',
        userId: userId || userEmail || 'anonymous',
        levelId,
        totalScore: result.totalScore,
        maxPossibleScore: result.maxPossibleScore,
        categoryScores: result.categoryScores,
        questionResults: result.questionResults,
        submittedAt: new Date()
      };
      
      const insertRes = await db.collection('results').insertOne(resultDoc);
      resultId = insertRes.insertedId.toString();
    } catch (dbErr) {
      console.error('Failed to persist result to MongoDB:', dbErr);
    }

    return NextResponse.json({
      success: true,
      _id: resultId,
      resultId,
      mode: attemptRecord?.mode || 'test',
      ...result
    });
  } catch (err: any) {
    console.error('Grading error:', err);
    
    if (err instanceof Error && err.message.startsWith('No questions found for level')) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to process submission' },
      { status: 500 }
    );
  }
}
