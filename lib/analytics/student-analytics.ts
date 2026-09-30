// lib/analytics/student-analytics.ts — Aggregate student performance, weakest categories, recent errors, and score trend
import { connectToDatabase } from '@/lib/repository/db';
import { userRepo, testRepo, questionBankRepo } from '@/lib/repository';

export interface StudentAnalyticsData {
  userId: string;
  studentName: string;
  studentEmail: string;
  totalCompletedTests: number;
  averageScore: number;
  weakestCategories: Array<{
    category: string;
    wrongCount: number;
    totalAnswered: number;
    errorRate: number; // 0 to 100
  }>;
  recentErrors: Array<{
    attemptId: string;
    testId: string;
    testTitle: string;
    questionId: string;
    questionText: string;
    category: string;
    selectedAnswer: unknown;
    correctAnswer?: unknown;
    submittedAt: string | Date;
  }>;
  scoreTrend: Array<{
    attemptId: string;
    testId: string;
    testTitle: string;
    score: number;
    maxScore: number;
    percentage: number;
    submittedAt: string | Date;
  }>;
}

export async function getStudentAnalytics(userId: string): Promise<StudentAnalyticsData | null> {
  const { db } = await connectToDatabase();

  const user = await userRepo.getUserById(userId);
  const studentEmail = user?.email || '';
  const studentName = user?.displayName || user?.username || studentEmail || 'Student';

  const userClauses: any[] = [{ userId }];
  if (studentEmail && studentEmail !== userId) {
    userClauses.push({ userId: studentEmail });
  }

  // Completed Test attempts by this student
  const attempts = await db.collection('attempts')
    .find({
      $or: userClauses,
      status: { $in: ['completed', 'graded'] },
      mode: 'test'
    })
    .sort({ completedAt: 1, submittedAt: 1, createdAt: 1 })
    .toArray();

  const scoreTrend: StudentAnalyticsData['scoreTrend'] = [];
  const categoryStats = new Map<string, { total: number; wrong: number }>();
  const recentErrors: StudentAnalyticsData['recentErrors'] = [];

  let totalScoreSum = 0;
  let totalTestsCount = 0;

  for (const att of attempts) {
    const test = await testRepo.getTestById(att.testId || att.levelId);
    const testTitle = test?.title || att.testId || 'Assessment';

    const score = Number(att.score ?? att.totalScore ?? 0);
    const maxScore = Number(att.maxPossibleScore ?? att.maxScore ?? 100);
    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : score;

    const submittedDate = att.completedAt || att.submittedAt || att.createdAt || new Date();

    scoreTrend.push({
      attemptId: att._id?.toString() || att.attemptId,
      testId: att.testId || att.levelId,
      testTitle,
      score,
      maxScore,
      percentage,
      submittedAt: submittedDate
    });

    totalScoreSum += percentage;
    totalTestsCount += 1;

    // Analyze answers and errors
    const answers = (att.answers || {}) as Record<string, any>;
    const evaluations = (att.evaluations || att.wrongByQuestion || {}) as Record<string, any>;

    // Get questions for this test to map categories
    const questions = await questionBankRepo.getQuestionsForTest(att.testId || att.levelId);
    const qMap = new Map<string, any>(questions.map(q => [q.id, q]));

    for (const [qId, ans] of Object.entries(answers)) {
      const q = qMap.get(qId);
      const cat = q?.category || 'General';

      if (!categoryStats.has(cat)) {
        categoryStats.set(cat, { total: 0, wrong: 0 });
      }
      const catStat = categoryStats.get(cat)!;
      catStat.total += 1;

      let isWrong = false;
      if (evaluations[qId] !== undefined) {
        if (typeof evaluations[qId] === 'boolean') {
          isWrong = evaluations[qId] === false;
        } else if (typeof evaluations[qId] === 'object' && evaluations[qId] !== null) {
          isWrong = evaluations[qId].correct === false;
        }
      } else if (q && q.correct_answer !== undefined) {
        isWrong = JSON.stringify(ans) !== JSON.stringify(q.correct_answer);
      }

      if (isWrong) {
        catStat.wrong += 1;
        recentErrors.push({
          attemptId: att._id?.toString() || att.attemptId,
          testId: att.testId || att.levelId,
          testTitle,
          questionId: qId,
          questionText: q?.question_text || q?.text || 'Question ' + qId,
          category: cat,
          selectedAnswer: ans,
          correctAnswer: q?.correct_answer,
          submittedAt: submittedDate
        });
      }
    }
  }

  // Weakest categories sorted by error rate descending
  const weakestCategories = Array.from(categoryStats.entries())
    .map(([category, stats]) => ({
      category,
      wrongCount: stats.wrong,
      totalAnswered: stats.total,
      errorRate: stats.total > 0 ? Math.round((stats.wrong / stats.total) * 100) : 0
    }))
    .filter(c => c.errorRate > 0)
    .sort((a, b) => b.errorRate - a.errorRate);

  // Sort recent errors by date descending, max 10
  recentErrors.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  return {
    userId,
    studentName,
    studentEmail,
    totalCompletedTests: totalTestsCount,
    averageScore: totalTestsCount > 0 ? Math.round(totalScoreSum / totalTestsCount) : 0,
    weakestCategories,
    recentErrors: recentErrors.slice(0, 10),
    scoreTrend
  };
}
