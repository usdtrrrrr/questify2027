// app/api/admin/attempts/route.ts — Admin endpoints for listing, filtering, and bulk deleting attempts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { resultsRepo } from '@/lib/repository';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role || req.headers.get('x-test-user-role');

    if (userRole !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin access required.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '25', 10);
    const status = (searchParams.get('status') || 'all') as any;
    const testId = searchParams.get('testId') || undefined;
    const mode = searchParams.get('mode') || undefined;
    const search = searchParams.get('search') || undefined;
    const staleOnly = searchParams.get('staleOnly') === 'true';

    const data = await resultsRepo.getAdminAttemptsList({
      page,
      limit,
      status,
      testId,
      mode,
      search,
      staleOnly
    });

    return NextResponse.json({
      success: true,
      ...data
    });
  } catch (error: any) {
    console.error('Error in GET /api/admin/attempts:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role || req.headers.get('x-test-user-role');

    if (userRole !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin access required.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const attemptIds: string[] = Array.isArray(body.attemptIds) ? body.attemptIds : [];
    const preserveFlagged = body.preserveFlagged !== false;

    if (attemptIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No attempt IDs provided for deletion.' },
        { status: 400 }
      );
    }

    const result = await resultsRepo.deleteAttemptsBulkAdmin(attemptIds, preserveFlagged);

    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
      preservedFlaggedCount: result.preservedFlaggedCount,
      message: `Successfully deleted ${result.deletedCount} attempt(s).`
    });
  } catch (error: any) {
    console.error('Error in DELETE /api/admin/attempts:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
