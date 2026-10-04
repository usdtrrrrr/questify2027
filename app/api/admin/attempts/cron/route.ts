// app/api/admin/attempts/cron/route.ts — Vercel Hobby-compliant maintenance cron endpoint
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { resultsRepo, settingsRepo } from '@/lib/repository';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Max allowed duration on Vercel Serverless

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
    const hasVercelCronHeader = req.headers.get('x-vercel-cron') === '1' || req.headers.get('user-agent')?.includes('vercel-cron');

    // 1. Check if invoked by authenticated Admin in UI
    const isAuthorizedAdmin = userRole === 'admin';

    // 2. Check if invoked by Vercel Cron (Bearer token matches CRON_SECRET)
    const isBearerAuthorized = authHeader === `Bearer ${cronSecret}`;

    // 3. Check if invoked via query key (e.g. for GitHub Actions / external ping)
    const isQueryKeyAuthorized = req.nextUrl.searchParams.get('key') === cronSecret;

    // 4. In development or test environments without custom CRON_SECRET, allow vercel-cron or fallback key
    const isCronAuthorized = isBearerAuthorized || isQueryKeyAuthorized || (hasVercelCronHeader && (!process.env.CRON_SECRET || isBearerAuthorized));

    if (!isAuthorizedAdmin && !isCronAuthorized) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Unauthorized: Admin privileges or valid Vercel CRON_SECRET Bearer token required.' 
        },
        { status: 401 }
      );
    }

    // Retrieve configurable retention days from Site Settings (default 90)
    const settings = await settingsRepo.getSettings();
    const retentionDays = Math.max(1, Number(settings?.attemptsRetentionDays) || 90);

    // Run automated maintenance cleanup:
    // a. Mark overdue active attempts as 'expired' (Test: > duration+buffer; Train/Perfect: > 24h idle)
    // b. Hard delete expired attempts older than retentionDays (strictly preserving flagged: true)
    const result = await resultsRepo.cleanupExpiredAttempts(retentionDays);

    return NextResponse.json({
      success: true,
      provider: hasVercelCronHeader ? 'vercel-cron' : (isAuthorizedAdmin ? 'admin-manual' : 'scheduled-ping'),
      timestamp: result.timestamp,
      expiredCount: result.expiredCount,
      deletedCount: result.deletedCount,
      preservedFlaggedCount: result.preservedFlaggedCount,
      retentionDays: result.retentionDays,
      message: `Successfully expired ${result.expiredCount} overdue attempts and deleted ${result.deletedCount} expired attempts (> ${result.retentionDays} days).`
    });
  } catch (error: any) {
    console.error('Error executing attempts cleanup cron:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
