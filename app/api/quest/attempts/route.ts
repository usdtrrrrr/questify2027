import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/auth-guard';
import { resultsRepo } from '@/lib/repository';

/**
 * GET /api/quest/attempts
 * Retrieves in-progress attempts strictly for the currently authenticated user.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await getRequestAuth(req);
    if ('error' in auth) return auth.error;
    const { user } = auth;
    const currentUserId = user?.id || null;
    const currentUserEmail = user?.email || null;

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
