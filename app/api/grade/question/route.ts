import { NextResponse } from 'next/server';
import { gradeSingleQuestion } from '@/lib/grading';
import { getOptionalAuth } from '@/lib/auth-guard';
import { testRepo, questionBankRepo, resultsRepo } from '@/lib/repository';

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
    const user = await getOptionalAuth(req as any);

    const { attemptId, testId: inputTestId, levelId: legacyLevelId, questionId, answer, clientResult, clientEvaluatedCorrect } = await req.json();
    const testId = inputTestId || legacyLevelId;
    const clientOutcome = typeof clientResult === 'boolean' ? clientResult : (typeof clientEvaluatedCorrect === 'boolean' ? clientEvaluatedCorrect : null);

    if (!attemptId || !testId || !questionId) {
      return NextResponse.json(
        { success: false, error: 'Missing attemptId, testId, or questionId payload' },
        { status: 400 }
      );
    }

    // Look up server-recorded attempt via resultsRepo
    const attempt = await resultsRepo.getAttemptById(attemptId);
    if (!attempt) {
      return NextResponse.json(
        { success: false, error: 'Quest attempt not found or invalid' },
        { status: 404 }
      );
    }

    const userId = user?.id || null;
    const userEmail = user?.email || null;
    const username = user?.username || null;
    const userRole = user?.role || undefined;
    const isGuestUser = !userId && !userEmail;
    const isGuestAttempt =
      attempt.isGuest === true || String(attempt.userId || '').startsWith('guest_');

    if (isGuestUser && !isGuestAttempt) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Quest attempt belongs to another user.' },
        { status: 403 }
      );
    }

    // Verify ownership of the attempt BEFORE revealing test match or mode
    if (attempt.userId && attempt.userId !== 'anonymous') {
      const isOwner =
        userRole === 'admin' ||
        (userId && attempt.userId === userId) ||
        (userEmail && attempt.userId === userEmail) ||
        isGuestAttempt;
      if (!isOwner) {
        return NextResponse.json(
          { success: false, error: 'Forbidden: Quest attempt belongs to another user.' },
          { status: 403 }
        );
      }
    }

    const matchesTest = (attempt.testId || attempt.levelId) === testId;
    if (!matchesTest) {
      return NextResponse.json(
        { success: false, error: 'Quest attempt does not match the requested test' },
        { status: 400 }
      );
    }

    // Verify that the server-recorded attempt is in 'train' or 'perfect' mode
    if (attempt.mode !== 'train' && attempt.mode !== 'perfect') {
      return NextResponse.json(
        { success: false, error: "Single-question grading is only available in 'train' or 'perfect' mode attempts." },
        { status: 403 }
      );
    }

    // Retrieve the test metadata to verify permissions and allowedModes
    const test = await testRepo.getTestById(testId);
    if (!test) {
      return NextResponse.json(
        { success: false, error: `Quest '${testId}' not found` },
        { status: 404 }
      );
    }

    // Check per-test access control
    const hasAccess = await testRepo.checkTestAccessAsync(test, {
      userId,
      userEmail,
      username,
      userRole,
      isGuest: isGuestUser
    });
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, error: 'Access Restricted: You do not have permission to access this quest.' },
        { status: 403 }
      );
    }

    // Verify that the test allows the attempt's mode ('train' or 'perfect')
    const testAllowedModes = Array.isArray(test.allowedModes) && test.allowedModes.length > 0
      ? test.allowedModes
      : ['test', 'train', 'perfect'];

    if (!testAllowedModes.includes(attempt.mode)) {
      return NextResponse.json(
        { success: false, error: `${attempt.mode === 'perfect' ? 'Perfect' : 'Train'} mode is not enabled for this quest.` },
        { status: 403 }
      );
    }

    // Retrieve questions for the test to access raw answer key server-side
    const questions = await questionBankRepo.getQuestionsByTest(testId);
    const question = questions.find((q: any) => q.id === questionId || q._id?.toString() === questionId);

    if (!question) {
      return NextResponse.json(
        { success: false, error: `Question with id '${questionId}' not found for test '${testId}'` },
        { status: 404 }
      );
    }

    // Grade only this single question using shared grading logic
    const { correct, correctAnswer, explanation } = gradeSingleQuestion(question, answer);

    // Cross-validation: Detect mismatch between client optimistic check and server ground-truth
    if (typeof clientOutcome === 'boolean') {
      if (clientOutcome !== correct) {
        await resultsRepo.flagAttempt(attemptId, {
          flaggedQuestionId: questionId,
          clientResult: clientOutcome,
          clientClaimedCorrect: clientOutcome,
          serverEvaluatedCorrect: correct,
          reason: clientOutcome && !correct
            ? 'CLIENT_CLAIMED_CORRECT_BUT_SERVER_EVALUATED_FALSE'
            : 'CLIENT_SERVER_EVALUATION_MISMATCH'
        });
      }
    }

    // Return official evaluation to client without revealing flagging status to user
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
