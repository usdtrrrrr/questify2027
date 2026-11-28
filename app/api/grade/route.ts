// app/api/grade/route.ts — Full quiz grading and submission result persistence API route
import { NextResponse } from 'next/server';
import { gradeAnswers } from '@/lib/grading';
import { getOptionalAuth } from '@/lib/auth-guard';
import { testRepo, resultsRepo } from '@/lib/repository';
import { parseDurationMinutes } from '@/lib/utils/duration-formatter';

export async function POST(req: Request) {
  try {
    const user = await getOptionalAuth(req as any);

    const { testId: inputTestId, levelId: legacyLevelId, answers, attemptId, code, totalTimeSeconds } = await req.json();
    const testId = inputTestId || legacyLevelId;
    
    if (!testId || !answers) {
      return NextResponse.json(
        { success: false, error: 'Missing testId or answers payload' },
        { status: 400 }
      );
    }

    const userId = user?.id || null;
    const userEmail = user?.email || null;
    const username = user?.username || null;
    const userRole = user?.role || undefined;
    const isGuestUser = !userId && !userEmail;

    // Check per-test access control
    const test = await testRepo.getTestById(testId);
    if (test) {
      const hasAccess = await testRepo.checkTestAccessAsync(
        test,
        { userId, userEmail, username, userRole, isGuest: isGuestUser },
        code || undefined
      );
      if (!hasAccess && !attemptId) {
        return NextResponse.json(
          { success: false, error: 'Access Restricted: You do not have permission to take this test.' },
          { status: isGuestUser ? 401 : 403 }
        );
      }
    }

    // Verify attempt if provided
    let attemptRecord: any = null;
    if (attemptId) {
      attemptRecord = await resultsRepo.getAttemptById(attemptId);
      if (!attemptRecord) {
        return NextResponse.json(
          { success: false, error: 'Invalid or non-existent attempt record' },
          { status: 404 }
        );
      }

      const isGuestAttempt =
        attemptRecord.isGuest === true || String(attemptRecord.userId || '').startsWith('guest_');

      if (isGuestUser && (!isGuestAttempt || attemptRecord.mode === 'test')) {
        return NextResponse.json(
          { success: false, error: 'Forbidden: Attempt belongs to another user or requires authentication' },
          { status: 403 }
        );
      }

      if (attemptRecord.userId && attemptRecord.userId !== 'anonymous') {
        const cookieGuestSessionId = (req as any).cookies?.get?.('guestSessionId')?.value || null;
        const isOwner =
          userRole === 'admin' ||
          (userId && attemptRecord.userId === userId) ||
          (userEmail && attemptRecord.userId === userEmail) ||
          (isGuestAttempt &&
            (!attemptRecord.guestSessionId ||
              !cookieGuestSessionId ||
              cookieGuestSessionId === attemptRecord.guestSessionId));
        if (!isOwner) {
          return NextResponse.json(
            { success: false, error: 'Forbidden: Attempt belongs to another user' },
            { status: 403 }
          );
        }
      }

      let matchesTest = (attemptRecord.testId || attemptRecord.levelId) === testId;
      if (!matchesTest && test) {
        const altTestId = test.id || test._id?.toString();
        const mongoId = test._id?.toString();
        matchesTest = (attemptRecord.testId === altTestId || attemptRecord.levelId === altTestId || attemptRecord.testId === mongoId || attemptRecord.levelId === mongoId);
      }

      if (!matchesTest) {
        return NextResponse.json(
          { success: false, error: 'Attempt does not match this test' },
          { status: 400 }
        );
      }

      // IDEMPOTENCY CHECK:
      // An attemptId can only transition to 'completed' once.
      // Subsequent submissions for the same attemptId are rejected from re-grading
      // and return the existing first successful submission result instead.
      const existingResult = await resultsRepo.getResultByAttemptId(attemptId);
      if (existingResult || attemptRecord.status === 'completed') {
        const finalResult = existingResult || (await resultsRepo.getResultById(attemptId));
        if (finalResult) {
          console.log(`[IDEMPOTENCY] Attempt ${attemptId} has already been completed. Returning initial result without re-grading.`);
          return NextResponse.json({
            success: true,
            idempotent: true,
            alreadySubmitted: true,
            _id: finalResult._id?.toString(),
            resultId: finalResult._id?.toString(),
            testId: finalResult.testId || testId,
            levelId: finalResult.levelId || testId,
            mode: finalResult.mode || attemptRecord?.mode || 'test',
            totalScore: finalResult.totalScore,
            maxPossibleScore: finalResult.maxPossibleScore,
            categoryScores: finalResult.categoryScores,
            questionResults: finalResult.questionResults,
            submittedAt: finalResult.submittedAt,
            isOfficial: finalResult.isOfficial,
            flagged: finalResult.flagged,
            flagReason: finalResult.flagReason,
            totalTimeSeconds: finalResult.totalTimeSeconds
          });
        }
      }

      // Server-side Deadline Enforcement for Test Mode (strictly calculated from attempt.startedAt)
      const mode = attemptRecord.mode || 'test';
      if (mode === 'test' && attemptRecord.startedAt) {
        const durationMinutes = parseDurationMinutes(test?.duration);
        const startTimeMs = new Date(attemptRecord.startedAt).getTime();
        if (!isNaN(startTimeMs)) {
          const deadlineMs = startTimeMs + durationMinutes * 60 * 1000;
          const GRACE_PERIOD_MS = 5000; // Allow 5 seconds maximum network latency
          if (Date.now() > deadlineMs + GRACE_PERIOD_MS) {
            return NextResponse.json(
              { success: false, error: 'Test time limit exceeded. Submission rejected by server.' },
              { status: 400 }
            );
          }
        }
      }
    }
    
    const result = await gradeAnswers(testId, answers);

    let resultId: string | null = null;

    try {
      const isAttemptFlagged = attemptRecord?.flagged === true;
      const isGuest = Boolean(attemptRecord?.isGuest || (!userId && !userEmail));
      const guestName = attemptRecord?.guestName || null;
      const guestSessionId = attemptRecord?.guestSessionId || null;

      const resultDoc = {
        attemptId: attemptId || null,
        mode: attemptRecord?.mode || 'test',
        userId: userId || userEmail || (guestSessionId ? `guest_${guestSessionId}` : 'anonymous'),
        isGuest,
        is_guest: isGuest,
        guestName,
        guestSessionId,
        candidateName: isGuest ? (guestName || 'Khách vãng lai') : undefined,
        testId,
        levelId: testId,
        totalScore: result.totalScore,
        maxPossibleScore: result.maxPossibleScore,
        categoryScores: result.categoryScores,
        questionResults: result.questionResults,
        startedAt: attemptRecord?.startedAt || null,
        submittedAt: new Date(),
        totalTimeSeconds: typeof totalTimeSeconds === 'number' ? totalTimeSeconds : attemptRecord?.totalTimeSeconds,
        flagged: isAttemptFlagged,
        isOfficial: !isAttemptFlagged,
        ...(isAttemptFlagged ? {
          flaggedAt: attemptRecord.flaggedAt || new Date(),
          flaggedQuestionId: attemptRecord.flaggedQuestionId,
          flagReason: attemptRecord.flagReason || 'CLIENT_SERVER_MISMATCH'
        } : {})
      };
      
      resultId = await resultsRepo.createResult(resultDoc);

      // Mark the attempt as completed to close the session and remove it from Dashboard
      if (attemptId) {
        await resultsRepo.markAttemptCompleted(attemptId, {
          totalTimeSeconds: typeof totalTimeSeconds === 'number' ? totalTimeSeconds : attemptRecord?.totalTimeSeconds,
          resetCount: attemptRecord?.resetCount
        });

        // Automatic security check: if user completed >= 10 attempts in 1 min, flag all of them
        const rapidCheck = await resultsRepo.checkAndFlagRapidSubmissions(resultDoc.userId, 1, 10);
        if (rapidCheck.flaggedCount >= 10) {
          console.warn(`[SECURITY] Rapid submissions detected: flagged ${rapidCheck.flaggedCount} attempts for user ${resultDoc.userId}`);
        }
      }
    } catch (dbErr) {
      console.error('Failed to persist result or update attempt in MongoDB:', dbErr);
    }

    return NextResponse.json({
      success: true,
      _id: resultId,
      resultId,
      testId,
      levelId: testId,
      mode: attemptRecord?.mode || 'test',
      ...result
    });
  } catch (err: any) {
    console.error('Grading error:', err);
    
    if (
      err instanceof Error &&
      (err.message.startsWith('No questions found for test') ||
        err.message.startsWith('No questions found for level'))
    ) {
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
