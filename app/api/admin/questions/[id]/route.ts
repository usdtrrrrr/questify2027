import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { validateAndFormatQuestion } from '@/lib/validation/question';
import { repository } from '@/lib/repository';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin', 'educator']);
  if ('error' in auth) return auth.error;

  const { id } = await params;
  const userRole = auth.user.role;
  const userId = auth.user.id;

  try {
    const question = await repository.getQuestionById(id);
    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    let isTestOwner = false;
    const testIdentifier = question.testId || (question as any).levelId;
    if (testIdentifier) {
      const associatedTest = await repository.getTestById(testIdentifier);
      if (associatedTest && associatedTest.createdBy === userId) {
        isTestOwner = true;
      }
    }

    if (userRole !== 'admin' && question.createdBy !== userId && !question.isSharedToBank && !isTestOwner) {
      return NextResponse.json(
        { error: 'Forbidden. You do not have permission to access this question.' },
        { status: 403 }
      );
    }

    return NextResponse.json({ question });
  } catch (error) {
    console.error("GET ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin', 'educator']);
  if ('error' in auth) return auth.error;

  const { id } = await params;
  const userRole = auth.user.role;
  const userId = auth.user.id;
  const body = await req.json();

  try {
    const existing = await repository.getQuestionById(id);
    if (!existing) {
      return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
    }

    let isTestOwner = false;
    const testIdentifier = existing.testId || (existing as any).levelId;
    if (testIdentifier) {
      const associatedTest = await repository.getTestById(testIdentifier);
      if (associatedTest && associatedTest.createdBy === userId) {
        isTestOwner = true;
      }
    }

    if (userRole !== 'admin' && existing.createdBy !== userId && !isTestOwner) {
      return NextResponse.json(
        { error: 'Forbidden. You can only edit questions created by yourself or in your own tests.' },
        { status: 403 }
      );
    }

    const validation = validateAndFormatQuestion(body);
    if (validation.error || !validation.payload) {
      return NextResponse.json(
        { error: validation.error || 'Invalid question data.' },
        { status: 400 }
      );
    }

    const updatePayload = { ...validation.payload };

    // Only admin is permitted to toggle isSharedToBank
    if (userRole !== 'admin') {
      updatePayload.isSharedToBank = !!existing.isSharedToBank;
    }

    const updated = await repository.updateQuestionById(id, updatePayload);
    if (!updated) {
      return NextResponse.json({ error: 'Question not found or update failed.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, updatedFields: updatePayload });
  } catch (error) {
    console.error("PATCH ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin', 'educator']);
  if ('error' in auth) return auth.error;

  const { id } = await params;
  const userRole = auth.user.role;
  const userId = auth.user.id;

  try {
    const existing = await repository.getQuestionById(id);
    if (!existing) {
      return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
    }

    let isTestOwner = false;
    const testIdentifier = existing.testId || (existing as any).levelId;
    if (testIdentifier) {
      const associatedTest = await repository.getTestById(testIdentifier);
      if (associatedTest && associatedTest.createdBy === userId) {
        isTestOwner = true;
      }
    }

    if (userRole !== 'admin' && existing.createdBy !== userId && !isTestOwner) {
      return NextResponse.json(
        { error: 'Forbidden. You can only delete questions created by yourself or in your own tests.' },
        { status: 403 }
      );
    }

    await repository.deleteQuestionById(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
