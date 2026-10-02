import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { validateAndFormatQuestion } from '@/lib/validation/question';
import { repository } from '@/lib/repository';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  const auth = await requireAuth(['admin', 'educator']);
  if ('error' in auth) return auth.error;

  const { id: testId, questionId } = await params;
  const userRole = auth.user.role;
  const userId = auth.user.id;

  try {
    const test = await repository.getTestById(testId);
    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json(
        { error: 'Forbidden. You do not have permission to view questions in this test.' },
        { status: 403 }
      );
    }

    const question = await repository.getQuestionById(questionId);
    if (!question) {
      return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
    }

    return NextResponse.json({ question });
  } catch (error) {
    console.error('Error fetching question for educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  const auth = await requireAuth(['admin', 'educator']);
  if ('error' in auth) return auth.error;

  const { id: testId, questionId } = await params;
  const userRole = auth.user.role;
  const userId = auth.user.id;
  const body = await req.json();

  try {
    const test = await repository.getTestById(testId);
    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json(
        { error: 'Forbidden. You can only edit questions in your own tests.' },
        { status: 403 }
      );
    }

    const existing = await repository.getQuestionById(questionId);
    if (!existing) {
      return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
    }

    const merged = {
      ...existing,
      ...body,
      question_text: body.question_text || body.text || existing.question_text || existing.text || '',
      text: body.text || body.question_text || existing.text || existing.question_text || '',
    };

    const validation = validateAndFormatQuestion(merged);
    if (validation.error || !validation.payload) {
      return NextResponse.json(
        { error: validation.error || 'Invalid question data.' },
        { status: 400 }
      );
    }

    const updatePayload = { ...validation.payload };

    // Preserve isSharedToBank state for non-admin
    if (userRole !== 'admin') {
      updatePayload.isSharedToBank = !!existing.isSharedToBank;
    }

    const updated = await repository.updateQuestionById(questionId, updatePayload);
    if (!updated) {
      return NextResponse.json({ error: 'Failed to update question.' }, { status: 404 });
    }

    const refreshedQuestion = await repository.getQuestionById(questionId);

    return NextResponse.json({
      success: true,
      message: 'Question updated successfully.',
      question: refreshedQuestion || { ...existing, ...updatePayload }
    });
  } catch (error) {
    console.error('Error updating question for educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  ctx: { params: Promise<{ id: string; questionId: string }> }
) {
  return PATCH(req, ctx);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  const auth = await requireAuth(['admin', 'educator']);
  if ('error' in auth) return auth.error;

  const { id: testId, questionId } = await params;
  const userRole = auth.user.role;
  const userId = auth.user.id;

  try {
    const test = await repository.getTestById(testId);
    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json(
        { error: 'Forbidden. You can only delete questions from your own tests.' },
        { status: 403 }
      );
    }

    const existing = await repository.getQuestionById(questionId);
    if (!existing) {
      return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
    }

    await repository.deleteQuestionById(questionId);

    return NextResponse.json({
      success: true,
      message: 'Question deleted successfully.'
    });
  } catch (error) {
    console.error('Error deleting question for educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
