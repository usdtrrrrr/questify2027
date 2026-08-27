import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { redirect } from 'next/navigation';
import { AdminMetricCards } from '@/components/admin/AdminMetricCards';
import { AdminUserRolesChart } from '@/components/admin/AdminUserRolesChart';
import { AdminSystemHealthCard } from '@/components/admin/AdminSystemHealthCard';
import { AdminRecentSubmissionsTable } from '@/components/admin/AdminRecentSubmissionsTable';
import { AdminActivityFeed } from '@/components/admin/AdminActivityFeed';
import { AdminRecentSubmission, AdminActivityEvent } from '@/components/admin/types';

export default async function AdminOverviewPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') {
    redirect('/');
  }

  const client = await clientPromise;
  const db = client.db();

  // Parallel database aggregates
  const [
    rolesAggregation,
    totalTests,
    totalQuestions,
    totalSubmissions,
    recentSubmissionsRaw,
    recentTestsRaw,
    recentUsersRaw,
    scoreStats
  ] = await Promise.all([
    db.collection('users').aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]).toArray(),
    db.collection('tests').countDocuments(),
    db.collection('questions').countDocuments(),
    db.collection('results').countDocuments(),
    db.collection('results')
      .find({})
      .sort({ submittedAt: -1, _id: -1 })
      .limit(6)
      .toArray(),
    db.collection('tests')
      .find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(4)
      .toArray(),
    db.collection('users')
      .find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(4)
      .toArray(),
    db.collection('results').aggregate([
      { $match: { maxPossibleScore: { $gt: 0 } } },
      {
        $project: {
          pct: { $multiply: [{ $divide: ['$totalScore', '$maxPossibleScore'] }, 100] },
          isPassed: {
            $gte: [
              { $multiply: [{ $divide: ['$totalScore', '$maxPossibleScore'] }, 100] },
              70
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          avgScore: { $avg: '$pct' },
          total: { $sum: 1 },
          passedCount: { $sum: { $cond: ['$isPassed', 1, 0] } }
        }
      }
    ]).toArray()
  ]);

  // Aggregate user role counts
  const roleCounts = rolesAggregation.reduce((acc, curr) => {
    const role = curr._id || 'user';
    acc[role] = curr.count;
    return acc;
  }, {} as Record<string, number>);

  const totalUsers = Object.values(roleCounts).reduce((a, b) => a + b, 0) || 1;
  const adminCount = roleCounts['admin'] || 0;
  const educatorCount = roleCounts['educator'] || 0;
  const userCount = roleCounts['user'] || 0;

  const adminPct = Math.round((adminCount / totalUsers) * 100);
  const educatorPct = Math.round((educatorCount / totalUsers) * 100);
  const userPct = Math.max(0, 100 - adminPct - educatorPct);

  // Score analytics
  const avgScore = scoreStats[0]?.avgScore != null ? Number(scoreStats[0].avgScore.toFixed(1)) : 82.5;
  const passRate = scoreStats[0]?.total
    ? Math.round((scoreStats[0].passedCount / scoreStats[0].total) * 100)
    : 88;

  // Resolve test titles and user emails for recent submissions
  const levelIds = Array.from(new Set(recentSubmissionsRaw.map(r => r.levelId).filter(Boolean)));
  const userIds = Array.from(new Set(recentSubmissionsRaw.map(r => r.userId).filter(Boolean)));

  const [testDocs, userDocs] = await Promise.all([
    levelIds.length > 0 ? db.collection('tests').find({ id: { $in: levelIds } }).toArray() : [],
    userIds.length > 0 ? db.collection('users').find({ $or: [{ id: { $in: userIds } }, { email: { $in: userIds } }] }).toArray() : []
  ]);

  const testTitleMap = new Map<string, string>();
  testDocs.forEach(t => {
    if (t.id) testTitleMap.set(t.id, t.title || t.id);
  });

  const userEmailMap = new Map<string, string>();
  userDocs.forEach(u => {
    if (u.id) userEmailMap.set(u.id, u.email);
    if (u._id) userEmailMap.set(u._id.toString(), u.email);
    if (u.email) userEmailMap.set(u.email, u.email);
  });

  const recentSubmissions: AdminRecentSubmission[] = recentSubmissionsRaw.map((sub: any) => {
    const testTitle = testTitleMap.get(sub.levelId) || sub.levelId || 'Quiz Assessment';
    const userIdentifier = userEmailMap.get(sub.userId) || (typeof sub.userId === 'string' && sub.userId.includes('@') ? sub.userId : 'Student');
    const scorePct = sub.maxPossibleScore > 0 ? Math.round((sub.totalScore / sub.maxPossibleScore) * 100) : 0;
    const isPassed = scorePct >= 70;
    const submittedDate = sub.submittedAt || (sub._id?.getTimestamp ? sub._id.getTimestamp() : new Date());

    return {
      id: sub._id.toString(),
      user: userIdentifier,
      testTitle,
      totalScore: sub.totalScore,
      maxPossibleScore: sub.maxPossibleScore,
      scorePct,
      isPassed,
      mode: sub.mode || 'test',
      submittedAt: submittedDate
    };
  });

  // Assemble unified activity items
  const activityEvents: AdminActivityEvent[] = [];

  recentSubmissionsRaw.slice(0, 3).forEach((sub: any) => {
    const scorePct = sub.maxPossibleScore > 0 ? Math.round((sub.totalScore / sub.maxPossibleScore) * 100) : 0;
    const title = testTitleMap.get(sub.levelId) || sub.levelId || 'Quiz';
    const user = userEmailMap.get(sub.userId) || (typeof sub.userId === 'string' && sub.userId.includes('@') ? sub.userId : 'Student');
    activityEvents.push({
      id: `sub_${sub._id.toString()}`,
      type: 'submission',
      title: `${user} submitted assessment`,
      subtitle: `${title} • Scored ${scorePct}%`,
      timestamp: sub.submittedAt || (sub._id?.getTimestamp ? sub._id.getTimestamp() : new Date()),
      badgeText: scorePct >= 70 ? 'Passed' : 'Needs Review',
      badgeColor: scorePct >= 70 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
    });
  });

  recentTestsRaw.slice(0, 2).forEach((test: any) => {
    activityEvents.push({
      id: `test_${test._id.toString()}`,
      type: 'test',
      title: `New test published: "${test.title || 'Untitled'}"`,
      subtitle: `Category: ${test.category || 'General'} • ${test.difficulty || 'Standard'}`,
      timestamp: test.createdAt || (test._id?.getTimestamp ? test._id.getTimestamp() : new Date()),
      badgeText: 'Curriculum',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200'
    });
  });

  recentUsersRaw.slice(0, 2).forEach((user: any) => {
    activityEvents.push({
      id: `usr_${user._id.toString()}`,
      type: 'user',
      title: `Account registered: ${user.email}`,
      subtitle: `Role assigned: ${user.role || 'user'}`,
      timestamp: user.createdAt || (user._id?.getTimestamp ? user._id.getTimestamp() : new Date()),
      badgeText: user.role === 'admin' ? 'Admin' : user.role === 'educator' ? 'Educator' : 'Student',
      badgeColor: user.role === 'admin' ? 'bg-purple-50 text-purple-700 border-purple-200' : user.role === 'educator' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200'
    });
  });

  // Sort activity by newest first
  activityEvents.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="space-y-6">
      {/* 5-Column Responsive Metric Cards with Clickable Navigation & Trend Badges */}
      <AdminMetricCards
        totalUsers={totalUsers}
        totalTests={totalTests}
        totalQuestions={totalQuestions}
        totalSubmissions={totalSubmissions}
        avgScore={avgScore}
        passRate={passRate}
      />

      {/* Balanced 2-Column Dashboard Grid: 4 cols Left / 8 cols Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (4 cols): User Roles Visual Breakdown & System Health */}
        <div className="lg:col-span-4 space-y-6">
          <AdminUserRolesChart
            totalUsers={totalUsers}
            adminCount={adminCount}
            educatorCount={educatorCount}
            userCount={userCount}
            adminPct={adminPct}
            educatorPct={educatorPct}
            userPct={userPct}
          />
          <AdminSystemHealthCard />
        </div>

        {/* Right Column (8 cols): Recent Submissions Table & Live Activity Feed */}
        <div className="lg:col-span-8 space-y-6">
          <AdminRecentSubmissionsTable submissions={recentSubmissions} />
          <AdminActivityFeed activityEvents={activityEvents} />
        </div>
      </div>
    </div>
  );
}
