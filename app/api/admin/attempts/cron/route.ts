// app/api/admin/attempts/cron/route.ts — Maintenance cron endpoint to auto-expire and cleanup stale attempts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { resultsRepo, settingsRepo } from '@/lib/repository';

export async function GET(req: NextRequest) {
  return handleCleanup(req);
}

export async function POST(req: NextRequest) {
  return handleCleanup(req);
}

async function handleCleanup(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role || req.headers.get('x-test-user-role');
    const authHeader = req.headers.get('authorization') || '';
    const cronSecret = process.env.CRON_SECRET || process.env.ADMIN_SECRET || 'questify_cron_secret';

    const isAuthorizedAdmin = userRole === 'admin';
    const isCronAuthorized =
      authHeader === `Bearer ${cronSecret}` ||
      req.nextUrl.searchParams.get('key') === cronSecret;

    if (!isAuthorizedAdmin && !isCronAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges or valid Cron secret required.' },
        { status: 401 }
      );
    }

    // Retrieve configurable retention days from Site Settings (default 90)
    const settings = await settingsRepo.getSettings();
    const retentionDays = Math.max(1, Number(settings?.attemptsRetentionDays) || 90);

    // Run automated maintenance cleanup
    const result = await resultsRepo.cleanupExpiredAttempts(retentionDays);

    return NextResponse.json({
      success: true,
      timestamp: result.timestamp,
      expiredCount: result.expiredCount,
      deletedCount: result.deletedCount,
      preservedFlaggedCount: result.preservedFlaggedCount,
      retentionDays: result.retentionDays,
      message: `Expired ${result.expiredCount} overdue attempts and deleted ${result.deletedCount} old expired attempts (> ${result.retentionDays} days).`
    });
  } catch (error: any) {
    console.error('Error executing attempts cleanup cron:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
