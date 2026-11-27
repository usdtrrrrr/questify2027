// app/api/admin/attempts/cron/route.ts — Vercel Hobby-compliant maintenance cron endpoint
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/auth-guard';
import { getLoadBalanceConfig } from '@/lib/load-balance-config';
import { resultsRepo } from '@/lib/repository';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Max allowed duration on Vercel Serverless

export async function GET(req: NextRequest) {
  const { isPrimary } = getLoadBalanceConfig();
  if (!isPrimary) {
    return NextResponse.json({ skipped: true }, { status: 200 });
  }
  return handleCleanup(req);
}

export async function POST(req: NextRequest) {
  const { isPrimary } = getLoadBalanceConfig();
  if (!isPrimary) {
    // Không chặn nút dọn thủ công của admin (/admin/attempts gọi POST kèm session admin),
    // nhưng bỏ qua mọi cron tự động (không có session admin) khi IS_PRIMARY != true.
    const auth = await getRequestAuth(['admin'], req);
    if ('error' in auth) {
      return NextResponse.json({ skipped: true }, { status: 200 });
    }
    return executeCleanup();
  }
  return handleCleanup(req);
}

async function handleCleanup(req: NextRequest) {
  try {
    const auth = await getRequestAuth(['admin'], req);
    const isAuthorizedAdmin = !('error' in auth);

    const authHeader = req.headers.get('authorization') || '';
    const cronSecret = process.env.CRON_SECRET || process.env.ADMIN_SECRET || 'questify_cron_secret';
    const hasVercelCronHeader = req.headers.get('x-vercel-cron') === '1' || req.headers.get('user-agent')?.includes('vercel-cron');

    const isBearerAuthorized = authHeader === `Bearer ${cronSecret}`;
    const isQueryKeyAuthorized = req.nextUrl.searchParams.get('key') === cronSecret;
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

    return executeCleanup();
  } catch (error: any) {
    console.error('Error executing admin attempts cron:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

async function executeCleanup() {
  try {
    const cleanup = await resultsRepo.cleanupExpiredAttempts();

    return NextResponse.json({
      ...cleanup,
      message: `Cron maintenance cycle finished. ${cleanup.expiredCount} expired, ${cleanup.deletedCount} purged.`
    });
  } catch (error: any) {
    console.error('Error executing admin attempts cron:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
