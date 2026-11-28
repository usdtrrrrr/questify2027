import { NextRequest, NextResponse } from 'next/server';
import { getOptionalAuth, type AuthenticatedUser } from '@/lib/auth-guard';
import { resultsRepo } from '@/lib/repository';

async function authorizeAttemptAccess(
  req: NextRequest,
  attemptId: string
): Promise<
  | { attempt: any; user: AuthenticatedUser | null }
  | { error: NextResponse }
> {
  const user = await getOptionalAuth(req);
  const attempt = await resultsRepo.getAttemptById(attemptId);

  if (!attempt) {
    return {
      error: NextResponse.json(
        { success: false, error: 'Attempt record not found' },
        { status: 404 }
      ),
    };
  }

  const userId = user?.id || null;
  const userEmail = user?.email || null;
  const userRole = user?.role || null;
  const isPrivileged = userRole === 'admin' || userRole === 'educator';

  const isGuestAttempt =
    attempt.isGuest === true || String(attempt.userId || '').startsWith('guest_');

  let isOwner = false;
  if (user) {
    isOwner = Boolean(
      (userId && attempt.userId === userId) ||
      (userEmail && attempt.userId === userEmail)
    );
  } else if (isGuestAttempt && attempt.guestSessionId) {
    const cookieGuestSessionId = req.cookies.get('guestSessionId')?.value || null;
    isOwner = Boolean(
      cookieGuestSessionId && cookieGuestSessionId === attempt.guestSessionId
    );
  }

  if (!isOwner && !isPrivileged) {
    return {
      error: NextResponse.json(
        {
          success: false,
          error: 'Forbidden: You do not have permission to access this attempt.',
        },
        { status: 403 }
      ),
    };
  }

  return { attempt, user };
}

export async function GET(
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

    const access = await authorizeAttemptAccess(req, attemptId);
    if ('error' in access) return access.error;

    return NextResponse.json({
      success: true,
      attempt: access.attempt,
    });
  } catch (error: any) {
    console.error('Error fetching quest attempt:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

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

    const access = await authorizeAttemptAccess(req, attemptId);
    if ('error' in access) return access.error;

    const deleted = await resultsRepo.deleteAttempt(attemptId);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Failed to delete attempt' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Attempt discarded successfully',
    });
  } catch (error: any) {
    console.error('Error discarding quest attempt:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

async function handleUpdateAttempt(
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

    // Enforce ownership BEFORE reading or revealing attempt state (prevents IDOR state leaks)
    const access = await authorizeAttemptAccess(req, attemptId);
    if ('error' in access) return access.error;
    const { attempt } = access;

    const body = await req.json().catch(() => ({}));
    const answers = body?.answers;
    const status = body?.status;

    if (attempt.status === 'completed' && status !== 'completed') {
      return NextResponse.json(
        { success: false, error: 'Cannot update a completed attempt' },
        { status: 400 }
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
      attempt: updated,
    });
  } catch (error: any) {
    console.error('Error updating quest attempt:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  return handleUpdateAttempt(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  return handleUpdateAttempt(req, context);
}
