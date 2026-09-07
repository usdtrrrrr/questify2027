// lib/repository/stats/educator-stats.ts — Educator-scoped assessment and attempt metrics
import { ObjectId } from 'mongodb';
import { connectToDatabase } from '../db';
import { EducatorStats } from '../index';

export async function queryEducatorStats(userId: string, email?: string): Promise<EducatorStats> {
  const { db } = await connectToDatabase();

  const orClauses: any[] = [];
  if (userId && userId.trim()) {
    const cleanId = userId.trim();
    orClauses.push({ createdBy: cleanId });
    if (ObjectId.isValid(cleanId) && cleanId.length === 24) {
      orClauses.push({ createdBy: new ObjectId(cleanId) });
    }
  }
  if (email && email.trim()) {
    const cleanEmail = email.trim();
    orClauses.push({ createdBy: cleanEmail });
    orClauses.push({ creatorEmail: cleanEmail });
  }

  const testQuery = orClauses.length > 1 ? { $or: orClauses } : (orClauses[0] || { _id: '__none__' });
  const tests = await db.collection('tests').find(testQuery).toArray();

  const totalTestsCreated = tests.length;
  if (totalTestsCreated === 0) {
    return {
      totalTestsCreated: 0,
      totalAttempts: 0,
      distinctStudents: 0,
      averageScore: 0,
      mostAttemptedAssessment: null
    };
  }

  const testIds = new Set<string>();
  const testTitleMap = new Map<string, string>();

  for (const t of tests) {
    const title = t.title || t.id || t._id?.toString() || 'Untitled Assessment';
    if (t.id) {
      testIds.add(t.id);
      testTitleMap.set(t.id, title);
    }
    if (t._id) {
      const strId = t._id.toString();
      testIds.add(strId);
      testTitleMap.set(strId, title);
    }
  }

  const results = await db.collection('results')
    .find({ levelId: { $in: Array.from(testIds) } })
    .toArray();

  const totalAttempts = results.length;
  if (totalAttempts === 0) {
    return {
      totalTestsCreated,
      totalAttempts: 0,
      distinctStudents: 0,
      averageScore: 0,
      mostAttemptedAssessment: null
    };
  }

  const distinctStudentsSet = new Set<string>();
  let totalPercentages = 0;
  const testAttemptCounts: Record<string, number> = {};

  for (const r of results) {
    if (r.userId) {
      distinctStudentsSet.add(r.userId.toString());
    }

    const totalScore = Number(r.totalScore) || 0;
    const maxPossibleScore = Number(r.maxPossibleScore) || 0;
    const percentage = maxPossibleScore > 0
      ? Math.round((totalScore / maxPossibleScore) * 100)
      : (typeof r.percentage === 'number' ? r.percentage : 0);

    totalPercentages += percentage;

    const lid = r.levelId || 'unknown';
    testAttemptCounts[lid] = (testAttemptCounts[lid] || 0) + 1;
  }

  const distinctStudents = distinctStudentsSet.size;
  const averageScore = Math.round(totalPercentages / totalAttempts);

  let mostAttemptedAssessment: { testId: string; title: string; attemptCount: number } | null = null;
  let maxAttempts = 0;

  for (const [levelId, count] of Object.entries(testAttemptCounts)) {
    if (count > maxAttempts) {
      maxAttempts = count;
      mostAttemptedAssessment = {
        testId: levelId,
        title: testTitleMap.get(levelId) || levelId,
        attemptCount: count
      };
    }
  }

  return {
    totalTestsCreated,
    totalAttempts,
    distinctStudents,
    averageScore,
    mostAttemptedAssessment
  };
}
