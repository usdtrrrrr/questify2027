import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/auth-guard';
import { resultsRepo } from '@/lib/repository';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const auth = await getRequestAuth(req);
    if ('error' in auth) return auth.error;
    const { user } = auth;

    const { attemptId } = await params;

    if (!attemptId) {
      return NextResponse.json(
        { success: false, error: 'Missing attempt ID' },
        { status: 400 }
      );
    }

    // Retrieve attempt to verify ownership
    const attempt = await resultsRepo.getAttemptById(attemptId);
    if (!attempt) {
      return NextResponse.json(
        { success: false, error: 'Attempt record not found' },
        { status: 404 }
      );
    }

    const userId = user?.id || null;
    const userEmail = user?.email || null;
    const userRole = user?.role || 'user';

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
    const auth = await getRequestAuth(req);
    if ('error' in auth) return auth.error;
    const { user } = auth;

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

    const userId = user?.id || null;
    const userEmail = user?.email || null;
    const userRole = user?.role || 'user';

    // Verify ownership or administrative privileges
    const isOwner =
      attempt.userId === 'anonymous' ||
      (userId && attempt.userId === userId) ||
      (userEmail && attempt.userId === userEmail);

    const isPrivileged = userRole === 'admin' || userRole === 'educator';

    if (!isOwner && !isPrivileged) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You do not have permission to modify this attempt.' },
        { status: 403 }
      );
    }

    if (answers && typeof answers === 'object') {
      await resultsRepo.updateAttemptAnswers(attemptId, answers);
    }
    if (status === 'completed') {
      await resultsRepo.markAttemptCompleted(attemptId);
    }

    const updated = await resultsRepo.getAttemptById(attemptId);

    return NextResponse.json({
      success: true,
      attempt: updated
    });
  } catch (error: any) {
    console.error('Error updating quest attempt:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
