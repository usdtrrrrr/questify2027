import { NextResponse } from 'next/server';
import { gradeSingleQuestion } from '@/lib/grading';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { repository } from '@/lib/repository';
import { ObjectId } from 'mongodb';

/**
 * Server-Enforced Train Mode Grading:
 * Single-question grading requires a verified server-recorded attempt (`attemptId`).
 * The endpoint looks up the attempt in MongoDB and strictly verifies:
 * 1. The attempt exists and matches `levelId`.
 * 2. The attempt belongs to the requesting user (if authenticated).
 * 3. The attempt's mode is verified server-side as 'train'.
 * 4. The test's configuration explicitly enables 'train' mode.
 */
export async function POST(req: Request) {
  try {
    const { attemptId, levelId, questionId, answer } = await req.json();

    if (!attemptId || !levelId || !questionId) {
      return NextResponse.json(
        { success: false, error: 'Missing attemptId, levelId, or questionId payload' },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();

    // Look up server-recorded attempt
    let attemptQuery: any;
    if (/^[0-9a-fA-F]{24}$/.test(attemptId)) {
      attemptQuery = { _id: new ObjectId(attemptId) };
    } else {
      attemptQuery = { _id: attemptId };
    }

    const attempt = await db.collection('attempts').findOne(attemptQuery);
    if (!attempt) {
      return NextResponse.json(
        { success: false, error: 'Quest attempt not found or invalid' },
        { status: 404 }
      );
    }

    if (attempt.levelId !== levelId) {
      return NextResponse.json(
        { success: false, error: 'Quest attempt does not match the requested level' },
        { status: 400 }
      );
    }

    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id || null;
    const userEmail = session?.user?.email || null;
    const userRole = (session?.user as any)?.role;

    // Verify ownership of the attempt
    if (attempt.userId && attempt.userId !== 'anonymous') {
      const isOwner =
        userRole === 'admin' ||
        (userId && attempt.userId === userId) ||
        (userEmail && attempt.userId === userEmail);
      if (!isOwner) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized: Quest attempt belongs to another user.' },
          { status: 403 }
        );
      }
    }

    // Verify that the server-recorded attempt is in 'train' mode
    if (attempt.mode !== 'train') {
      return NextResponse.json(
        { success: false, error: "Single-question grading is only available in 'train' mode attempts." },
        { status: 403 }
      );
    }

    // Retrieve the test metadata to verify permissions and allowedModes
    const test = await repository.getTestById(levelId);
    if (!test) {
      return NextResponse.json(
        { success: false, error: `Quest '${levelId}' not found` },
        { status: 404 }
      );
    }

    // Check per-test access control
    if (Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) {
      const isAllowed =
        userRole === 'admin' ||
        (userId && test.allowedUsers.some((u: any) => String(u) === String(userId))) ||
        (userEmail && test.allowedUsers.some((u: any) => String(u).toLowerCase() === String(userEmail).toLowerCase())) ||
        (userId && test.createdBy && String(test.createdBy) === String(userId)) ||
        (userEmail && test.creatorEmail && String(test.creatorEmail).toLowerCase() === String(userEmail).toLowerCase());

      if (!isAllowed) {
        return NextResponse.json(
          { success: false, error: 'Access Restricted: You do not have permission to access this quest.' },
          { status: 403 }
        );
      }
    }

    // Verify that the test allows 'train' mode
    const testAllowedModes = Array.isArray(test.allowedModes) && test.allowedModes.length > 0
      ? test.allowedModes
      : ['test', 'train'];

    if (!testAllowedModes.includes('train')) {
      return NextResponse.json(
        { success: false, error: 'Train mode is not enabled for this quest.' },
        { status: 403 }
      );
    }

    // Retrieve questions for the level to access raw answer key server-side
    const questions = await repository.getQuestionsByLevel(levelId);
    const question = questions.find((q: any) => q.id === questionId || q._id?.toString() === questionId);

    if (!question) {
      return NextResponse.json(
        { success: false, error: `Question with id '${questionId}' not found for level '${levelId}'` },
        { status: 404 }
      );
    }

    // Grade only this single question using shared grading logic
    const { correct, correctAnswer, explanation } = gradeSingleQuestion(question, answer);

    return NextResponse.json({
      success: true,
      correct,
      correctAnswer,
      explanation
    });
  } catch (err: any) {
    console.error('Error in /api/grade/question:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to grade question' },
      { status: 500 }
    );
  }
}
