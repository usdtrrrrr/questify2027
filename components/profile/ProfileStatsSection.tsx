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
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ProfileStatsSectionProps {
  role: string;
  userStats: UserStatsData | null;
  educatorStats: EducatorStatsData | null;
}

export function ProfileStatsSection({ role, userStats, educatorStats }: ProfileStatsSectionProps) {
  const { t } = useLanguage();

  return (
    <>
      {/* Role 'user' Compact Stats Card */}
      {role === 'user' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm" id="user-stats-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-ink" id="user-stats-heading">
                  {t('profile.learningActivityHeading')}
                </h2>
                <p className="text-xs text-slate-500">{t('profile.learningActivitySubtitle')}</p>
              </div>
            </div>
            <Link
              href="/results/history"
              id="user-stats-view-history-link"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/90 bg-primary/10 hover:bg-primary/20 px-3.5 py-2 rounded-xl transition-colors self-start sm:self-auto"
            >
              <span>{t('profile.viewFullHistoryBtn')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {userStats && userStats.totalAttempts > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="user-stats-grid">
              {/* Total Attempts */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5" id="stat-total-attempts">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">{t('profile.totalAttempts')}</div>
                  <div className="text-2xl font-black text-ink leading-tight mt-0.5" id="stat-total-attempts-value">
                    {userStats.totalAttempts}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {t('profile.passedAssessments', { count: userStats.passedCount })}
                  </div>
                </div>
              </div>

              {/* Pass Rate */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5" id="stat-pass-rate">
                <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">{t('profile.passRate')}</div>
                  <div className="text-2xl font-black text-ink leading-tight mt-0.5" id="stat-pass-rate-value">
                    {userStats.passRate}%
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {t('profile.passRateTarget')}
                  </div>
                </div>
              </div>

              {/* Average Score */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5" id="stat-average-score">
                <div className="w-10 h-10 rounded-xl bg-warning/10 text-warning flex items-center justify-center flex-shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">{t('profile.avgScore')}</div>
                  <div className="text-2xl font-black text-ink leading-tight mt-0.5" id="stat-average-score-value">
                    {userStats.averageScore}%
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {t('profile.personalBest', { score: userStats.highestScore })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center" id="user-stats-empty">
              <Sparkles className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-sm font-bold text-ink">{t('profile.noAttemptsTitle')}</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {t('profile.noAttemptsDesc')}
              </p>
              <Link
                href="/levels"
                id="user-stats-explore-link"
                className="inline-flex items-center gap-1.5 mt-3.5 px-4 py-2 bg-primary hover:bg-primary/90 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
              >
                <span>{t('profile.exploreQuestsBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Role 'educator' Compact Stats Card */}
      {role === 'educator' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm" id="educator-stats-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-warning/10 text-warning flex items-center justify-center font-bold">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-ink" id="educator-stats-heading">
                  {t('profile.educatorImpactHeading')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t('profile.educatorImpactSubtitle')}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <Link
                href="/results/history"
                id="user-stats-view-history-link"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/90 bg-primary/10 hover:bg-primary/20 px-3.5 py-2 rounded-xl transition-colors"
              >
                <span>{t('profile.viewFullHistoryBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/admin/tests"
                id="educator-stats-manage-tests-link"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-warning hover:text-warning/90 bg-warning/10 hover:bg-warning/20 px-3.5 py-2 rounded-xl transition-colors"
              >
                <span>{t('profile.manageTestsBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {educatorStats && educatorStats.totalTestsCreated > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="educator-stats-grid">
              {/* Distinct Students */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5" id="stat-distinct-students">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">{t('profile.studentsReached')}</div>
                  <div className="text-2xl font-black text-ink leading-tight mt-0.5" id="stat-distinct-students-value">
                    {educatorStats.distinctStudents}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {t('profile.acrossCreatedTests', { count: educatorStats.totalTestsCreated })}
                  </div>
                </div>
              </div>

              {/* Average Score Across Attempts */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5" id="stat-educator-avg-score">
                <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">{t('profile.studentAvgScore')}</div>
                  <div className="text-2xl font-black text-ink leading-tight mt-0.5" id="stat-educator-avg-score-value">
                    {educatorStats.averageScore}%
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {t('profile.acrossStudentAttempts', { count: educatorStats.totalAttempts })}
                  </div>
                </div>
              </div>

              {/* Most Attempted Assessment */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5" id="stat-most-attempted">
                <div className="w-10 h-10 rounded-xl bg-warning/10 text-warning flex items-center justify-center flex-shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-500">{t('profile.mostAttemptedTest')}</div>
                  <div
                    className="text-sm font-black text-ink leading-snug mt-0.5 truncate"
                    title={educatorStats.mostAttemptedAssessment?.title || t('profile.noAttemptsYet')}
                    id="stat-most-attempted-value"
                  >
                    {educatorStats.mostAttemptedAssessment?.title || t('profile.noAttemptsYet')}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">
                    {educatorStats.mostAttemptedAssessment
                      ? t('profile.completedSubmissions', { count: educatorStats.mostAttemptedAssessment.attemptCount })
                      : t('profile.awaitingSubmissions')}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center" id="educator-stats-empty">
              <BookOpen className="w-8 h-8 text-warning mx-auto mb-2" />
              <p className="text-sm font-bold text-ink">{t('profile.noEducatorTestsTitle')}</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {t('profile.noEducatorTestsDesc')}
              </p>
              <Link
                href="/editor"
                id="educator-stats-create-link"
                className="inline-flex items-center gap-1.5 mt-3.5 px-4 py-2 bg-warning hover:bg-warning/90 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
              >
                <span>{t('profile.createAssessmentBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Role 'admin' Compact Dual Stats Card */}
      {role === 'admin' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm" id="admin-stats-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-accent/10 text-accent flex items-center justify-center font-bold">
                <BarChart2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-ink" id="admin-stats-heading">
                  {t('profile.adminOverviewHeading')}
                </h2>
                <p className="text-xs text-slate-500">{t('profile.adminOverviewSubtitle')}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <Link
                href="/results/history"
                id="user-stats-view-history-link"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/90 bg-primary/10 hover:bg-primary/20 px-3.5 py-2 rounded-xl transition-colors"
              >
                <span>{t('profile.viewFullHistoryBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/admin/users"
                id="admin-stats-manage-users-link"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:text-accent/90 bg-accent/10 hover:bg-accent/20 px-3.5 py-2 rounded-xl transition-colors"
              >
                <span>{t('profile.userManagerBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/admin/tests"
                id="admin-stats-manage-tests-link"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-ink bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-xl transition-colors"
              >
                <span>{t('profile.testsBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="admin-stats-grid">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5" id="admin-stat-tests-created">
              <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">{t('profile.authoredAssessments')}</div>
                <div className="text-2xl font-black text-ink leading-tight mt-0.5" id="admin-stat-tests-created-value">
                  {educatorStats?.totalTestsCreated ?? 0}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                  {t('profile.totalSubmissions', { count: educatorStats?.totalAttempts ?? 0 })}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5" id="admin-stat-distinct-students">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">{t('profile.studentsReached')}</div>
                <div className="text-2xl font-black text-ink leading-tight mt-0.5" id="admin-stat-distinct-students-value">
                  {educatorStats?.distinctStudents ?? 0}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                  {t('profile.avgStudentScore', { score: educatorStats?.averageScore ?? 0 })}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5" id="admin-stat-personal-attempts">
              <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">{t('profile.personalQuizRuns')}</div>
                <div className="text-2xl font-black text-ink leading-tight mt-0.5" id="admin-stat-personal-attempts-value">
                  {userStats?.totalAttempts ?? 0}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                  {t('profile.userPassRate', { rate: userStats?.passRate ?? 0 })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
