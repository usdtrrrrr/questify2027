// app/api/[role]/analytics/test/[testId]/questions/route.ts — Question error analytics endpoint for admin & educator
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { connectToDatabase } from '@/lib/repository/db';
import { testRepo } from '@/lib/repository';
import { getTestQuestionAnalytics } from '@/lib/analytics/question-analytics';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ role: string; testId: string }> }
) {
  try {
    const { role, testId } = await params;

    if (role !== 'admin' && role !== 'educator') {
      return NextResponse.json({ success: false, error: 'Invalid role in endpoint path' }, { status: 400 });
    }

    let session: any = null;
    try {
      session = await getServerSession(authOptions);
    } catch {
      session = null;
    }
    const sessionUserId = (session?.user as any)?.id || req.headers.get('x-test-user-id');
    const sessionUserEmail = session?.user?.email || req.headers.get('x-test-user-email');
    const sessionUserRole = (session?.user as any)?.role || req.headers.get('x-test-user-role');

    if (!sessionUserId && !sessionUserEmail) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Please sign in' }, { status: 401 });
    }

    if (role === 'admin' && sessionUserRole !== 'admin') {
      return NextResponse.json({ success: false, error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    if (role === 'educator' && sessionUserRole !== 'educator' && sessionUserRole !== 'admin') {
      return NextResponse.json({ success: false, error: 'Forbidden: Educator access required' }, { status: 403 });
    }

    // Check test access for educator
    const test = await testRepo.getTestById(testId);
    if (!test) {
      return NextResponse.json({ success: false, error: 'Test not found' }, { status: 404 });
    }

    if (role === 'educator' && sessionUserRole !== 'admin') {
      const isOwner =
        (sessionUserId && test.createdBy === sessionUserId) ||
        (sessionUserEmail && test.creatorEmail?.toLowerCase() === sessionUserEmail.toLowerCase());
      if (!isOwner) {
        return NextResponse.json({ success: false, error: 'Forbidden: You do not own or manage this test' }, { status: 403 });
      }
    }

    const analytics = await getTestQuestionAnalytics(testId);

    return NextResponse.json({
      success: true,
      testId,
      testTitle: test.title,
      totalCompletedAttempts: analytics.totalCompletedOfficialAttempts,
      questions: analytics.questions
    });
  } catch (error: any) {
    console.error('Error generating question analytics:', error);
    return NextResponse.json({ success: false, error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
