// lib/repository/stats/test-item-stats.ts — Detailed statistics for a specific test assessment
import { ObjectId } from 'mongodb';
import { connectToDatabase } from '../db';
import { TestDetailedStats, TestSubmissionSummary } from '../index';

export async function querySingleTestStats(
  levelIdentifiers: string | string[],
  passingThreshold: number = 70
): Promise<TestDetailedStats> {
  const { db } = await connectToDatabase();

  const ids = (Array.isArray(levelIdentifiers) ? levelIdentifiers : [levelIdentifiers])
    .map(id => id ? String(id).trim() : '')
    .filter(Boolean);

  if (ids.length === 0) {
    return {
      totalAttempts: 0,
      distinctStudents: 0,
      passCount: 0,
      failCount: 0,
      passRate: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      medianScore: 0,
      modes: { test: 0, train: 0 },
      scoreDistribution: [
        { label: 'Mastery', range: '85 - 100%', count: 0, percentage: 0, color: 'bg-emerald-500' },
        { label: 'Proficient', range: '70 - 84%', count: 0, percentage: 0, color: 'bg-indigo-500' },
        { label: 'Developing', range: '50 - 69%', count: 0, percentage: 0, color: 'bg-amber-500' },
        { label: 'Needs Review', range: '< 50%', count: 0, percentage: 0, color: 'bg-rose-500' },
      ],
      recentSubmissions: []
    };
  }

  const rawResults = await db.collection('results')
    .find({ levelId: { $in: ids } })
    .sort({ submittedAt: -1, _id: -1 })
    .toArray();

  const totalAttempts = rawResults.length;

  if (totalAttempts === 0) {
    return {
      totalAttempts: 0,
      distinctStudents: 0,
      passCount: 0,
      failCount: 0,
      passRate: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      medianScore: 0,
      modes: { test: 0, train: 0 },
      scoreDistribution: [
        { label: 'Mastery', range: '85 - 100%', count: 0, percentage: 0, color: 'bg-emerald-500' },
        { label: 'Proficient', range: '70 - 84%', count: 0, percentage: 0, color: 'bg-indigo-500' },
        { label: 'Developing', range: '50 - 69%', count: 0, percentage: 0, color: 'bg-amber-500' },
        { label: 'Needs Review', range: '< 50%', count: 0, percentage: 0, color: 'bg-rose-500' },
      ],
      recentSubmissions: []
    };
  }

  // Lookup user details for recent submissions
  const userIds = Array.from(new Set(rawResults.map(r => r.userId).filter(Boolean)));
  const userDocs = userIds.length > 0
    ? await db.collection('users').find({
        $or: [
          { id: { $in: userIds } },
          { email: { $in: userIds } },
          ...userIds.filter(id => ObjectId.isValid(id) && id.length === 24).map(id => ({ _id: new ObjectId(id) }))
        ]
      }).toArray()
    : [];

  const userMap = new Map<string, { name?: string; email?: string; username?: string }>();
  for (const u of userDocs) {
    const data = {
      name: u.displayName || u.name,
      email: u.email,
      username: u.username
    };
    if (u.id) userMap.set(u.id, data);
    if (u.email) userMap.set(u.email, data);
    if (u._id) userMap.set(u._id.toString(), data);
  }

  const distinctStudentsSet = new Set<string>();
  let passCount = 0;
  let failCount = 0;
  let totalScoreSum = 0;
  let testModeCount = 0;
  let trainModeCount = 0;

  let dist85to100 = 0;
  let dist70to84 = 0;
  let dist50to69 = 0;
  let distUnder50 = 0;

  const percentages: number[] = [];

  for (const r of rawResults) {
    if (r.userId) distinctStudentsSet.add(r.userId.toString());

    const totalScore = Number(r.totalScore) || 0;
    const maxPossibleScore = Number(r.maxPossibleScore) || 0;
    const pct = maxPossibleScore > 0
      ? Math.round((totalScore / maxPossibleScore) * 100)
      : (typeof r.percentage === 'number' ? Math.round(r.percentage) : 0);

    percentages.push(pct);
    totalScoreSum += pct;

    if (pct >= passingThreshold) {
      passCount++;
    } else {
      failCount++;
    }

    const mode = (r.mode || 'test').toLowerCase();
    if (mode === 'train') {
      trainModeCount++;
    } else {
      testModeCount++;
    }

    if (pct >= 85) {
      dist85to100++;
    } else if (pct >= 70) {
      dist70to84++;
    } else if (pct >= 50) {
      dist50to69++;
    } else {
      distUnder50++;
    }
  }

  const sortedPercentages = [...percentages].sort((a, b) => a - b);
  const highestScore = sortedPercentages[sortedPercentages.length - 1] ?? 0;
  const lowestScore = sortedPercentages[0] ?? 0;
  const mid = Math.floor(sortedPercentages.length / 2);
  const medianScore = sortedPercentages.length % 2 !== 0
    ? sortedPercentages[mid]
    : Math.round((sortedPercentages[mid - 1] + sortedPercentages[mid]) / 2);

  const averageScore = Math.round(totalScoreSum / totalAttempts);
  const passRate = Math.round((passCount / totalAttempts) * 100);

  const recentSubmissions: TestSubmissionSummary[] = rawResults.slice(0, 15).map(r => {
    const uInfo = userMap.get(r.userId) || {};
    const totalScore = Number(r.totalScore) || 0;
    const maxPossibleScore = Number(r.maxPossibleScore) || 0;
    const pct = maxPossibleScore > 0
      ? Math.round((totalScore / maxPossibleScore) * 100)
      : (typeof r.percentage === 'number' ? Math.round(r.percentage) : 0);

    return {
      id: r._id.toString(),
      userId: r.userId,
      userName: uInfo.name,
      userEmail: uInfo.email || (typeof r.userId === 'string' && r.userId.includes('@') ? r.userId : undefined),
      userUsername: uInfo.username,
      score: totalScore,
      maxScore: maxPossibleScore,
      percentage: pct,
      isPassed: pct >= passingThreshold,
      mode: r.mode || 'test',
      submittedAt: r.submittedAt || (r._id?.getTimestamp ? r._id.getTimestamp() : new Date())
    };
  });

  const scoreDistribution = [
    {
      label: 'Mastery',
      range: '85 - 100%',
      count: dist85to100,
      percentage: Math.round((dist85to100 / totalAttempts) * 100),
      color: 'bg-emerald-500'
    },
    {
      label: 'Proficient',
      range: '70 - 84%',
      count: dist70to84,
      percentage: Math.round((dist70to84 / totalAttempts) * 100),
      color: 'bg-indigo-500'
    },
    {
      label: 'Developing',
      range: '50 - 69%',
      count: dist50to69,
      percentage: Math.round((dist50to69 / totalAttempts) * 100),
      color: 'bg-amber-500'
    },
    {
      label: 'Needs Review',
      range: '< 50%',
      count: distUnder50,
      percentage: Math.round((distUnder50 / totalAttempts) * 100),
      color: 'bg-rose-500'
    }
  ];

  return {
    totalAttempts,
    distinctStudents: distinctStudentsSet.size,
    passCount,
    failCount,
    passRate,
    averageScore,
    highestScore,
    lowestScore,
    medianScore,
    modes: {
      test: testModeCount,
      train: trainModeCount
    },
    scoreDistribution,
    recentSubmissions
  };
}
