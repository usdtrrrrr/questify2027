import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { validateAndFormatQuestion } from '@/lib/validation/question';
import { repository } from '@/lib/repository';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { id } = await params;

  try {
    const question = await repository.getQuestionById(id);
    if (!question) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ question });
  } catch (error) {
    console.error("GET ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { id } = await params;
  const body = await req.json();

  try {
    const validation = validateAndFormatQuestion(body);
    if (validation.error || !validation.payload) {
      return NextResponse.json(
        { error: validation.error || 'Invalid question data.' },
        { status: 400 }
      );
    }

    const updated = await repository.updateQuestionById(id, validation.payload);
    if (!updated) {
      return NextResponse.json({ error: 'Question not found or update failed.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, updatedFields: validation.payload });
  } catch (error) {
    console.error("PATCH ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { id } = await params;

  try {
    await repository.deleteQuestionById(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
