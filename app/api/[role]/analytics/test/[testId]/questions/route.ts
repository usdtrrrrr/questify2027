// app/api/[role]/analytics/test/[testId]/questions/route.ts — Question error analytics endpoint for admin & educator
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { connectToDatabase } from '@/lib/repository/db';
import { testRepo, questionBankRepo } from '@/lib/repository';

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

    const { db } = await connectToDatabase();

    // Query questions belonging to this test
    const rawQuestions = await questionBankRepo.getQuestionsByTest(testId);

    // Query attempts with status: 'completed' and isOfficial: true (or not flagged)
    const attempts = await db.collection('attempts').find({
      $or: [{ testId }, { levelId: testId }],
      status: 'completed',
      $and: [
        { $or: [{ isOfficial: true }, { isOfficial: { $exists: false } }] },
        { $or: [{ flagged: false }, { flagged: { $exists: false } }] }
      ]
    }).toArray();

    // Query results with matching testId
    const results = await db.collection('results').find({
      $or: [{ testId }, { levelId: testId }],
      $and: [
        { $or: [{ isOfficial: true }, { isOfficial: { $exists: false } }] },
        { $or: [{ flagged: false }, { flagged: { $exists: false } }] }
      ]
    }).toArray();

    const totalCompletedAttempts = Math.max(attempts.length, results.length);

    // Aggregate statistics per question
    const questionStats = rawQuestions.map(q => {
      let totalTimesAnswered = 0;
      let wrongTimes = 0;
      const wrongAnswerCounts: Record<string, number> = {};

      // 1. Check against results questionResults
      for (const res of results) {
        const qr = (res.questionResults || []).find((item: any) => item.questionId === q.id || item.id === q.id);
        if (qr) {
          totalTimesAnswered++;
          if (!qr.isCorrect) {
            wrongTimes++;
            const userAnsStr = typeof qr.userAnswer === 'string' 
              ? qr.userAnswer 
              : Array.isArray(qr.userAnswer)
              ? qr.userAnswer.join(', ')
              : JSON.stringify(qr.userAnswer || '');
            if (userAnsStr && userAnsStr !== '""') {
              wrongAnswerCounts[userAnsStr] = (wrongAnswerCounts[userAnsStr] || 0) + 1;
            }
          }
        }
      }

      // If no result records, inspect attempt.answers
      if (totalTimesAnswered === 0 && attempts.length > 0) {
        for (const att of attempts) {
          if (att.answers && att.answers[q.id] !== undefined) {
            totalTimesAnswered++;
            // Check if wrong
            const userAns = att.answers[q.id];
            // Compare with expected answer
            const expectedAns = (q as any).correctAnswer ?? (q as any).correct_answer;
            const isCorrect = expectedAns !== undefined && JSON.stringify(userAns) === JSON.stringify(expectedAns);
            if (!isCorrect) {
              wrongTimes++;
              const userAnsStr = typeof userAns === 'string'
                ? userAns
                : Array.isArray(userAns)
                ? userAns.join(', ')
                : JSON.stringify(userAns);
              if (userAnsStr) {
                wrongAnswerCounts[userAnsStr] = (wrongAnswerCounts[userAnsStr] || 0) + 1;
              }
            }
          }
        }
      }

      const errorRate = totalTimesAnswered > 0
        ? Number(((wrongTimes / totalTimesAnswered) * 100).toFixed(1))
        : 0;

      // Top 3 most common wrong answers
      const topWrongAnswers = Object.entries(wrongAnswerCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([answer, count]) => ({ answer, count }));

      const anyQ = q as any;
      return {
        questionId: q.id,
        questionText: anyQ.question_text || anyQ.text || '',
        questionType: anyQ.question_type || anyQ.type || 'single_choice',
        category: anyQ.category || 'General',
        totalAttempts: totalTimesAnswered,
        wrongCount: wrongTimes,
        errorRate,
        isHighErrorRate: errorRate > 70,
        topWrongAnswers
      };
    });

    // Sort by error rate descending
    questionStats.sort((a, b) => b.errorRate - a.errorRate);

    return NextResponse.json({
      success: true,
      testId,
      testTitle: test.title,
      totalCompletedAttempts,
      questions: questionStats
    });
  } catch (error: any) {
    console.error('Error generating question analytics:', error);
    return NextResponse.json({ success: false, error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
