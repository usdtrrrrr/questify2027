// lib/analytics/question-analytics.ts — Aggregate per-question error rate and top incorrect choices for completed official attempts
import { connectToDatabase } from '@/lib/repository/db';
import { testRepo, questionBankRepo } from '@/lib/repository';
import { normalizeQuestionType } from '@/lib/question-types';

export interface QuestionAnalyticsItem {
  questionId: string;
  questionText: string;
  questionType: string;
  category: string;
  totalAttempts: number;
  wrongCount: number;
  errorRate: number; // 0 to 100
  isHighErrorRate: boolean; // > 70%
  topWrongAnswers: Array<{ answer: string; count: number }>;
}

export async function getTestQuestionAnalytics(testId: string): Promise<{
  testId: string;
  testTitle: string;
  totalCompletedOfficialAttempts: number;
  questions: QuestionAnalyticsItem[];
}> {
  const { db } = await connectToDatabase();

  const test = await testRepo.getTestById(testId);
  const testTitle = test?.title || testId;

  // Retrieve all questions for this test
  const testQuestions = await questionBankRepo.getQuestionsForTest(testId);

  // Find all completed and official attempts for this test
  const attempts = await db.collection('attempts').find({
    status: { $in: ['completed', 'graded'] },
    $and: [
      { $or: [{ testId }, { levelId: testId }] },
      {
        $or: [
          { isOfficial: true },
          { isOfficial: { $exists: false } },
          { mode: 'test' }
        ]
      }
    ]
  }).toArray();

  const totalAttemptsCount = attempts.length;

  // Per-question aggregation
  const questionMap = new Map<string, {
    question: any;
    totalAnswered: number;
    wrongCount: number;
    wrongAnswersDist: Map<string, number>;
  }>();

  for (const q of testQuestions) {
    questionMap.set(q.id, {
      question: q,
      totalAnswered: 0,
      wrongCount: 0,
      wrongAnswersDist: new Map()
    });
  }

  for (const att of attempts) {
    const answers = (att.answers || {}) as Record<string, any>;
    const evaluations = (att.evaluations || att.wrongByQuestion || {}) as Record<string, any>;

    for (const [qId, ans] of Object.entries(answers)) {
      let tracker = questionMap.get(qId);
      if (!tracker) {
        // Fallback search
        const found = testQuestions.find(tq => tq.id === qId || (tq as any)._id?.toString() === qId);
        if (found) {
          tracker = {
            question: found,
            totalAnswered: 0,
            wrongCount: 0,
            wrongAnswersDist: new Map()
          };
          questionMap.set(found.id, tracker);
        }
      }

      if (tracker) {
        tracker.totalAnswered += 1;

        // Check if wrong
        let isWrong = false;
        if (evaluations[qId] !== undefined) {
          if (typeof evaluations[qId] === 'boolean') {
            isWrong = evaluations[qId] === false;
          } else if (typeof evaluations[qId] === 'object' && evaluations[qId] !== null) {
            isWrong = evaluations[qId].correct === false;
          }
        } else if (tracker.question.correct_answer !== undefined) {
          const expected = tracker.question.correct_answer;
          isWrong = JSON.stringify(ans) !== JSON.stringify(expected);
        }

        if (isWrong) {
          tracker.wrongCount += 1;
          const qType = normalizeQuestionType(tracker.question.question_type);
          if (qType === 'single_choice' || qType === 'multiple_choice') {
            const ansStr = Array.isArray(ans) ? ans.join(', ') : String(ans || '').trim();
            if (ansStr) {
              tracker.wrongAnswersDist.set(ansStr, (tracker.wrongAnswersDist.get(ansStr) || 0) + 1);
            }
          }
        }
      }
    }
  }

  const resultItems: QuestionAnalyticsItem[] = [];

  for (const [qId, tracker] of questionMap.entries()) {
    const totalAns = tracker.totalAnswered || totalAttemptsCount || 1;
    const errorRate = Math.round((tracker.wrongCount / totalAns) * 100);

    const sortedWrong = Array.from(tracker.wrongAnswersDist.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([answer, count]) => ({ answer, count }));

    resultItems.push({
      questionId: qId,
      questionText: tracker.question.question_text || tracker.question.text || 'Question',
      questionType: tracker.question.question_type || 'single_choice',
      category: tracker.question.category || 'General',
      totalAttempts: tracker.totalAnswered,
      wrongCount: tracker.wrongCount,
      errorRate,
      isHighErrorRate: errorRate >= 70,
      topWrongAnswers: sortedWrong
    });
  }

  // Sort descending by errorRate
  resultItems.sort((a, b) => b.errorRate - a.errorRate);

  return {
    testId,
    testTitle,
    totalCompletedOfficialAttempts: totalAttemptsCount,
    questions: resultItems
  };
}
