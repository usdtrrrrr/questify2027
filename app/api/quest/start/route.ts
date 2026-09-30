// app/api/quest/start/route.ts — Initialize server-verified quest attempt record
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { testRepo, resultsRepo } from '@/lib/repository';

export async function POST(req: Request) {
  try {
    const { testId: inputTestId, levelId, mode, code } = await req.json();
    const testId = inputTestId || levelId;

    if (!testId || !mode) {
      return NextResponse.json(
        { success: false, error: 'Missing testId or mode in request payload' },
        { status: 400 }
      );
    }

    if (mode !== 'train' && mode !== 'test' && mode !== 'perfect') {
      return NextResponse.json(
        { success: false, error: "Invalid mode. Allowed values are 'train', 'test', or 'perfect'" },
        { status: 400 }
      );
    }

    const session = await getServerSession(authOptions);
    let userId = (session?.user as any)?.id || null;
    let userEmail = session?.user?.email || null;
    let username = (session?.user as any)?.username || null;
    let userRole = (session?.user as any)?.role;

    if (!userId && req.headers.get('x-test-user-id')) {
      userId = req.headers.get('x-test-user-id');
      userEmail = req.headers.get('x-test-user-email') || userEmail;
      username = req.headers.get('x-test-username') || username;
      userRole = req.headers.get('x-test-user-role') || userRole || 'user';
    }

    // Check if test exists
    const test = await testRepo.getTestById(testId);
    if (!test) {
      return NextResponse.json(
        { success: false, error: `Quest '${testId}' not found` },
        { status: 404 }
      );
    }

    // Check access restrictions if configured (including public visibility, access codes, and group cohorts)
    const isAllowed = await testRepo.checkTestAccessAsync(test, { userId, userEmail, username, userRole }, code || undefined);
    if (!isAllowed) {
      if (!session?.user && !userId) {
        return NextResponse.json(
          { success: false, error: 'Please sign in to start this quest.' },
          { status: 401 }
        );
      }
      return NextResponse.json(
        { success: false, error: 'Access Restricted: You do not have permission to access this quest.' },
        { status: 403 }
      );
    }

    // Validate that the requested mode is permitted for this test
    const allowedModes = (Array.isArray(test.allowedModes) && test.allowedModes.length > 0)
      ? test.allowedModes
      : ['test', 'train'];

    if (!allowedModes.includes(mode)) {
      return NextResponse.json(
        { success: false, error: `Mode '${mode}' is not enabled for this quest.` },
        { status: 403 }
      );
    }

    // Record server-side attempt via resultsRepo
    const attempt = await resultsRepo.createAttempt({
      userId: userId || userEmail || 'anonymous',
      testId,
      levelId: testId,
      mode
    });

    return NextResponse.json({
      success: true,
      attemptId: attempt.attemptId,
      testId: attempt.testId,
      levelId: attempt.levelId,
      mode: attempt.mode,
      startedAt: attempt.startedAt ? new Date(attempt.startedAt).toISOString() : new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error starting quest attempt:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to start quest attempt' },
      { status: 500 }
    );
  }
}
