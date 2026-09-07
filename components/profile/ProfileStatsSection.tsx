'use client';

import Link from 'next/link';
import {
  Trophy,
  CheckCircle2,
  TrendingUp,
  Target,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Users,
  BookOpen,
  BarChart2
} from 'lucide-react';
import type { UserStatsData, EducatorStatsData } from '@/hooks/useProfileData';

interface ProfileStatsSectionProps {
  role: string;
  userStats: UserStatsData | null;
  educatorStats: EducatorStatsData | null;
}

export function ProfileStatsSection({ role, userStats, educatorStats }: ProfileStatsSectionProps) {
  return (
    <>
      {/* Role 'user' Compact Stats Card */}
      {role === 'user' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm mb-6" id="user-stats-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900" id="user-stats-heading">
                  Learning Activity & Performance
                </h2>
                <p className="text-xs text-slate-500">Condensed overview of your assessment attempts</p>
              </div>
            </div>
            <Link
              href="/results/history"
              id="user-stats-view-history-link"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/70 px-3 py-1.5 rounded-xl transition-colors self-start sm:self-auto"
            >
              <span>View Full History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {userStats && userStats.totalAttempts > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="user-stats-grid">
              {/* Total Attempts */}
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-total-attempts">
                <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-700 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">Total Attempts</div>
                  <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-total-attempts-value">
                    {userStats.totalAttempts}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {userStats.passedCount} passed assessments
                  </div>
                </div>
              </div>

              {/* Pass Rate */}
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-pass-rate">
                <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">Pass Rate</div>
                  <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-pass-rate-value">
                    {userStats.passRate}%
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    Target: 75%+ passing score
                  </div>
                </div>
              </div>

              {/* Average Score */}
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-average-score">
                <div className="w-10 h-10 rounded-xl bg-amber-100/70 text-amber-700 flex items-center justify-center flex-shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">Average Score</div>
                  <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-average-score-value">
                    {userStats.averageScore}%
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    Personal Best: {userStats.highestScore}%
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-50/60 border border-slate-200/70 text-center" id="user-stats-empty">
              <Sparkles className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">No Quest Attempts Recorded Yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Start your learning journey by completing interactive quizzes to unlock detailed performance metrics.
              </p>
              <Link
                href="/levels"
                id="user-stats-explore-link"
                className="inline-flex items-center gap-1.5 mt-3.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
              >
                <span>Explore Quests</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Role 'educator' Compact Stats Card */}
      {role === 'educator' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm mb-6" id="educator-stats-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900" id="educator-stats-heading">
                  Educator Teaching Impact & Insights
                </h2>
                <p className="text-xs text-slate-500">
                  Aggregated student engagement across tests authored by you
                </p>
              </div>
            </div>
            <Link
              href="/admin/tests"
              id="educator-stats-manage-tests-link"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-xl transition-colors self-start sm:self-auto"
            >
              <span>Manage Tests</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {educatorStats && educatorStats.totalTestsCreated > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="educator-stats-grid">
              {/* Distinct Students */}
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-distinct-students">
                <div className="w-10 h-10 rounded-xl bg-indigo-100/70 text-indigo-700 flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">Students Reached</div>
                  <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-distinct-students-value">
                    {educatorStats.distinctStudents}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    Across {educatorStats.totalTestsCreated} created test{educatorStats.totalTestsCreated === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              {/* Average Score Across Attempts */}
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-educator-avg-score">
                <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">Student Average Score</div>
                  <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-educator-avg-score-value">
                    {educatorStats.averageScore}%
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    Across {educatorStats.totalAttempts} student attempt{educatorStats.totalAttempts === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              {/* Most Attempted Assessment */}
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-most-attempted">
                <div className="w-10 h-10 rounded-xl bg-amber-100/70 text-amber-700 flex items-center justify-center flex-shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-500">Most-Attempted Test</div>
                  <div className="text-sm font-black text-slate-900 leading-snug mt-0.5 truncate" title={educatorStats.mostAttemptedAssessment?.title || 'None'} id="stat-most-attempted-value">
                    {educatorStats.mostAttemptedAssessment?.title || 'No attempts yet'}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">
                    {educatorStats.mostAttemptedAssessment 
                      ? `${educatorStats.mostAttemptedAssessment.attemptCount} completed submission${educatorStats.mostAttemptedAssessment.attemptCount === 1 ? '' : 's'}`
                      : 'Awaiting student submissions'}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-50/60 border border-slate-200/70 text-center" id="educator-stats-empty">
              <BookOpen className="w-8 h-8 text-amber-500 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">No Teaching Assessments Created Yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Author and publish interactive tests to start collecting student performance metrics and engagement insights.
              </p>
              <Link
                href="/editor"
                id="educator-stats-create-link"
                className="inline-flex items-center gap-1.5 mt-3.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
              >
                <span>Create Assessment</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Role 'admin' Compact Dual Stats Card */}
      {role === 'admin' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm mb-6" id="admin-stats-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                <BarChart2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900" id="admin-stats-heading">
                  System & Assessment Overview
                </h2>
                <p className="text-xs text-slate-500">Administrative activity & authored test performance</p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Link
                href="/admin/users"
                id="admin-stats-manage-users-link"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-xl transition-colors"
              >
                <span>User Manager</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/admin/tests"
                id="admin-stats-manage-tests-link"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition-colors"
              >
                <span>Tests</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="admin-stats-grid">
            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="admin-stat-tests-created">
              <div className="w-10 h-10 rounded-xl bg-purple-100/70 text-purple-700 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">Authored Assessments</div>
                <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="admin-stat-tests-created-value">
                  {educatorStats?.totalTestsCreated ?? 0}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                  {educatorStats?.totalAttempts ?? 0} total submissions
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="admin-stat-distinct-students">
              <div className="w-10 h-10 rounded-xl bg-indigo-100/70 text-indigo-700 flex items-center justify-center flex-shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">Students Reached</div>
                <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="admin-stat-distinct-students-value">
                  {educatorStats?.distinctStudents ?? 0}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                  Avg student score: {educatorStats?.averageScore ?? 0}%
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="admin-stat-personal-attempts">
              <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">Personal Quiz Runs</div>
                <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="admin-stat-personal-attempts-value">
                  {userStats?.totalAttempts ?? 0}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                  Pass rate: {userStats?.passRate ?? 0}%
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
