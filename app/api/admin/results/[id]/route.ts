import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { resultsRepo } from '@/lib/repository';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  const { id } = await params;
  if (!id || !id.trim()) {
    return NextResponse.json({ error: 'Result ID is required.' }, { status: 400 });
  }

  try {
    const result = await resultsRepo.getResultByIdAdmin(id.trim());
    if (!result) {
      return NextResponse.json({ error: 'Result not found.' }, { status: 404 });
    }

    return NextResponse.json({ result });
  } catch (error: any) {
    console.error(`Error in GET /api/admin/results/${id}:`, error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  const { id } = await params;
  if (!id || !id.trim()) {
    return NextResponse.json({ error: 'Result ID is required.' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const {
      totalScore,
      maxPossibleScore,
      mode,
      userId,
      testId,
      levelId,
      notes,
      isPassedOverride,
      submittedAt,
      categoryScores,
      questionResults
    } = body;

    const updatePayload: any = {};

    if (totalScore !== undefined) {
      const numTotal = Number(totalScore);
      if (isNaN(numTotal) || numTotal < 0) {
        return NextResponse.json({ error: 'Total score must be a non-negative number.' }, { status: 400 });
      }
      updatePayload.totalScore = numTotal;
    }

    if (maxPossibleScore !== undefined) {
      const numMax = Number(maxPossibleScore);
      if (isNaN(numMax) || numMax <= 0) {
        return NextResponse.json({ error: 'Max possible score must be greater than 0.' }, { status: 400 });
      }
      updatePayload.maxPossibleScore = numMax;
    }

    if (mode !== undefined) {
      updatePayload.mode = mode;
    }

    if (userId !== undefined && typeof userId === 'string' && userId.trim()) {
      updatePayload.userId = userId.trim();
    }

    const targetTestId = (testId !== undefined ? testId : levelId);
    if (targetTestId !== undefined && typeof targetTestId === 'string' && targetTestId.trim()) {
      updatePayload.testId = targetTestId.trim();
      updatePayload.levelId = targetTestId.trim();
    }

    if (notes !== undefined) {
      updatePayload.notes = typeof notes === 'string' ? notes.trim() : '';
    }

    if (isPassedOverride !== undefined) {
      updatePayload.isPassedOverride = typeof isPassedOverride === 'boolean' ? isPassedOverride : undefined;
    }

    if (submittedAt !== undefined) {
      updatePayload.submittedAt = new Date(submittedAt);
    }

    if (Array.isArray(categoryScores)) {
      updatePayload.categoryScores = categoryScores;
    }

    if (Array.isArray(questionResults)) {
      updatePayload.questionResults = questionResults;
    }

    const updated = await resultsRepo.updateResultAdmin(id.trim(), updatePayload);
    if (!updated) {
      return NextResponse.json({ error: 'Result not found or update failed.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, updated: updatePayload });
  } catch (error: any) {
    console.error(`Error in PATCH /api/admin/results/${id}:`, error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  const { id } = await params;
  if (!id || !id.trim()) {
    return NextResponse.json({ error: 'Result ID is required.' }, { status: 400 });
  }

  try {
    const deleted = await resultsRepo.deleteResultAdmin(id.trim());
    if (!deleted) {
      return NextResponse.json({ error: 'Result not found or already deleted.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    console.error(`Error in DELETE /api/admin/results/${id}:`, error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
