import { NextResponse } from 'next/server';
import { gradeSingleQuestion } from '@/lib/grading';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { repository } from '@/lib/repository';

export async function POST(req: Request) {
  try {
    const { levelId, questionId, answer } = await req.json();

    if (!levelId || !questionId) {
      return NextResponse.json(
        { success: false, error: 'Missing levelId or questionId payload' },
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
        (userId && test.allowedUsers.includes(userId)) ||
        (userEmail && test.allowedUsers.includes(userEmail));

      if (!isAllowed) {
        return NextResponse.json(
          { success: false, error: 'Access Restricted: You do not have permission to access this quest.' },
          { status: 403 }
        );
      }
    }

    // Retrieve the questions for the specified level to access raw answer key server-side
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
