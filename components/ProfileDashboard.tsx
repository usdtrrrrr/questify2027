/**
 * ============================================================================
 * Component: ProfileDashboard
 * Description: Profile Dashboard component featuring a Chipped & Tinted design
 *              paradigm. Displays user identity, role-specific metrics (Assessments,
 *              Students, Submissions/Runs), interactive navigation tabs, and quick
 *              action controls with tactile physical feedback and smooth elevation.
 *
 * Design Specifications:
 * - Architecture: Borderless standalone card blocks with subtle tinted backgrounds.
 * - Palette: Chipped & Tinted styling (bg-gray-50 secondary cards, 10-15% opacity circular icon badges).
 * - Typography: Geometric monospace numbers (font-mono) for high-scannability metrics.
 * - Motion & Feedback:
 *   - Hover lift: transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg
 *   - Tab transitions: transition-colors duration-200
 *   - Physical button tap: active:scale-95 transition-transform
 *
 * @module components/ProfileDashboard
 * ============================================================================
 */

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
  GraduationCap
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useProfile } from '@/hooks/useProfile';
import { UserRoleBadge } from '@/components/UserRoleBadge';
import { computeAvatarInitials } from '@/lib/utils/avatar';
import type { UserStatsData, EducatorStatsData } from '@/hooks/useProfileData';

export interface ProfileDashboardProps {
  role?: string;
  userStats?: UserStatsData | null;
  educatorStats?: EducatorStatsData | null;
  displayName?: string;
  username?: string;
  email?: string;
  activeTab?: 'overview' | 'settings' | 'security';
  onTabChange?: (tab: 'overview' | 'settings' | 'security') => void;
}

export function ProfileDashboard(props: ProfileDashboardProps) {
  const { t, locale } = useLanguage();
  const profileHook = useProfile();

  // Prefer props if provided, fallback to useProfile hook data
  const role = props.role ?? profileHook.role ?? 'user';
  const userStats = props.userStats !== undefined ? props.userStats : profileHook.userStats;
  const educatorStats = props.educatorStats !== undefined ? props.educatorStats : profileHook.educatorStats;
  const displayName = props.displayName ?? profileHook.displayName ?? '';
  const username = props.username ?? profileHook.username ?? '';
  const email = props.email ?? profileHook.email ?? '';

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

  return (
    <div className="w-full space-y-6" id="profile-dashboard-root">
      {/* User Identity Header Card - Borderless & Chipped */}
      <div 
        className="rounded-3xl bg-white p-6 sm:p-8 shadow-sm relative overflow-hidden"
        id="profile-hero-card"
      >
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-56 h-56 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 relative z-10">
          {/* Avatar with derived initials */}
          <div className="relative group">
            <div
              id="profile-avatar-circle"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-black text-2xl sm:text-3xl shadow-md ring-4 ring-primary/15"
            >
              {previewInitials}
            </div>
            <div className="absolute -bottom-1 -right-1 p-1.5 bg-white rounded-full shadow-xs">
              <User className="w-3.5 h-3.5 text-primary" />
            </div>
          </div>

          {/* User Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
              <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight truncate" id="profile-heading">
                {displayName || username || email.split('@')[0] || 'User Profile'}
              </h1>
              <UserRoleBadge role={role} />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-neutral-500 font-medium">
              {username && (
                <span className="flex items-center gap-1 font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                  <span>@{username}</span>
                </span>
              )}
              {email && (
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-neutral-400" />
                  <span className="truncate">{email}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs - transition-colors duration-200 & active:scale-95 */}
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
          <span>{locale === 'vi' ? 'Tổng quan' : 'Overview'}</span>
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
          <span>{locale === 'vi' ? 'Cài đặt' : 'Settings'}</span>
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
          <span>{locale === 'vi' ? 'Bảo mật' : 'Security'}</span>
        </button>
      </div>

      {/* Overview Content Area */}
      {currentTab === 'overview' && (
        <div className="space-y-6" id="profile-tab-content-overview">
          {/* Main Stats Block - Borderless with Chipped & Tinted Stat Cards */}
          <div className="rounded-3xl bg-white p-6 sm:p-7 shadow-sm" id="profile-stats-container">
            {/* Section Header */}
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

              {/* Action Buttons for Role */}
              <div className="flex items-center gap-2 self-start sm:self-auto">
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
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-500/15 hover:bg-blue-500/20 px-3.5 py-2 rounded-xl transition-colors active:scale-95 transition-transform"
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

                {role === 'user' && (
                  <Link
                    href="/results/history"
                    id="user-stats-view-history-link"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-500/15 hover:bg-blue-500/20 px-3.5 py-2 rounded-xl transition-colors active:scale-95 transition-transform"
                  >
                    <span>{t('profile.viewFullHistoryBtn')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>

            {/* Chipped & Tinted Standalone Stat Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="profile-stats-grid">
              {/* CARD 1: BÀI THI (Assessments / Authored Tests) - Cam / Orange / Amber */}
              <div
                className="p-5 rounded-2xl bg-gray-50 border-0 flex items-start gap-4 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg cursor-default"
                id="admin-stat-tests-created"
              >
                {/* Circular tinted icon wrapper with 10-15% opacity */}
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

              {/* CARD 2: HỌC SINH (Students / Pass Rate) - Xanh dương / Blue */}
              <div
                className="p-5 rounded-2xl bg-gray-50 border-0 flex items-start gap-4 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg cursor-default"
                id="admin-stat-distinct-students"
              >
                {/* Circular tinted icon wrapper with 10-15% opacity */}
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

              {/* CARD 3: LƯỢT THI (Submissions / Personal Attempts / Average Score) - Xanh lá / Green */}
              <div
                className="p-5 rounded-2xl bg-gray-50 border-0 flex items-start gap-4 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg cursor-default"
                id="admin-stat-personal-attempts"
              >
                {/* Circular tinted icon wrapper with 10-15% opacity */}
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

          {/* Learning History Call to Action Card - Borderless & Chipped */}
          <div
            className="p-6 rounded-3xl bg-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            id="profile-history-cta-card"
          >
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-neutral-900">
                {locale === 'vi' ? 'Lịch sử học tập' : 'Learning History'}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-500 font-medium">
                {t('profile.learningActivityDesc') ||
                  (locale === 'vi'
                    ? 'Xem lại toàn bộ kết quả bài kiểm tra và tiến độ luyện tập của bạn.'
                    : 'Review all your past assessment attempts, scores, and practice progress.')}
              </p>
            </div>
            <Link
              href="/results/history"
              id="profile-overview-history-link"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold rounded-xl shadow-sm transition-colors active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
            >
              <span>{t('history.title')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProfileDashboard;
