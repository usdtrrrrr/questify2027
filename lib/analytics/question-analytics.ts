// lib/analytics/question-analytics.ts — Aggregate per-question error rate and top incorrect choices for completed official attempts
import { connectToDatabase } from '@/lib/repository/db';
import { testRepo, questionBankRepo } from '@/lib/repository';
import { normalizeQuestionType, evaluateQuestionAnswer } from '@/lib/question-types';

export interface QuestionAnalyticsItem {
  questionId: string;
  questionText: string;
  questionType: string;
  category: string;
  totalAttempts: number;
  wrongCount: number;
  errorRate: number; // 0 to 100
  isHighErrorRate: boolean; // >= 70%
  topWrongAnswers: Array<{ answer: string; count: number }>;
}

/**
 * Extracts specific incorrect answers/choices/statements for any question type.
 */
export function extractWrongAnswers(question: any, userAns: unknown): string[] {
  if (userAns === undefined || userAns === null) return [];
  const qType = normalizeQuestionType(question.question_type || question.type);

  // 1. Matrix Choice & Multiple True/False: Extract statements answered incorrectly
  if (qType === 'matrix_choice' || qType === 'multiple_true_false') {
    const statements: string[] =
      Array.isArray(question.statements) && question.statements.length > 0
        ? question.statements
        : Array.isArray(question.options)
        ? question.options.map((o: any) => (typeof o === 'string' ? o : o?.text || ''))
        : [];
    const correctList: any[] = Array.isArray(question.correct_answer)
      ? question.correct_answer
      : Array.isArray(question.correctAnswer)
      ? question.correctAnswer
      : [];

    const normalizeVal = (val: unknown): string => {
      if (val === undefined || val === null) return '';
      const s = String(val).trim().toLowerCase();
      if (s === 'true' || s === 'đúng' || s === 'dung' || s === '1' || s === 'yes' || s === 'có') return 'true';
      if (s === 'false' || s === 'sai' || s === '0' || s === 'no' || s === 'không') return 'false';
      return s;
    };

    const wrongStatements: string[] = [];
    statements.forEach((stmt, idx) => {
      let userVal: unknown = undefined;
      if (typeof userAns === 'object' && userAns !== null && !Array.isArray(userAns)) {
        const obj = userAns as Record<string, any>;
        userVal = obj[stmt] ?? obj[stmt.trim()] ?? obj[String(idx)] ?? obj[idx];
      } else if (Array.isArray(userAns)) {
        const foundPipe = userAns.find(
          item => typeof item === 'string' && item.toLowerCase().startsWith(stmt.toLowerCase() + '|')
        );
        if (foundPipe) {
          userVal = String(foundPipe).split('|').slice(1).join('|').trim();
        } else if (idx < userAns.length) {
          userVal = userAns[idx];
        }
      }

      const expectedVal =
        correctList[idx] ??
        (typeof question.correct_answer === 'object' ? question.correct_answer?.[stmt] : undefined);
      const userNorm = normalizeVal(userVal);
      const expNorm = normalizeVal(expectedVal);

      if (userNorm === '' || userNorm !== expNorm) {
        wrongStatements.push(stmt.trim());
      }
    });

    return wrongStatements;
  }

  // 2. Ordering: Return full attempted order sequence (e.g. "Step A → Step B → Step C")
  if (qType === 'ordering') {
    if (Array.isArray(userAns)) {
      const orderStr = userAns.map(v => String(v).trim()).filter(Boolean).join(' → ');
      return orderStr ? [orderStr] : [];
    }
    return typeof userAns === 'string' && userAns.trim() ? [userAns.trim()] : [];
  }

  // 3. Matching: Extract specific mismatched pairs (e.g. "Term → Wrong Definition")
  if (qType === 'matching') {
    const wrongPairs: string[] = [];
    const correctMap = new Map<string, string>();
    const correctPairs = Array.isArray(question.correct_answer)
      ? question.correct_answer
      : Array.isArray(question.matching_pairs)
      ? question.matching_pairs.map((p: any) => `${p.sideA || p.term}|${p.sideB || p.definition}`)
      : [];
    correctPairs.forEach((item: any) => {
      const [term, ...rest] = String(item).split('|');
      if (term) correctMap.set(term.trim().toLowerCase(), rest.join('|').trim().toLowerCase());
    });

    if (Array.isArray(userAns)) {
      userAns.forEach((item: any) => {
        const [term, ...rest] = String(item).split('|');
        const def = rest.join('|').trim();
        if (term && def) {
          const expected = correctMap.get(term.trim().toLowerCase());
          if (expected && expected !== def.toLowerCase()) {
            wrongPairs.push(`${term.trim()} → ${def}`);
          }
        }
      });
    } else if (typeof userAns === 'object' && userAns !== null) {
      Object.entries(userAns as Record<string, any>).forEach(([term, def]) => {
        const expected = correctMap.get(term.trim().toLowerCase());
        const defStr = String(def).trim();
        if (expected && expected !== defStr.toLowerCase()) {
          wrongPairs.push(`${term.trim()} → ${defStr}`);
        }
      });
    }

    if (wrongPairs.length > 0) return wrongPairs;
    const fallback = Array.isArray(userAns) ? userAns.join(', ') : String(userAns || '').trim();
    return fallback ? [fallback] : [];
  }

  // 4. Hotspot: Extract chosen incorrect zone labels
  if (qType === 'hotspot') {
    const zones = Array.isArray(question.zones) ? question.zones : [];
    const correctZoneIds = new Set(
      zones.filter((z: any) => z.isCorrect).map((z: any) => String(z.id).trim().toLowerCase())
    );
    const selectedZoneIds: string[] = Array.isArray(userAns)
      ? userAns.map(String)
      : typeof userAns === 'string' && userAns.trim()
      ? [userAns.trim()]
      : [];

    const wrongLabels: string[] = [];
    selectedZoneIds.forEach(zId => {
      const cleanId = zId.trim().toLowerCase();
      if (!correctZoneIds.has(cleanId)) {
        const matchedZone = zones.find((z: any) => String(z.id).trim().toLowerCase() === cleanId);
        wrongLabels.push(matchedZone?.label || matchedZone?.id || zId);
      }
    });

    if (wrongLabels.length > 0) return wrongLabels;
    return [];
  }

  // 5. Drag & Drop Classification: Extract misplaced items
  if (qType === 'drag_drop_classification') {
    const wrongAssignments: string[] = [];
    const items = Array.isArray(question.classification_items) ? question.classification_items : [];
    const zones = Array.isArray(question.classification_zones) ? question.classification_zones : [];
    if (typeof userAns === 'object' && userAns !== null && !Array.isArray(userAns)) {
      const ansObj = userAns as Record<string, any>;
      items.forEach((item: any) => {
        const assignedZoneId = ansObj[item.id] || ansObj[item.text];
        if (assignedZoneId && assignedZoneId !== item.correct_zone) {
          const zoneObj = zones.find((z: any) => z.id === assignedZoneId);
          wrongAssignments.push(`${item.text} → ${zoneObj?.label || assignedZoneId}`);
        }
      });
    }
    if (wrongAssignments.length > 0) return wrongAssignments;
    return [];
  }

  // 6. Single Choice & Multiple Choice & Standard types
  const ansStr = Array.isArray(userAns) ? userAns.join(', ') : String(userAns || '').trim();
  return ansStr ? [ansStr] : [];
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

  // Find all completed official attempts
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

  // Find results as secondary source if available
  const results = await db.collection('results').find({
    $or: [{ testId }, { levelId: testId }],
    $and: [
      { $or: [{ isOfficial: true }, { isOfficial: { $exists: false } }] },
      { $or: [{ flagged: false }, { flagged: { $exists: false } }] }
    ]
  }).toArray();

  const totalAttemptsCount = Math.max(attempts.length, results.length);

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

  // 1. Process attempts
  for (const att of attempts) {
    const answers = (att.answers || {}) as Record<string, any>;
    const evaluations = (att.evaluations || att.wrongByQuestion || {}) as Record<string, any>;

    for (const [qId, ans] of Object.entries(answers)) {
      let tracker = questionMap.get(qId);
      if (!tracker) {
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

        let isWrong = false;
        if (evaluations[qId] !== undefined) {
          if (typeof evaluations[qId] === 'boolean') {
            isWrong = evaluations[qId] === false;
          } else if (typeof evaluations[qId] === 'object' && evaluations[qId] !== null) {
            isWrong = evaluations[qId].correct === false;
          }
        } else {
          isWrong = !evaluateQuestionAnswer(tracker.question, ans);
        }

        if (isWrong) {
          tracker.wrongCount += 1;
          const wrongs = extractWrongAnswers(tracker.question, ans);
          for (const w of wrongs) {
            if (w) {
              tracker.wrongAnswersDist.set(w, (tracker.wrongAnswersDist.get(w) || 0) + 1);
            }
          }
        }
      }
    }
  }

  // 2. If attempts had no answers for some questions, check results.questionResults
  if (attempts.length === 0 && results.length > 0) {
    for (const res of results) {
      const qResults = (res.questionResults || []) as any[];
      for (const qr of qResults) {
        const qId = qr.questionId || qr.id;
        const tracker = questionMap.get(qId);
        if (tracker) {
          tracker.totalAnswered += 1;
          const userAns = qr.userAnswer ?? qr.submittedAnswer;
          const isWrong = qr.isCorrect === false || (qr.isCorrect === undefined && !evaluateQuestionAnswer(tracker.question, userAns));
          if (isWrong) {
            tracker.wrongCount += 1;
            const wrongs = extractWrongAnswers(tracker.question, userAns);
            for (const w of wrongs) {
              if (w) {
                tracker.wrongAnswersDist.set(w, (tracker.wrongAnswersDist.get(w) || 0) + 1);
              }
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
