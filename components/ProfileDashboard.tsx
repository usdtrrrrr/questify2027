'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  User,
  Mail,
  BookOpen,
  Users,
  CheckCircle2,
  TrendingUp,
  Target,
  Trophy,
  ArrowRight,
  Shield,
  Sparkles,
  BarChart2,
  GraduationCap,
  School
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useProfile } from '@/hooks/useProfile';
import { UserRoleBadge } from '@/components/UserRoleBadge';
import { computeAvatarInitials } from '@/lib/utils/avatar';
import { isRealUserEmail } from '@/lib/utils/profile-helpers';
import type { UserStatsData, EducatorStatsData, EnrolledGroup } from '@/hooks/useProfileData';

export interface ProfileDashboardProps {
  role?: string;
  userStats?: UserStatsData | null;
  educatorStats?: EducatorStatsData | null;
  displayName?: string;
  username?: string;
  email?: string;
  schoolName?: string;
  enrolledGroups?: EnrolledGroup[];
  activeTab?: 'overview' | 'settings' | 'security';
  onTabChange?: (tab: 'overview' | 'settings' | 'security') => void;
}

export function ProfileDashboard(props: ProfileDashboardProps) {
  const { t } = useLanguage();
  const profileHook = useProfile();

  const role = props.role ?? profileHook.role ?? 'user';
  const userStats = props.userStats !== undefined ? props.userStats : profileHook.userStats;
  const educatorStats = props.educatorStats !== undefined ? props.educatorStats : profileHook.educatorStats;
  const displayName = props.displayName ?? profileHook.displayName ?? '';
  const username = props.username ?? profileHook.username ?? '';
  const email = props.email ?? profileHook.email ?? '';
  const schoolName = props.schoolName ?? profileHook.schoolName ?? '';
  const enrolledGroups = props.enrolledGroups ?? profileHook.enrolledGroups ?? [];

  const [internalTab, setInternalTab] = useState<'overview' | 'settings' | 'security'>('overview');
  const currentTab = props.activeTab ?? internalTab;

  const handleTabClick = (tab: 'overview' | 'settings' | 'security') => {
    if (props.onTabChange) {
      props.onTabChange(tab);
    } else {
      setInternalTab(tab);
    }
  };

  const previewInitials = computeAvatarInitials(displayName, email);
  const showEmail = isRealUserEmail(email, username);
  const classNames = enrolledGroups
    .map((g) => g.name?.trim())
    .filter((name): name is string => Boolean(name));
  const resolvedSchool =
    schoolName.trim() ||
    enrolledGroups.find((g) => g.schoolName?.trim())?.schoolName?.trim() ||
    '';

  return (
    <div className="w-full space-y-6" id="profile-dashboard-root">
      {/* User Identity Header Card */}
      <div
        className="rounded-3xl bg-white p-6 sm:p-8 shadow-sm relative overflow-hidden"
        id="profile-hero-card"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 relative z-10">
          <div className="relative group">
            <div
              id="profile-avatar-circle"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-primary text-white flex items-center justify-center font-black text-2xl sm:text-3xl shadow-md ring-4 ring-primary/15"
            >
              {previewInitials}
            </div>
            <div className="absolute -bottom-1 -right-1 p-1.5 bg-white rounded-full shadow-xs">
              <User className="w-3.5 h-3.5 text-primary" />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
              <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight truncate" id="profile-heading">
                {displayName || username || (showEmail && email ? email.split('@')[0] : t('profile.defaultUserName'))}
              </h1>
              <UserRoleBadge role={role} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-neutral-500 font-medium">
              {username && (
                <span className="flex items-center gap-1 font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg">
                  <span>@{username}</span>
                </span>
              )}
              {showEmail && (
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-neutral-400" />
                  <span className="truncate">{email}</span>
                </p>
              )}
              {classNames.map((clsName) => (
                <span
                  key={clsName}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 text-xs font-semibold"
                >
                  <Users className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>{clsName}</span>
                </span>
              ))}
              {resolvedSchool && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 text-xs font-semibold">
                  <School className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>{resolvedSchool}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        className="flex items-center gap-2 sm:gap-3 p-1.5 bg-gray-50 rounded-2xl overflow-x-auto no-scrollbar shadow-xs"
        id="profile-tabs-nav"
      >
        <button
          type="button"
          id="profile-tab-overview"
          onClick={() => handleTabClick('overview')}
          className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors duration-200 active:scale-95 transition-transform ${
            currentTab === 'overview'
              ? 'bg-white text-primary shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/60'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{t('profile.tabOverview')}</span>
        </button>

        <button
          type="button"
          id="profile-tab-settings"
          onClick={() => handleTabClick('settings')}
          className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors duration-200 active:scale-95 transition-transform ${
            currentTab === 'settings'
              ? 'bg-white text-primary shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/60'
          }`}
        >
          <User className="w-4 h-4" />
          <span>{t('profile.tabSettings')}</span>
        </button>

        <button
          type="button"
          id="profile-tab-security"
          onClick={() => handleTabClick('security')}
          className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors duration-200 active:scale-95 transition-transform ${
            currentTab === 'security'
              ? 'bg-white text-primary shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/60'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>{t('profile.tabSecurity')}</span>
        </button>
      </div>

      {/* Overview Content Area (3 stats + single history button) */}
      {currentTab === 'overview' && (
        <div className="space-y-6" id="profile-tab-content-overview">
          <div className="rounded-3xl bg-white p-6 sm:p-7 shadow-sm" id="profile-stats-container">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-5 border-b border-neutral-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
                  {role === 'admin' ? (
                    <BarChart2 className="w-5 h-5" />
                  ) : role === 'educator' ? (
                    <GraduationCap className="w-5 h-5" />
                  ) : (
                    <Trophy className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-black text-neutral-900 tracking-tight" id="profile-stats-heading">
                    {role === 'admin'
                      ? t('profile.adminOverviewHeading')
                      : role === 'educator'
                      ? t('profile.educatorImpactHeading')
                      : t('profile.learningActivityHeading')}
                  </h2>
                  <p className="text-xs text-neutral-500 font-medium">
                    {role === 'admin'
                      ? t('profile.adminOverviewSubtitle')
                      : role === 'educator'
                      ? t('profile.educatorImpactSubtitle')
                      : t('profile.learningActivitySubtitle')}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <Link
                  href="/results/history"
                  id="user-stats-view-history-link"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-500/15 hover:bg-blue-500/20 px-3.5 py-2 rounded-xl transition-colors active:scale-95 transition-transform"
                >
                  <span>{t('profile.viewFullHistoryBtn')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>

                {role === 'admin' && (
                  <>
                    <Link
                      href="/admin/users"
                      id="admin-stats-manage-users-link"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-500/15 hover:bg-amber-500/20 px-3.5 py-2 rounded-xl transition-colors active:scale-95 transition-transform"
                    >
                      <span>{t('profile.userManagerBtn')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href="/admin/tests"
                      id="admin-stats-manage-tests-link"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-xl transition-colors active:scale-95 transition-transform"
                    >
                      <span>{t('profile.testsBtn')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </>
                )}

                {role === 'educator' && (
                  <Link
                    href="/admin/tests"
                    id="educator-stats-manage-tests-link"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-500/15 hover:bg-amber-500/20 px-3.5 py-2 rounded-xl transition-colors active:scale-95 transition-transform"
                  >
                    <span>{t('profile.manageTestsBtn')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="profile-stats-grid">
              <div
                className="p-5 rounded-2xl bg-gray-50 border-0 flex items-start gap-4 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg cursor-default"
                id="admin-stat-tests-created"
              >
                <div className="w-12 h-12 rounded-full bg-amber-500/15 text-amber-600 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-6 h-6 text-amber-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-neutral-500 tracking-wide uppercase">
                    {role === 'user' ? t('profile.totalAttempts') : t('profile.authoredAssessments')}
                  </div>
                  <div
                    className="text-3xl font-black font-mono tracking-tight text-neutral-900 leading-none mt-1.5"
                    id="admin-stat-tests-created-value"
                  >
                    {role === 'user'
                      ? userStats?.totalAttempts ?? 0
                      : educatorStats?.totalTestsCreated ?? 0}
                  </div>
                  <div className="text-[11px] text-neutral-500 font-medium mt-1.5 truncate">
                    {role === 'user'
                      ? t('profile.passedAssessments', { count: userStats?.passedCount ?? 0 })
                      : t('profile.totalSubmissions', { count: educatorStats?.totalAttempts ?? 0 })}
                  </div>
                </div>
              </div>

              <div
                className="p-5 rounded-2xl bg-gray-50 border-0 flex items-start gap-4 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg cursor-default"
                id="admin-stat-distinct-students"
              >
                <div className="w-12 h-12 rounded-full bg-blue-500/15 text-blue-600 flex items-center justify-center flex-shrink-0">
                  {role === 'user' ? (
                    <TrendingUp className="w-6 h-6 text-blue-600" />
                  ) : (
                    <Users className="w-6 h-6 text-blue-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-neutral-500 tracking-wide uppercase">
                    {role === 'user' ? t('profile.passRate') : t('profile.studentsReached')}
                  </div>
                  <div
                    className="text-3xl font-black font-mono tracking-tight text-neutral-900 leading-none mt-1.5"
                    id="admin-stat-distinct-students-value"
                  >
                    {role === 'user'
                      ? `${userStats?.passRate ?? 0}%`
                      : educatorStats?.distinctStudents ?? 0}
                  </div>
                  <div className="text-[11px] text-neutral-500 font-medium mt-1.5 truncate">
                    {role === 'user'
                      ? t('profile.passRateTarget')
                      : t('profile.avgStudentScore', { score: educatorStats?.averageScore ?? 0 })}
                  </div>
                </div>
              </div>

              <div
                className="p-5 rounded-2xl bg-gray-50 border-0 flex items-start gap-4 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg cursor-default"
                id="admin-stat-personal-attempts"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center flex-shrink-0">
                  {role === 'user' ? (
                    <Target className="w-6 h-6 text-emerald-600" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-neutral-500 tracking-wide uppercase">
                    {role === 'user' ? t('profile.avgScore') : t('profile.personalQuizRuns')}
                  </div>
                  <div
                    className="text-3xl font-black font-mono tracking-tight text-neutral-900 leading-none mt-1.5"
                    id="admin-stat-personal-attempts-value"
                  >
                    {role === 'user'
                      ? `${userStats?.averageScore ?? 0}%`
                      : userStats?.totalAttempts ?? 0}
                  </div>
                  <div className="text-[11px] text-neutral-500 font-medium mt-1.5 truncate">
                    {role === 'user'
                      ? t('profile.personalBest', { score: userStats?.highestScore ?? 0 })
                      : t('profile.userPassRate', { rate: userStats?.passRate ?? 0 })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProfileDashboard;
