import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';
import { validateAndFormatQuestion } from '@/lib/validation/question';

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
      return NextResponse.json({ error: 'Forbidden. You can only import questions to your own tests.' }, { status: 403 });
    }

    const body = await req.json();
    const rawQuestions: any[] = Array.isArray(body) ? body : (body.questions || []);

    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
      return NextResponse.json({ error: 'Please provide an array of questions to import.' }, { status: 400 });
    }

    const createdQuestions: any[] = [];
    const errors: { index: number; error: string }[] = [];

    for (let i = 0; i < rawQuestions.length; i++) {
      const q = rawQuestions[i];
      const validation = validateAndFormatQuestion({
        ...q,
        category: q.category || test.category || 'General'
      });

      if (validation.error || !validation.payload) {
        errors.push({ index: i + 1, error: validation.error || 'Invalid format' });
        continue;
      }

      try {
        const created = await repository.createQuestionForTest(test.id, {
          ...validation.payload,
          createdBy: userId
        });
        createdQuestions.push(created);
      } catch (err: any) {
        errors.push({ index: i + 1, error: err?.message || 'Database error' });
      }
    }

    return NextResponse.json({
      success: true,
      importedCount: createdQuestions.length,
      failedCount: errors.length,
      questions: createdQuestions,
      errors
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error in bulk questions import:', error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}
