// app/api/educator/analytics/test/[testId]/questions/route.ts — Educator endpoint for per-question error analytics
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getTestQuestionAnalytics } from '@/lib/analytics/question-analytics';
import { testRepo } from '@/lib/repository';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ testId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || (role !== 'educator' && role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized. Educator or Admin access required.' }, { status: 403 });
    }

    const { testId } = await params;
    if (!testId || !testId.trim()) {
      return NextResponse.json({ error: 'Test ID is required' }, { status: 400 });
    }

    const test = await testRepo.getTestById(testId.trim());
    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    const analytics = await getTestQuestionAnalytics(testId.trim());
    return NextResponse.json({ success: true, ...analytics });
  } catch (err: any) {
    console.error('Error fetching question analytics:', err);
    return NextResponse.json({ error: err.message || 'Failed to fetch question analytics' }, { status: 500 });
  }
}
