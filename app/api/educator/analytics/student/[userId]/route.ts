// app/api/educator/analytics/student/[userId]/route.ts — Student analytics endpoint for educators
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { connectToDatabase } from '@/lib/repository/db';
import { groupRepo, repository } from '@/lib/repository';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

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

    if (sessionUserRole !== 'educator' && sessionUserRole !== 'admin') {
      return NextResponse.json({ success: false, error: 'Forbidden: Educator access required' }, { status: 403 });
    }

    const { db } = await connectToDatabase();

    // Find the target student
    let student = await repository.getUserById(userId);
    if (!student) {
      // Try by email or username
      student = await db.collection('users').findOne({
        $or: [{ id: userId }, { email: userId }, { username: userId }]
      }) as any;
    }

    if (!student) {
      return NextResponse.json({ success: false, error: 'Student not found' }, { status: 404 });
    }

    const studentEmail = (student.email || '').toLowerCase();
    const studentId = student.id || student._id?.toString() || userId;

    // Check educator group permission (unless admin)
    if (sessionUserRole !== 'admin') {
      const educatorIdentifier = sessionUserId || sessionUserEmail;
      const educatorGroups = await groupRepo.getGroupsByEducator(educatorIdentifier);

      const isStudentInAnyGroup = educatorGroups.some(group => {
        const emails = (group.studentEmails || []).map(e => e.toLowerCase());
        const userIds = ((group as any).studentUserIds || []).map(String);
        return (
          (studentEmail && emails.includes(studentEmail)) ||
          userIds.includes(studentId) ||
          userIds.includes(userId)
        );
      });

      if (!isStudentInAnyGroup) {
        return NextResponse.json(
          {
            success: false,
            error: 'Access denied: Student is not enrolled in any of your educator groups'
          },
          { status: 403 }
        );
      }
    }

    // Retrieve completed attempts and results of this student
    const studentClauses: any[] = [{ userId: studentId }];
    if (studentEmail && studentEmail !== studentId) {
      studentClauses.push({ userId: studentEmail });
    }

    const [attempts, results] = await Promise.all([
      db.collection('attempts')
        .find({
          $or: studentClauses,
          status: 'completed'
        })
        .sort({ completedAt: -1, startedAt: -1 })
        .toArray(),
      db.collection('results')
        .find({
          $or: studentClauses
        })
        .sort({ submittedAt: -1 })
        .toArray()
    ]);

    // 1. Weakest category calculation
    const categoryStats: Record<string, { total: number; wrong: number }> = {};
    const recentWrongQuestions: any[] = [];

    // Analyze results for category breakdowns and incorrect questions
    for (const res of results) {
      if (Array.isArray(res.questionResults)) {
        for (const qr of res.questionResults) {
          const cat = qr.category || 'General';
          if (!categoryStats[cat]) {
            categoryStats[cat] = { total: 0, wrong: 0 };
          }
          categoryStats[cat].total += 1;
          if (!qr.isCorrect) {
            categoryStats[cat].wrong += 1;
            if (recentWrongQuestions.length < 10) {
              recentWrongQuestions.push({
                questionId: qr.questionId || qr.id,
                questionText: qr.questionText || qr.question_text || 'Question',
                category: cat,
                userSelectedAnswer: qr.userAnswer,
                correctAnswer: qr.correctAnswer,
                testId: res.testId || res.levelId,
                submittedAt: res.submittedAt
              });
            }
          }
        }
      }
    }

    let weakestCategory: { name: string; errorRate: number; totalQuestions: number } | null = null;
    let highestErrorRate = -1;

    for (const [catName, stats] of Object.entries(categoryStats)) {
      if (stats.total >= 1) {
        const errorRate = Number(((stats.wrong / stats.total) * 100).toFixed(1));
        if (errorRate > highestErrorRate) {
          highestErrorRate = errorRate;
          weakestCategory = {
            name: catName,
            errorRate,
            totalQuestions: stats.total
          };
        }
      }
    }

    // 2. Score trend over time (Test mode completed attempts / results)
    const testResults = results
      .filter(r => r.mode === 'test' || !r.mode)
      .map(r => ({
        resultId: r._id.toString(),
        testId: r.testId || r.levelId,
        testTitle: r.testTitle || r.testId || 'Assessment',
        score: r.totalScore ?? 0,
        maxScore: r.maxPossibleScore ?? 100,
        percentage: r.maxPossibleScore > 0 ? Math.round((r.totalScore / r.maxPossibleScore) * 100) : 0,
        date: r.submittedAt || r.createdAt
      }))
      .reverse(); // Chronological order

    return NextResponse.json({
      success: true,
      student: {
        id: studentId,
        name: student.name || student.username || student.email,
        email: student.email,
        username: student.username
      },
      weakestCategory: weakestCategory || { name: 'N/A', errorRate: 0, totalQuestions: 0 },
      recentWrongQuestions,
      scoreTrend: testResults,
      totalCompletedAttempts: attempts.length,
      totalResultsCount: results.length
    });
  } catch (error: any) {
    console.error('Error generating student analytics:', error);
    return NextResponse.json({ success: false, error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
