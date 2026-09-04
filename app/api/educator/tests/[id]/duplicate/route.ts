// app/api/educator/tests/[id]/duplicate/route.ts — Duplicate existing assessment API route
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { testRepo } from '@/lib/repository';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id || auth.user.email || '';

  const { id } = await params;

  try {
    const sourceTest = await testRepo.findRawById(id);

    if (!sourceTest) {
      return NextResponse.json({ error: 'Source test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && sourceTest.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only duplicate tests you have access to.' }, { status: 403 });
    }

    const result = await testRepo.duplicateTest(id, userId);

    if (!result.success || !result.test) {
      return NextResponse.json({ error: result.error || 'Failed to duplicate test' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      test: result.test
    }, { status: 201 });
  } catch (error) {
    console.error('Error duplicating test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
