/**
 * @file page.tsx
 * @description Server component rendering the Quests catalog page. 
 * Handles authentication checks, fetches accessible levels, and renders QuestsListClient.
 * Features a prominent Access Code entry bar right below the hero and integrates QuickSignInCard.
 */
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { repository, testRepo, resultsRepo, groupRepo } from '@/lib/repository';
import { Compass, Lock, LogIn, UserPlus, ShieldCheck, Sparkles, CheckCircle2, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { QuestsListClient } from '@/components/QuestsListClient';
import { AccessCodeInput } from '@/components/quests/AccessCodeInput';
import { QuickSignInCard } from '@/components/home/QuickSignInCard';

export const dynamic = 'force-dynamic';

export default async function QuestsPage() {
  const session = await getServerSession(authOptions);

  // 1. If not logged in, show the Catalog Hero with QuickSignInCard + Prominent Access Code Bar
  if (!session?.user) {
    return (
      <div className="w-full max-w-6xl mx-auto self-center flex flex-col gap-8 pb-12" id="unauthenticated-quests-page">
        {/* Notice Hero Banner with Integrated QuickSignInCard */}
        <div className="bg-gradient-to-r from-ink via-primary/95 to-primary/80 rounded-3xl p-6 sm:p-10 lg:p-12 text-white relative overflow-hidden shadow-2xl border border-primary/40">
          <div className="absolute -top-16 -right-16 w-80 h-80 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-16 -left-16 w-80 h-80 bg-accent/20 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Headlines & Call to actions */}
            <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-xs font-bold uppercase tracking-wider mb-6 shadow-sm">
                <Compass className="w-3.5 h-3.5 text-accent" />
                <span>Knowledge Quests &amp; Assessments</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.15] mb-5" id="please-login-title">
                Digital Skills Quests Catalog
              </h1>

              <p className="text-white/80 text-sm sm:text-base lg:text-lg leading-relaxed mb-6 max-w-xl">
                Khám phá và tham gia các bài đánh giá năng lực số, rèn luyện kỹ năng thực hành qua các thử thách tương tác và nhận báo cáo năng lực chi tiết.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto mb-6">
                <Link
                  href="/signin?callbackUrl=/quests"
                  id="quest-login-btn"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-accent hover:bg-accent/90 text-ink font-black text-sm rounded-xl shadow-lg hover:shadow-accent/20 transition-all cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Đăng nhập tài khoản
                </Link>
                <Link
                  href="/signup?callbackUrl=/quests"
                  id="quest-signup-btn"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl border border-white/20 transition-all cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Đăng ký miễn phí
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-white/70">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-accent" /> Đánh giá bảo mật
                </span>
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-accent" /> 3 chế độ học tập
                </span>
              </div>
            </div>

            {/* Right Column: Quick Sign-In Form Card */}
            <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none">
              <QuickSignInCard />
            </div>
          </div>
        </div>

        {/* Prominent Access Code Bar Right Below Hero */}
        <div 
          id="hero-access-code-bar" 
          className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-md transition-all"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary dark:bg-primary/20 flex items-center justify-center shrink-0 border border-primary/20 shadow-xs">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-ink dark:text-slate-100 flex items-center gap-2">
                  Bạn có mã bài thi? (Access Code)
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Nhập mã bài thi được cấp bởi giáo viên hoặc ban tổ chức để vào làm bài ngay mà không cần chờ đợi.
                </p>
              </div>
            </div>

            <div className="w-full lg:w-auto lg:min-w-[360px]">
              <AccessCodeInput />
            </div>
          </div>
        </div>

        {/* Informational Guidance Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col gap-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-1">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-ink text-base">Account-Based Access</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              Curriculum tests are assigned directly to your user ID or @username by your instructor or institution.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col gap-2">
            <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center mb-1">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-ink text-base">Train, Test &amp; Perfect Modes</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              Engage with questions in practice training with instant explanations, take timed tests, or achieve flawless 100% runs.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col gap-2">
            <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center mb-1">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-ink text-base">Performance Analytics</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              Real-time scoring, competency radar tracking, and educator-reviewed submissions are saved to your profile.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. User is authenticated — filter tests based on account access permissions
  const userId = (session.user as any).id || null;
  const userEmail = session.user.email || null;
  const username = (session.user as any).username || null;
  const userRole = (session.user as any).role || 'user';
  const displayName = session.user.name || (session.user as any).displayName || username || userEmail;

  const [allLevels, inProgressAttempts, studentGroupIds] = await Promise.all([
    repository.listLevels(),
    resultsRepo.getActiveAttemptsByUser(userId || '', userEmail || undefined),
    userEmail ? groupRepo.getGroupIdsForStudent(userEmail) : Promise.resolve([])
  ]);

  const accessibleLevels = allLevels.filter((level) => {
    // Admins have universal access to all tests
    if (userRole === 'admin') return true;

    // Check publication status: unpublished/draft tests only visible to creator or admin
    if (level.isPublished === false) {
      const isCreator =
        (userId && level.createdBy && String(level.createdBy) === String(userId)) ||
        (userEmail && level.creatorEmail && String(level.creatorEmail).toLowerCase() === String(userEmail).toLowerCase());
      if (!isCreator) return false;
    }

    const userGroups = [
      ...((session.user as any).groups || []),
      ...studentGroupIds
    ];

    // Check permission restrictions using centralized repository access control
    return testRepo.checkTestAccess(level, {
      userId,
      userEmail,
      username,
      userRole,
      gradeLevel: (session.user as any).gradeLevel,
      schoolName: (session.user as any).schoolName,
      groups: userGroups,
      groupIds: studentGroupIds
    });
  });

  return (
    <div className="w-full max-w-6xl mx-auto self-center flex flex-col gap-8 pb-12" id="authenticated-quests-page">
      {/* Header Hero */}
      <div className="bg-gradient-to-r from-primary to-primary/80 rounded-3xl p-8 sm:p-10 text-white relative overflow-hidden shadow-xl border border-primary/50">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 right-10 w-48 h-48 bg-accent/10 rounded-full blur-2xl pointer-events-none"></div>
        
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-white/80 text-xs font-semibold uppercase tracking-wider mb-4 border border-white/10">
            <Compass className="w-3.5 h-3.5 text-accent" />
            Knowledge Quests Catalog
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-3">
            Choose Your Assessment Quest
          </h1>
          <p className="text-white/80 text-base sm:text-lg leading-relaxed mb-4">
            Select an assigned skill level or test module below to test your competencies, earn points, and receive detailed performance analytics.
          </p>
          <div className="inline-flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="px-2.5 py-1 bg-white/15 text-white rounded-lg font-medium">
              Signed in as <strong className="font-bold text-accent">{displayName}</strong>
              {username ? ` (@${username.replace(/^@/, '')})` : ''}
            </span>
            <span className="px-2.5 py-1 bg-accent/20 text-accent border border-accent/30 rounded-lg font-semibold">
              {accessibleLevels.length} {accessibleLevels.length === 1 ? 'Quest' : 'Quests'} Available
            </span>
            {userRole === 'admin' && (
              <span className="px-2 py-0.5 bg-white/20 text-white border border-white/30 rounded-md font-bold uppercase text-[10px]">
                Admin View
              </span>
            )}
            {userRole === 'educator' && (
              <span className="px-2 py-0.5 bg-white/20 text-white border border-white/30 rounded-md font-bold uppercase text-[10px]">
                Educator View
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Prominent Access Code Bar Right Below Hero */}
      <div 
        id="hero-access-code-bar" 
        className="p-5 sm:p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs transition-all"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary dark:bg-primary/20 flex items-center justify-center shrink-0 border border-primary/20 shadow-xs">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-ink dark:text-slate-100 flex items-center gap-2">
                Bạn có mã bài thi? (Access Code)
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Nhập mã bài thi được cấp để vào phòng thi và bắt đầu làm bài ngay.
              </p>
            </div>
          </div>

          <div className="w-full lg:w-auto lg:min-w-[360px]">
            <AccessCodeInput />
          </div>
        </div>
      </div>

      {/* Quests List Client */}
      <QuestsListClient
        levels={accessibleLevels}
        inProgressAttempts={inProgressAttempts}
        userRole={userRole}
        userId={userId}
      />
    </div>
  );
}
