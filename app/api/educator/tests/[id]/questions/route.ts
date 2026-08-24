import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { validateAndFormatQuestion } from '@/lib/validation/question';
import { repository } from '@/lib/repository';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const test = await repository.getTestById(id);
    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only add questions to your own tests.' }, { status: 403 });
    }

    const body = await req.json();
    const validation = validateAndFormatQuestion(body);
    if (validation.error || !validation.payload) {
      return NextResponse.json({ error: validation.error || 'Invalid question data.' }, { status: 400 });
    }

    const createdQuestion = await repository.createQuestionForTest(test.id, {
      ...validation.payload,
      createdBy: userId
    });

    return NextResponse.json({
      success: true,
      question: createdQuestion
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating question in educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
