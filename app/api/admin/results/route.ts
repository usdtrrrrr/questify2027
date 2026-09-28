import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { resultsRepo } from '@/lib/repository';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const testIdParam = searchParams.get('testId') || searchParams.get('levelId') || '';
  const mode = searchParams.get('mode') || '';
  const status = (searchParams.get('status') || 'all') as 'all' | 'passed' | 'failed';
  const sort = (searchParams.get('sort') || 'date-desc') as 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '10', 10);
  const excludeFlaggedParam = searchParams.get('excludeFlagged');
  const excludeFlagged = excludeFlaggedParam !== null ? excludeFlaggedParam !== 'false' : undefined;

  try {
    const data = await resultsRepo.listResultsAdmin(
      { search, testId: testIdParam, levelId: testIdParam, mode, status, sort, excludeFlagged },
      page,
      limit
    );
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error in GET /api/admin/results:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const {
      userId,
      testId,
      levelId,
      mode = 'test',
      totalScore = 0,
      maxPossibleScore = 100,
      submittedAt,
      notes = '',
      isPassedOverride,
      categoryScores = [],
      questionResults = []
    } = body;

    const targetTestId = (testId || levelId || '').trim();

    if (!userId || typeof userId !== 'string' || !userId.trim()) {
      return NextResponse.json({ error: 'User ID or Email is required.' }, { status: 400 });
    }

    if (!targetTestId) {
      return NextResponse.json({ error: 'Test ID is required.' }, { status: 400 });
    }

    const numTotalScore = Number(totalScore);
    const numMaxScore = Number(maxPossibleScore);

    if (isNaN(numTotalScore) || isNaN(numMaxScore) || numMaxScore <= 0) {
      return NextResponse.json({ error: 'Valid numerical scores are required (max score must be > 0).' }, { status: 400 });
    }

    const createdId = await resultsRepo.createResultAdmin({
      userId: userId.trim(),
      testId: targetTestId,
      levelId: targetTestId,
      mode,
      totalScore: numTotalScore,
      maxPossibleScore: numMaxScore,
      submittedAt: submittedAt || new Date(),
      notes: notes ? notes.trim() : '',
      isPassedOverride: typeof isPassedOverride === 'boolean' ? isPassedOverride : undefined,
      categoryScores,
      questionResults
    });

    return NextResponse.json({ success: true, id: createdId }, { status: 201 });
  } catch (error: any) {
    console.error('Error in POST /api/admin/results:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Array of result IDs is required for bulk deletion.' }, { status: 400 });
    }

    const deletedCount = await resultsRepo.deleteResultsBulkAdmin(ids);
    return NextResponse.json({ success: true, deletedCount });
  } catch (error: any) {
    console.error('Error in DELETE /api/admin/results (bulk):', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
