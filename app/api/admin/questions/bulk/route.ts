import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';
import { validateAndFormatQuestion } from '@/lib/validation/question';

export async function POST(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;

  try {
    const body = await req.json();
    const defaultLevelId = (body.levelId || '').trim();
    const rawQuestions: any[] = Array.isArray(body) ? body : (body.questions || []);

    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
      return NextResponse.json({ error: 'Please provide an array of questions to import.' }, { status: 400 });
    }

    const createdQuestions: any[] = [];
    const errors: { index: number; error: string }[] = [];

    for (let i = 0; i < rawQuestions.length; i++) {
      const q = rawQuestions[i];
      const targetLevel = (q.levelId || defaultLevelId || '').trim();

      if (!targetLevel) {
        errors.push({ index: i + 1, error: 'Missing levelId for question.' });
        continue;
      }

      const validation = validateAndFormatQuestion(q);
      if (validation.error || !validation.payload) {
        errors.push({ index: i + 1, error: validation.error || 'Invalid format' });
        continue;
      }

      try {
        const created = await repository.createQuestionForTest(targetLevel, {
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
    console.error('Error in admin bulk questions import:', error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}
