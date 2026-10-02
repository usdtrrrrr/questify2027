import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';
import { validateAndFormatQuestion } from '@/lib/validation/question';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const testIdParam = searchParams.get('testId') || searchParams.get('levelId') || '';
  const type = searchParams.get('type') || '';
  const explanationStatus = searchParams.get('explanationStatus') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '10', 10) || 10));

  try {
    const result = await repository.listQuestionsAdmin({ search, testId: testIdParam, levelId: testIdParam, type, explanationStatus }, page, limit);
    const tests = await repository.listTests();
    const testTitleMap = new Map<string, string>();
    tests.forEach((t) => {
      if (t.id && t.title) testTitleMap.set(t.id, t.title);
      if (t._id && t.title) testTitleMap.set(t._id.toString(), t.title);
    });

    const testOptionsMap = new Map<string, string>();
    tests.forEach((t) => {
      const key = t.id || t._id?.toString();
      if (key) {
        const title = t.title ? `${t.title} (${key})` : key;
        testOptionsMap.set(key, title);
      }
    });

    (result.availableTests || []).forEach((id: string) => {
      if (id && !testOptionsMap.has(id)) {
        const title = testTitleMap.get(id);
        testOptionsMap.set(id, title ? `${title} (${id})` : id);
      }
    });

    const testOptions: Array<{ id: string; title: string }> = Array.from(testOptionsMap.entries()).map(
      ([id, title]) => ({
        id,
        title
      })
    );

    return NextResponse.json({
      ...result,
      page,
      limit,
      testOptions
    });
  } catch (err) {
    console.error('Questions GET Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;

  try {
    const body = await req.json();
    const targetTestId = (body.testId || body.levelId || '').trim();

    if (!targetTestId) {
      return NextResponse.json({ error: 'Test ID is required.' }, { status: 400 });
    }

    const validation = validateAndFormatQuestion(body);
    if (validation.error || !validation.payload) {
      return NextResponse.json({ error: validation.error || 'Invalid question data.' }, { status: 400 });
    }

    const createdQuestion = await repository.createQuestionForTest(targetTestId, {
      ...validation.payload,
      testId: targetTestId,
      levelId: targetTestId,
      createdBy: userId
    });

    return NextResponse.json(
      {
        success: true,
        question: createdQuestion
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Admin Question POST Error:', error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}

