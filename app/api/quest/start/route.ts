// app/api/quest/start/route.ts — Initialize server-verified quest attempt record with Guest & Rate-limit support
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { testRepo, resultsRepo } from '@/lib/repository';
import { checkAttemptIpRateLimit, recordAttemptIp } from '@/lib/rate-limiter';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      testId: inputTestId,
      levelId,
      mode,
      code,
      guestName,
      guestSessionId: inputGuestSessionId,
      preview
    } = body;

    const testId = (inputTestId || levelId || '').trim();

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

    // Determine client IP for rate limiting
    const forwardedFor = req.headers.get('x-forwarded-for');
    const clientIp = forwardedFor ? forwardedFor.split(',')[0].trim() : (req.headers.get('x-real-ip') || '127.0.0.1');

    // 1. IP-level rate limit for attempt creation (independent from user account)
    const ipCheck = checkAttemptIpRateLimit(clientIp);
    if (!ipCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Địa chỉ IP của bạn đã tạo quá nhiều lượt làm bài, vui lòng thử lại sau.',
          code: 'RATE_LIMIT_IP_EXCEEDED',
          retryAfterSeconds: ipCheck.retryAfterSeconds
        },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);
    let userId = (session?.user as any)?.id || null;
    let userEmail = session?.user?.email || null;
    let username = (session?.user as any)?.username || null;
    let userRole = (session?.user as any)?.role;

    // Header override for test environments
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

    const isGuest = !session?.user && !userId;
    let guestSessionId = inputGuestSessionId || null;

    if (isGuest && !guestSessionId) {
      guestSessionId = 'guest_' + crypto.randomUUID().replace(/-/g, '');
    }

    const effectiveUserId = userId || (isGuest ? `guest_${guestSessionId}` : 'anonymous');

    // 2. User + Test rate limit: max 5 new attempts for same user + test in 10 minutes (all modes)
    const recentUserAttemptsCount = await resultsRepo.countRecentAttemptsForUserAndTest(
      effectiveUserId,
      testId,
      10
    );

    if (recentUserAttemptsCount >= 5) {
      return NextResponse.json(
        {
          success: false,
          error: 'Bạn đã tạo quá nhiều lượt làm bài, thử lại sau',
          code: 'RATE_LIMIT_USER_TEST_ATTEMPTS',
          retryAfterSeconds: 600
        },
        { status: 429 }
      );
    }

    // Evaluate 6-layer access hierarchy
    const accessEval = await testRepo.evaluateTestAccess(
      test,
      {
        userId,
        userEmail,
        username,
        userRole,
        isGuest,
        guestName,
        guestSessionId
      },
      code || undefined,
      {
        ip: clientIp,
        preview: preview === true || preview === 'true',
        mode
      }
    );

    if (!accessEval.allowed) {
      if (accessEval.reason === 'passcode_rate_limited') {
        return NextResponse.json(
          {
            success: false,
            error: accessEval.message || 'Bạn đã nhập sai mã passcode quá 5 lần. Vui lòng thử lại sau.',
            code: 'PASSCODE_RATE_LIMITED',
            retryAfterSeconds: accessEval.retryAfterSeconds || 60
          },
          { status: 429 }
        );
      }

      if (accessEval.reason === 'passcode_invalid') {
        return NextResponse.json(
          {
            success: false,
            error: accessEval.message || 'Mã truy cập không chính xác.',
            code: 'PASSCODE_INVALID',
            remainingAttempts: accessEval.remainingAttempts ?? 0,
            retryAfterSeconds: accessEval.retryAfterSeconds
          },
          { status: 403 }
        );
      }

      if (accessEval.reason === 'test_not_live') {
        return NextResponse.json(
          {
            success: false,
            error: accessEval.message || 'Đề thi hiện đang tạm ẩn (chưa Live).',
            code: 'TEST_NOT_LIVE'
          },
          { status: 403 }
        );
      }

      if (isGuest) {
        return NextResponse.json(
          { success: false, error: 'Please sign in or enter access code to start this quest.' },
          { status: 401 }
        );
      }

      return NextResponse.json(
        { success: false, error: accessEval.message || 'Access Restricted: You do not have permission to access this quest.' },
        { status: 403 }
      );
    }

    // GUEST MODE RESTRICTION: Block guest from Test Mode
    if (isGuest && mode === 'test') {
      return NextResponse.json(
        {
          success: false,
          error: 'Chế độ Thi Thử (Test Mode) yêu cầu đăng nhập tài khoản chính thức để đảm bảo tính xác thực và lưu kết quả vào hồ sơ học tập.',
          code: 'GUEST_TEST_MODE_BLOCKED'
        },
        { status: 403 }
      );
    }

    // Validate mode is enabled for this test
    const allowedModes = (Array.isArray(test.allowedModes) && test.allowedModes.length > 0)
      ? test.allowedModes
      : ['test', 'train', 'perfect'];

    if (!allowedModes.includes(mode)) {
      return NextResponse.json(
        { success: false, error: `Mode '${mode}' is not enabled for this quest.` },
        { status: 403 }
      );
    }

    // Create server attempt record
    const effectiveUserId = userId || (isGuest ? `guest_${guestSessionId}` : 'anonymous');
    const isLive = test.is_published !== false && test.isLive !== false;
    const isPreviewAttempt = preview === true || preview === 'true' || !isLive;
    const attempt = await resultsRepo.createAttempt({
      userId: effectiveUserId,
      testId,
      levelId: testId,
      mode,
      isGuest,
      guestName: isGuest ? (guestName?.trim() || 'Khách vãng lai') : null,
      guestSessionId: isGuest ? guestSessionId : null,
      isPreview: isPreviewAttempt
    });

    // Record attempt for IP rate limit tracking
    recordAttemptIp(clientIp);

    const response = NextResponse.json({
      success: true,
      attemptId: attempt.attemptId,
      testId: attempt.testId,
      levelId: attempt.levelId,
      mode: attempt.mode,
      isGuest,
      guestName: attempt.guestName,
      guestSessionId,
      startedAt: attempt.startedAt ? new Date(attempt.startedAt).toISOString() : new Date().toISOString()
    });

    // Set cookie if guest
    if (isGuest && guestSessionId) {
      response.cookies.set('guestSessionId', guestSessionId, {
        path: '/',
        httpOnly: false,
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60 // 30 days
      });
      if (guestName) {
        response.cookies.set('guestName', encodeURIComponent(guestName), {
          path: '/',
          httpOnly: false,
          sameSite: 'lax',
          maxAge: 30 * 24 * 60 * 60
        });
      }
    }

    return response;
  } catch (err: any) {
    console.error('Error starting quest attempt:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to start quest attempt' },
      { status: 500 }
    );
  }
}
