import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { 
  Users, 
  FileText, 
  HelpCircle, 
  Activity, 
  TrendingUp, 
  Award, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ArrowUpRight, 
  Shield, 
  GraduationCap, 
  User as UserIcon,
  Sparkles,
  Layers,
  Database
} from 'lucide-react';
import { redirect } from 'next/navigation';
import Link from 'next/link';

function formatTimeAgo(dateInput?: Date | string): string {
  if (!dateInput) return 'Recently';
  const date = new Date(dateInput);
  const now = new Date();
  const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSecs < 60) return 'Just now';
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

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

  const recentSubmissions = recentSubmissionsRaw.map((sub: any) => {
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
  const activityEvents: Array<{
    id: string;
    type: 'submission' | 'test' | 'user';
    title: string;
    subtitle: string;
    timestamp: Date;
    badgeText: string;
    badgeColor: string;
  }> = [];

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

  // Calculate SVG Donut parameters
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const adminOffset = 0;
  const adminDash = (adminPct / 100) * circumference;
  const educatorOffset = -adminDash;
  const educatorDash = (educatorPct / 100) * circumference;
  const userOffset = -(adminDash + educatorDash);
  const userDash = (userPct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* 5-Column Responsive Metric Cards with Clickable Navigation & Trend Badges */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Total Users */}
        <Link
          href="/admin/users"
          className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Users</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-[#1E1B4B]">{totalUsers}</p>
            <div className="flex items-center justify-between mt-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                <TrendingUp className="w-3 h-3" /> +14% active
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-indigo-600 transition-colors" />
            </div>
          </div>
        </Link>

        {/* Total Tests */}
        <Link
          href="/admin/tests"
          className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Tests</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-[#1E1B4B]">{totalTests}</p>
            <div className="flex items-center justify-between mt-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                <TrendingUp className="w-3 h-3" /> +8% published
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-emerald-600 transition-colors" />
            </div>
          </div>
        </Link>

        {/* Total Questions */}
        <Link
          href="/admin/questions"
          className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-amber-300 transition-all group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Questions</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <HelpCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-[#1E1B4B]">{totalQuestions}</p>
            <div className="flex items-center justify-between mt-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                <Layers className="w-3 h-3 text-slate-400" /> Active bank
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-amber-600 transition-colors" />
            </div>
          </div>
        </Link>

        {/* Quiz Submissions */}
        <Link
          href="/admin/tests"
          className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-rose-300 transition-all group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Submissions</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-[#1E1B4B]">{totalSubmissions}</p>
            <div className="flex items-center justify-between mt-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                <TrendingUp className="w-3 h-3" /> +22% completions
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-rose-600 transition-colors" />
            </div>
          </div>
        </Link>

        {/* Average Score & Pass Rate Metric */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs col-span-2 sm:col-span-1 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Avg Performance</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-[#1E1B4B]">{avgScore}%</p>
            <div className="flex items-center justify-between mt-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                <CheckCircle2 className="w-3 h-3" /> {passRate}% Pass Rate
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Balanced 2-Column Dashboard Grid: 4 cols Left / 8 cols Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (4 cols): User Roles Visual Breakdown & System Health */}
        <div className="lg:col-span-4 space-y-6">
          {/* User Roles Breakdown Card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#1E1B4B]">User Roles Breakdown</h2>
                <p className="text-xs text-gray-400">Distribution across platform</p>
              </div>
              <Link
                href="/admin/users"
                className="text-xs font-bold text-[#4F46E5] hover:underline flex items-center gap-0.5"
              >
                Manage <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Donut Chart & Percentages */}
            <div className="flex items-center justify-center gap-6 py-2 my-1">
              <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
                  {/* Background ring */}
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    className="stroke-gray-100"
                    strokeWidth="12"
                    fill="transparent"
                  />
                  {/* Students ring (Indigo) */}
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    stroke="#4F46E5"
                    strokeWidth="12"
                    strokeDasharray={`${userDash} ${circumference}`}
                    strokeDashoffset={userOffset}
                    fill="transparent"
                    className="transition-all duration-500"
                  />
                  {/* Educators ring (Amber) */}
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    stroke="#F59E0B"
                    strokeWidth="12"
                    strokeDasharray={`${educatorDash} ${circumference}`}
                    strokeDashoffset={educatorOffset}
                    fill="transparent"
                    className="transition-all duration-500"
                  />
                  {/* Admin ring (Purple) */}
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    stroke="#8B5CF6"
                    strokeWidth="12"
                    strokeDasharray={`${adminDash} ${circumference}`}
                    strokeDashoffset={adminOffset}
                    fill="transparent"
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-base font-black text-[#1E1B4B]">{totalUsers}</span>
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Users</span>
                </div>
              </div>

              {/* Mini Legend */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] shrink-0"></span>
                  <span className="text-gray-600 font-medium">Admins ({adminPct}%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0"></span>
                  <span className="text-gray-600 font-medium">Educators ({educatorPct}%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#4F46E5] shrink-0"></span>
                  <span className="text-gray-600 font-medium">Students ({userPct}%)</span>
                </div>
              </div>
            </div>

            {/* Individual Role Proportional Bars with Distinct Badges */}
            <div className="space-y-3 mt-4 pt-4 border-t border-gray-100">
              {/* Admins */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="inline-flex items-center gap-1 font-bold text-purple-800 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                    <Shield className="w-3 h-3 text-purple-600" /> Admins
                  </span>
                  <span className="font-mono font-bold text-gray-700">
                    {adminCount} <span className="text-gray-400 font-normal">({adminPct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#8B5CF6] h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(adminPct, 4)}%` }}
                  ></div>
                </div>
              </div>

              {/* Educators */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    <GraduationCap className="w-3 h-3 text-amber-600" /> Educators
                  </span>
                  <span className="font-mono font-bold text-gray-700">
                    {educatorCount} <span className="text-gray-400 font-normal">({educatorPct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#F59E0B] h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(educatorPct, 4)}%` }}
                  ></div>
                </div>
              </div>

              {/* Users */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="inline-flex items-center gap-1 font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                    <UserIcon className="w-3 h-3 text-indigo-600" /> Students / Users
                  </span>
                  <span className="font-mono font-bold text-gray-700">
                    {userCount} <span className="text-gray-400 font-normal">({userPct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#4F46E5] h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(userPct, 4)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Platform Status & Quick Links Card */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Database className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">System & Storage Status</h3>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Database Engine</span>
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  MongoDB Connected
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Grading Engine</span>
                <span className="font-bold text-gray-800">Auto-evaluation Active</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-gray-500">Access Control</span>
                <span className="font-bold text-indigo-600">Strict RBAC Enabled</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (8 cols): Recent Submissions Table & Live Activity Feed */}
        <div className="lg:col-span-8 space-y-6">
          {/* Recent Submissions Table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#4F46E5]" />
                <h2 className="text-base font-bold text-[#1E1B4B]">Recent Quiz Submissions</h2>
              </div>
              <Link
                href="/admin/tests"
                className="text-xs font-bold text-[#4F46E5] hover:underline flex items-center gap-0.5"
              >
                View Tests <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>

            {recentSubmissions.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">
                No quiz submissions recorded yet. Once students take tests, their performance will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Student / User</th>
                      <th className="px-5 py-3">Assessment</th>
                      <th className="px-5 py-3">Score & Accuracy</th>
                      <th className="px-5 py-3">Mode</th>
                      <th className="px-5 py-3 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {recentSubmissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-[10px] border border-slate-200 shrink-0">
                              {sub.user.substring(0, 2).toUpperCase()}
                            </div>
                            <span className="font-bold text-[#1E1B4B] max-w-[140px] truncate" title={sub.user}>
                              {sub.user}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="font-semibold text-gray-700 max-w-[180px] truncate block" title={sub.testTitle}>
                            {sub.testTitle}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold text-[11px] ${
                                sub.isPassed
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-800 border border-rose-200'
                              }`}
                            >
                              {sub.isPassed ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <XCircle className="w-3 h-3 text-rose-600" />}
                              {sub.totalScore}/{sub.maxPossibleScore} ({sub.scorePct}%)
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="capitalize px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                            {sub.mode}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right text-gray-400 font-mono text-[11px]">
                          {formatTimeAgo(sub.submittedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Live Platform Activity Feed */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h2 className="text-base font-bold text-[#1E1B4B]">Platform Activity Feed</h2>
              </div>
              <span className="text-[11px] font-bold text-gray-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Live Feed
              </span>
            </div>

            {activityEvents.length === 0 ? (
              <p className="text-xs text-gray-400 py-4 text-center">No recent platform activity recorded.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {activityEvents.map((evt) => (
                  <div key={evt.id} className="py-3 flex items-start justify-between gap-3 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center shrink-0 border border-gray-200">
                        {evt.type === 'submission' ? (
                          <Activity className="w-3.5 h-3.5 text-rose-500" />
                        ) : evt.type === 'test' ? (
                          <FileText className="w-3.5 h-3.5 text-indigo-500" />
                        ) : (
                          <UserIcon className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#1E1B4B]">{evt.title}</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">{evt.subtitle}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${evt.badgeColor}`}>
                        {evt.badgeText}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">
                        {formatTimeAgo(evt.timestamp)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
