import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { resultsRepo } from '@/lib/repository';

/**
 * GET /api/quest/attempts
 * Retrieves in-progress attempts strictly for the currently authenticated user.
 * Core Security Requirement:
 * - If user is not authenticated or currentUserId does not exist, returns [] (empty array).
 * - Queries: db.attempts.find({ userId: currentUserId, status: { $in: ['in-progress', 'in_progress', null] }, updatedAt: { $gte: sevenDaysAgo } })
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const currentUserId = (session?.user as any)?.id || null;
    const currentUserEmail = session?.user?.email || null;

    // Security check: Unauthenticated users MUST receive an empty list []
    if (!currentUserId && !currentUserEmail) {
      return NextResponse.json({ inProgressAttempts: [] });
    }

    const inProgressAttempts = await resultsRepo.getActiveAttemptsByUser(
      currentUserId || '',
      currentUserEmail || undefined
    );

    return NextResponse.json({ inProgressAttempts });
  } catch (error: any) {
    console.error('Error fetching in-progress attempts:', error);
    return NextResponse.json(
      { inProgressAttempts: [], error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
