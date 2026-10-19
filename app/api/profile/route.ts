import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { MongoUserRepository } from '@/lib/repository/user-repository';
import { repository, groupRepo } from '@/lib/repository';
import { resolveAccountCredentialType } from '@/lib/utils/profile-helpers';

const userRepository = new MongoUserRepository();

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const userEmail = session.user.email;

    let user = null;
    if (userId) {
      user = await userRepository.getUserById(userId);
    }
    if (!user && userEmail) {
      user = await userRepository.getUserByEmail(userEmail);
    }

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userRole = user.role || (session.user as any).role || 'user';
    const effectiveId: string = (user._id || userId || userEmail || '') as string;
    const effectiveEmail: string | undefined = (user.email || userEmail || undefined) as string | undefined;

    let userStats = null;
    let educatorStats = null;

    if (userRole === 'educator' || userRole === 'admin') {
      educatorStats = await repository.getEducatorStats(effectiveId, effectiveEmail);
    }

    if (userRole === 'user' || userRole === 'admin') {
      const rawResults = await repository.getResultsByUser(effectiveId, effectiveEmail);
      const tests = await repository.listTests();
      const testThresholdMap: Record<string, number> = {};

      for (const t of tests) {
        if (t.id) testThresholdMap[t.id] = t.passing_threshold ?? 75;
        if (t._id) testThresholdMap[t._id] = t.passing_threshold ?? 75;
      }

      const totalAttempts = rawResults.length;
      let passedCount = 0;
      let totalPercentages = 0;
      const percentages: number[] = [];

      for (const r of rawResults) {
        const totalScore = Number(r.totalScore) || 0;
        const maxPossibleScore = Number(r.maxPossibleScore) || 0;
        const percentage = maxPossibleScore > 0
          ? Math.round((totalScore / maxPossibleScore) * 100)
          : (typeof r.percentage === 'number' ? r.percentage : 0);

        percentages.push(percentage);
        totalPercentages += percentage;

        const threshold = testThresholdMap[r.levelId] ?? 75;
        if (percentage >= threshold) {
          passedCount++;
        }
      }

      const passRate = totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 100) : 0;
      const avgScore = totalAttempts > 0 ? Math.round(totalPercentages / totalAttempts) : 0;
      const highestScore = percentages.length > 0 ? Math.max(...percentages) : 0;

      userStats = {
        totalAttempts,
        passedCount,
        passRate,
        averageScore: avgScore,
        highestScore
      };
    }

    let enrolledGroups: any[] = [];
    if (effectiveEmail) {
      try {
        enrolledGroups = await groupRepo.getGroupsForStudent(effectiveEmail);
      } catch (grpErr) {
        console.warn('Error fetching enrolled groups for user:', grpErr);
      }
    }

    let rawUser = null;
    if (userId) {
      rawUser = await userRepository.findById(userId);
    }
    if (!rawUser && userEmail) {
      rawUser = await userRepository.findByEmail(userEmail);
    }

    const credentialType = resolveAccountCredentialType({
      role: userRole,
      sessionAuthType: (session.user as any).authType || null,
      email: user.email,
      username: user.username,
      hasLoginCode: Boolean(rawUser?.loginCodeHash || rawUser?.pinHash),
      hasPassword: Boolean(rawUser?.passwordHash)
    });

    return NextResponse.json({
      success: true,
      profile: {
        ...user,
        credentialType
      },
      credentialType,
      userStats,
      educatorStats,
      enrolledGroups
    });
  } catch (error: any) {
    console.error('Error fetching user profile:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as any).id as string | undefined;
    const userEmail = (session.user.email as string | undefined) || undefined;

    if (!userId && !userEmail) {
      return NextResponse.json({ error: 'Invalid user session' }, { status: 400 });
    }

    // Verify current user role to enforce permission policies
    let currentUser = null;
    if (userId) {
      currentUser = await userRepository.getUserById(userId);
    }
    if (!currentUser && userEmail) {
      currentUser = await userRepository.getUserByEmail(userEmail);
    }
    const currentRole = currentUser?.role || (session.user as any).role || 'user';

    const body = await req.json();
    const { displayName, username, gradeLevel, schoolName, subjectSpecialty, bio, preferredLanguage } = body;

    // Security: Only allow updating safe profile fields. Role updates are strictly forbidden here.
    const updates: {
      displayName?: string;
      username?: string;
      gradeLevel?: string;
      schoolName?: string;
      subjectSpecialty?: string;
      bio?: string;
      preferredLanguage?: string;
    } = {};

    if (typeof displayName === 'string') {
      updates.displayName = displayName;
    }
    if (typeof username === 'string') {
      const cleanUsername = username.trim().toLowerCase();
      if (cleanUsername) {
        if (!/^[a-z0-9_-]{3,24}$/.test(cleanUsername)) {
          return NextResponse.json({
            error: 'Username must be 3-24 characters containing only alphanumeric characters, underscores, and hyphens.'
          }, { status: 400 });
        }
        const isTaken = await userRepository.isUsernameTaken(cleanUsername, userId);
        if (isTaken) {
          return NextResponse.json({
            error: `Username "@${cleanUsername}" is already in use by another account.`
          }, { status: 409 });
        }
        updates.username = cleanUsername;
      } else {
        updates.username = '';
      }
    }

    // Role-specific enforcement:
    // 'user' role (student) cannot change their group, gradeLevel, or schoolName.
    // These are assigned and managed centrally by educators and admins.
    if (currentRole !== 'user') {
      if (typeof gradeLevel === 'string') {
        updates.gradeLevel = gradeLevel;
      }
      if (typeof schoolName === 'string') {
        updates.schoolName = schoolName;
      }
    }

    if (typeof subjectSpecialty === 'string') {
      updates.subjectSpecialty = subjectSpecialty;
    }
    if (typeof bio === 'string') {
      updates.bio = bio;
    }
    if (typeof preferredLanguage === 'string' && ['en', 'vi'].includes(preferredLanguage)) {
      updates.preferredLanguage = preferredLanguage;
    }

    const updatedUser = await userRepository.updateUserProfile(
      { id: userId || undefined, email: userEmail || undefined },
      updates
    );

    if (!updatedUser) {
      return NextResponse.json({ error: 'Failed to update profile or user not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      profile: updatedUser
    });
  } catch (error: any) {
    console.error('Error updating user profile:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
