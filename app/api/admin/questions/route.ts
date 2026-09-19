import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';
import { validateAndFormatQuestion } from '@/lib/validation/question';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const levelId = searchParams.get('levelId') || '';
  const type = searchParams.get('type') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');

  try {
    const result = await repository.listQuestionsAdmin({ search, levelId, type }, page, limit);
    const tests = await repository.listTests();
    const testTitleMap = new Map<string, string>();
    tests.forEach((t) => {
      if (t.id && t.title) testTitleMap.set(t.id, t.title);
      if (t._id && t.title) testTitleMap.set(t._id, t.title);
    });

    const testOptions: Array<{ id: string; title: string }> = (result.availableTests || []).map((id: string) => ({
      id,
      title: testTitleMap.get(id) || id
    }));

    return NextResponse.json({
      ...result,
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
    const levelId = (body.levelId || '').trim();

    if (!levelId) {
      return NextResponse.json({ error: 'Level ID is required.' }, { status: 400 });
    }

    const validation = validateAndFormatQuestion(body);
    if (validation.error || !validation.payload) {
      return NextResponse.json({ error: validation.error || 'Invalid question data.' }, { status: 400 });
    }

    const createdQuestion = await repository.createQuestionForTest(levelId, {
      ...validation.payload,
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

