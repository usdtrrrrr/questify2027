// app/admin/page.tsx — Administrative overview dashboard page with platform metrics and activity feed
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { statsRepo } from '@/lib/repository/stats-repository';
import { redirect } from 'next/navigation';
import { AdminMetricCards } from '@/components/admin/AdminMetricCards';
import { AdminUserRolesChart } from '@/components/admin/AdminUserRolesChart';
import { AdminSystemHealthCard } from '@/components/admin/AdminSystemHealthCard';
import { AdminRecentSubmissionsTable } from '@/components/admin/AdminRecentSubmissionsTable';
import { AdminActivityFeed } from '@/components/admin/AdminActivityFeed';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') {
    redirect('/');
  }

  const {
    metrics,
    userRoles,
    recentSubmissions,
    activityEvents
  } = await statsRepo.getAdminDashboardData();

  return (
    <div className="space-y-6">
      {/* 5-Column Responsive Metric Cards with Clickable Navigation & Trend Badges */}
      <AdminMetricCards
        totalUsers={metrics.totalUsers}
        totalTests={metrics.totalTests}
        totalQuestions={metrics.totalQuestions}
        totalSubmissions={metrics.totalSubmissions}
        avgScore={metrics.avgScore}
        passRate={metrics.passRate}
      />

      {/* Balanced 2-Column Dashboard Grid: 4 cols Left / 8 cols Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (4 cols): User Roles Visual Breakdown & System Health */}
        <div className="lg:col-span-4 space-y-6">
          <AdminUserRolesChart
            totalUsers={userRoles.totalUsers}
            adminCount={userRoles.adminCount}
            educatorCount={userRoles.educatorCount}
            userCount={userRoles.userCount}
            adminPct={userRoles.adminPct}
            educatorPct={userRoles.educatorPct}
            userPct={userRoles.userPct}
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
