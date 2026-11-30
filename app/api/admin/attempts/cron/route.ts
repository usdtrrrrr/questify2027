// app/api/admin/attempts/cron/route.ts — Vercel Hobby-compliant maintenance cron endpoint
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/auth-guard';
import { resultsRepo } from '@/lib/repository';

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
    const auth = await getRequestAuth(['admin'], req);
    const isAuthorizedAdmin = !('error' in auth);

    const authHeader = req.headers.get('authorization') || '';
    const cronSecret = (process.env.CRON_SECRET || process.env.ADMIN_SECRET || '').trim();

    const isBearerAuthorized = Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;
    const isQueryKeyAuthorized = Boolean(cronSecret) && req.nextUrl.searchParams.get('key') === cronSecret;
    const isCronAuthorized = isBearerAuthorized || isQueryKeyAuthorized;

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
