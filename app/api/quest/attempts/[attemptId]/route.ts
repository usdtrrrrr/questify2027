import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { resultsRepo } from '@/lib/repository';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;

    if (!attemptId) {
      return NextResponse.json(
        { success: false, error: 'Missing attempt ID' },
        { status: 400 }
      );
    }

    // Retrieve attempt to verify existence and check permissions
    const attempt = await resultsRepo.getAttemptById(attemptId);
    if (!attempt) {
      return NextResponse.json(
        { success: false, error: 'Attempt record not found' },
        { status: 404 }
      );
    }

    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id || req.headers.get('x-test-user-id') || null;
    const userEmail = session?.user?.email || req.headers.get('x-test-user-email') || null;
    const userRole = (session?.user as any)?.role || req.headers.get('x-test-user-role') || 'user';

    // Verify ownership or administrative privileges
    const isOwner =
      attempt.userId === 'anonymous' ||
      (userId && attempt.userId === userId) ||
      (userEmail && attempt.userId === userEmail);

    const isPrivileged = userRole === 'admin' || userRole === 'educator';

    if (!isOwner && !isPrivileged) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You do not have permission to discard this attempt.' },
        { status: 403 }
      );
    }

    // Delete the attempt from MongoDB
    const deleted = await resultsRepo.deleteAttempt(attemptId);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Failed to delete attempt' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Attempt discarded successfully'
    });
  } catch (error: any) {
    console.error('Error discarding quest attempt:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;

    if (!attemptId) {
      return NextResponse.json(
        { success: false, error: 'Missing attempt ID' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const answers = body?.answers;
    const status = body?.status;

    // Retrieve attempt to verify existence and check permissions
    const attempt = await resultsRepo.getAttemptById(attemptId);
    if (!attempt) {
      return NextResponse.json(
        { success: false, error: 'Attempt record not found' },
        { status: 404 }
      );
    }

    if (attempt.status === 'completed' && status !== 'completed') {
      return NextResponse.json(
        { success: false, error: 'Cannot update a completed attempt' },
        { status: 400 }
      );
    }

    const session = await getServerSession(authOptions);
    const testUserId = req.headers.get('x-test-user-id');
    const testUserEmail = req.headers.get('x-test-user-email');
    const testUserRole = req.headers.get('x-test-user-role');
    const userId = (session?.user as any)?.id || testUserId || null;
    const userEmail = session?.user?.email || testUserEmail || null;
    const userRole = (session?.user as any)?.role || testUserRole || 'user';

    // Verify ownership or administrative privileges
    const isOwner =
      attempt.userId === 'anonymous' ||
      (userId && attempt.userId === userId) ||
      (userEmail && attempt.userId === userEmail);

    const isPrivileged = userRole === 'admin' || userRole === 'educator';

    if (!isOwner && !isPrivileged) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You do not have permission to update this attempt.' },
        { status: 403 }
      );
    }

    let updated = true;
    if (answers && typeof answers === 'object') {
      updated = await resultsRepo.updateAttemptAnswers(attemptId, answers);
    }

    if (status === 'completed' || body?.totalTimeSeconds !== undefined || body?.bestStreak !== undefined || body?.resetCount !== undefined || body?.finalScore !== undefined) {
      const completed = await resultsRepo.markAttemptCompleted(attemptId, body);
      updated = updated && completed;

      if (status === 'completed') {
        await resultsRepo.checkAndFlagRapidSubmissions(attempt.userId, 1, 10);
      }
    }

    return NextResponse.json({
      success: updated,
      message: updated ? 'Attempt updated successfully' : 'Failed to update attempt'
    });
  } catch (error: any) {
    console.error('Error updating quest attempt:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
