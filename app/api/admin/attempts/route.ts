// app/api/admin/attempts/route.ts — Admin endpoints for listing, filtering, and bulk deleting attempts
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/auth-guard';
import { resultsRepo } from '@/lib/repository';

export async function GET(req: NextRequest) {
  try {
    const auth = await getRequestAuth(['admin'], req);
    if ('error' in auth) return auth.error;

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
    const auth = await getRequestAuth(['admin'], req);
    if ('error' in auth) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { attemptIds, ids, isStaleBatch, preserveFlagged } = body;

    if (isStaleBatch) {
      const cleanup = await resultsRepo.cleanupExpiredAttempts(0);
      return NextResponse.json({
        success: true,
        deletedCount: cleanup.deletedCount,
        expiredCount: cleanup.expiredCount,
        preservedFlaggedCount: cleanup.preservedFlaggedCount,
        message: `Đã xử lý thành công ${cleanup.deletedCount} lượt làm bài quá hạn/treo.`
      });
    }

    const targetIds = Array.isArray(attemptIds) ? attemptIds : Array.isArray(ids) ? ids : [];
    if (targetIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Vui lòng cung cấp danh sách attemptIds cần xóa.' },
        { status: 400 }
      );
    }

    const result = await resultsRepo.deleteAttemptsBulkAdmin(
      targetIds,
      preserveFlagged !== false
    );

    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
      preservedFlaggedCount: result.preservedFlaggedCount,
      message: `Đã xóa thành công ${result.deletedCount} lượt làm bài.`
    });
  } catch (error: any) {
    console.error('Error in DELETE /api/admin/attempts:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
