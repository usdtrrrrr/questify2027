/**
 * @file page.tsx
 * @description Server component rendering the Quests catalog page. 
 * Handles authentication checks, fetches accessible levels, and renders the QuestsListClient. 
 * Uses semantic design tokens for UI scalability.
 */
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { repository, testRepo, resultsRepo, groupRepo } from '@/lib/repository';
import { Compass, Lock, LogIn, UserPlus, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { QuestsListClient } from '@/components/QuestsListClient';
import { AccessCodeInput } from '@/components/quests/AccessCodeInput';

export const dynamic = 'force-dynamic';

export default async function QuestsPage() {
  const session = await getServerSession(authOptions);

  // 1. If not logged in, show the Please Log In view
  if (!session?.user) {
    return (
      <div className="w-full max-w-5xl mx-auto self-center flex flex-col gap-8 pb-12" id="unauthenticated-quests-page">
        {/* Notice Hero Banner */}
        <div className="bg-gradient-to-r from-ink to-primary/80 rounded-3xl p-8 sm:p-14 text-white relative overflow-hidden shadow-2xl border border-primary/40 text-center">
          <div className="absolute -top-16 -right-16 w-80 h-80 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-16 -left-16 w-80 h-80 bg-accent/20 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center">
            <div className="w-16 h-16 bg-accent/10 border border-accent/30 rounded-2xl flex items-center justify-center mb-6 text-accent shadow-inner">
              <Lock className="w-8 h-8" />
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white/10 backdrop-blur-md rounded-full text-white/80 text-xs font-semibold uppercase tracking-wider mb-4 border border-white/10">
              <Compass className="w-3.5 h-3.5 text-accent" />
              Knowledge Quests &amp; Assessments
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-4" id="please-login-title">
              Please Log In to View Quests
            </h1>

            <p className="text-white/80 text-base sm:text-lg leading-relaxed mb-8 max-w-xl">
              Assessment tests, question sets, and practice modules are tailored to your account. Please sign in with your email or username to access your assigned tests.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center">
              <Link
                href="/signin?callbackUrl=/quests"
                id="quest-login-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-accent hover:bg-accent/90 text-ink font-black text-sm rounded-xl shadow-lg hover:shadow-accent/20 transition-all cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Sign In to Your Account
              </Link>
              <Link
                href="/signup?callbackUrl=/quests"
                id="quest-signup-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl border border-white/20 transition-all cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Create Free Account
              </Link>
            </div>

            {/* Access Code Entry Divider & Form for Guests */}
            <div className="w-full max-w-md my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/20" />
              <span className="text-xs uppercase tracking-wider text-white/70 font-bold whitespace-nowrap">
                Hoặc vào thẳng bài thi
              </span>
              <div className="h-px flex-1 bg-white/20" />
            </div>

            <AccessCodeInput className="max-w-md mx-auto w-full" />
          </div>
        </div>

        {/* Informational Guidance */}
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
            <h3 className="font-bold text-ink text-base">Train &amp; Test Modes</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              Engage with questions in practice training with instant explanations, or take official timed assessment evaluations.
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
      {/* Header */}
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

