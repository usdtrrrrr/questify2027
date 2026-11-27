// app/api/[role]/analytics/test/[testId]/questions/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/auth-guard';
import { getTestQuestionAnalytics } from '@/lib/analytics/question-analytics';
import { testRepo } from '@/lib/repository';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ role: string; testId: string }> }
) {
  try {
    const { role, testId } = await params;

    if (role !== 'admin' && role !== 'educator') {
      return NextResponse.json({ success: false, error: 'Invalid role in endpoint path' }, { status: 400 });
    }

    const auth = await getRequestAuth(role === 'admin' ? ['admin'] : ['educator', 'admin'], req);
    if ('error' in auth) return auth.error;

    const sessionUserId = auth.user.id;
    const sessionUserEmail = auth.user.email;
    const sessionUserRole = auth.user.role;

    // Check test access for educator
    const test = await testRepo.getTestById(testId);
    if (!test) {
      return NextResponse.json({ success: false, error: 'Test not found' }, { status: 404 });
    }

    if (sessionUserRole === 'educator') {
      const testAny = test as any;
      const isOwner =
        testAny.createdBy === sessionUserId ||
        testAny.createdBy === sessionUserEmail ||
        testAny.authorId === sessionUserId ||
        testAny.authorEmail === sessionUserEmail;

      if (!isOwner) {
        return NextResponse.json(
          { success: false, error: 'Forbidden: You can only view analytics for your own tests' },
          { status: 403 }
        );
      }
    }

    const analytics = await getTestQuestionAnalytics(testId.trim());

    return NextResponse.json({
      success: true,
      ...analytics
    });
  } catch (error: any) {
    console.error('Failed to get question accuracy stats:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
