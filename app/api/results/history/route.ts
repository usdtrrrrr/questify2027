import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { repository } from '@/lib/repository';

export interface HistoryItem {
  id: string;
  testId?: string;
  levelId: string;
  testTitle: string;
  totalScore: number;
  maxPossibleScore: number;
  percentage: number;
  passingThreshold: number;
  passed: boolean;
  submittedAt: string | Date | null;
  categoryScores?: { category: string; score: number; maxScore: number }[];
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in to view your history.' },
        { status: 401 }
      );
    }

    const userId = (session.user as any).id;
    const userEmail = session.user.email;

    if (!userId && !userEmail) {
      return NextResponse.json(
        { error: 'User identifier not found in session.' },
        { status: 400 }
      );
    }

    // Fetch user results
    const rawResults = await repository.getResultsByUser(userId || userEmail, userEmail || undefined);

    // Fetch all tests to join titles and thresholds
    const tests = await repository.listTests();
    const testMap: Record<string, { title: string; passing_threshold: number; difficulty?: string }> = {};

    for (const t of tests) {
      if (t.id) {
        testMap[t.id] = {
          title: t.title || t.id,
          passing_threshold: t.passing_threshold ?? 75,
          difficulty: t.difficulty
        };
      }
      if (t._id) {
        testMap[t._id] = {
          title: t.title || t.id || t._id,
          passing_threshold: t.passing_threshold ?? 75,
          difficulty: t.difficulty
        };
      }
    }

    const history: HistoryItem[] = rawResults.map((doc: any) => {
      const levelId = doc.levelId || 'unknown';
      const testInfo = testMap[levelId];
      const testTitle = testInfo?.title || levelId;
      const passingThreshold = testInfo?.passing_threshold ?? 75;

      const totalScore = Number(doc.totalScore) || 0;
      const maxPossibleScore = Number(doc.maxPossibleScore) || 0;
      const percentage = maxPossibleScore > 0
        ? Math.round((totalScore / maxPossibleScore) * 100)
        : 0;

      const passed = percentage >= passingThreshold;

      return {
        id: doc._id?.toString() || doc.id,
        testId: levelId,
        levelId,
        testTitle,
        totalScore,
        maxPossibleScore,
        percentage,
        passingThreshold,
        passed,
        submittedAt: doc.submittedAt || null,
        categoryScores: doc.categoryScores || []
      };
    });

    return NextResponse.json({
      success: true,
      history
    });
  } catch (error) {
    console.error('Error fetching results history:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve quiz history' },
      { status: 500 }
    );
  }
}
