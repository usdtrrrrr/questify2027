import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { testRepo, questionBankRepo } from '@/lib/repository';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const test = (await testRepo.findRawById(id)) || (await testRepo.getTestById(id));
    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json(
        { error: 'Forbidden. You can only import questions into your own tests.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { questionIds } = body || {};

    if (!Array.isArray(questionIds) || questionIds.length === 0) {
      return NextResponse.json(
        { error: 'questionIds must be a non-empty array.' },
        { status: 400 }
      );
    }

    const targetId = test.id || test._id?.toString() || id;
    await testRepo.attachQuestionsToTest(targetId, questionIds);

    const questions = await questionBankRepo.getQuestionsForTest(targetId);

    return NextResponse.json(
      {
        success: true,
        message: 'Questions imported and saved successfully.',
        importedCount: questionIds.length,
        totalQuestions: questions.length,
        questions
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error importing questions into test:', error);
    return NextResponse.json(
      {
        error: error?.message || 'Internal Server Error'
      },
      { status: 500 }
    );
  }
}
