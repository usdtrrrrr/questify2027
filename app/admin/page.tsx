/**
 * AdminOverviewPage Component
 *
 * Primary dashboard view for platform administrators, aggregating
 * system KPIs, demographic distributions, health telemetry, and recent submissions.
 *
 * Props: None (Next.js server page component).
 *
 * Render Logic:
 * - Validates administrator privileges with NextAuth session.
 * - Queries data from statsRepo.getAdminDashboardData().
 * - Renders High-Contrast Monolith grid with StatCard metrics, RecentHistory,
 *   role breakdown, system telemetry, and audit logs.
 */

import React from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { statsRepo } from '@/lib/repository/stats-repository';
import { redirect } from 'next/navigation';
import { AdminMetricCards } from '@/components/admin/AdminMetricCards';
import { AdminUserRolesChart } from '@/components/admin/AdminUserRolesChart';
import { AdminSystemHealthCard } from '@/components/admin/AdminSystemHealthCard';
import { RecentHistory } from '@/components/admin/RecentHistory';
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
      {/* High-Contrast Monolith 5-Column Metrics */}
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

        {/* Right Column (8 cols): Recent Submissions & Activity Audit Feed */}
        <div className="lg:col-span-8 space-y-6">
          <RecentHistory submissions={recentSubmissions} />
          <AdminActivityFeed activityEvents={activityEvents} />
        </div>
      </div>
    </div>
  );
}
