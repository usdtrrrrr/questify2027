import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
      return NextResponse.json(
        { error: 'Forbidden. You can only view your own question bank.' },
        { status: 403 }
      );
    }

    const url = new URL(req.url);
    const search = url.searchParams.get('search') || undefined;
    const tagsParam = url.searchParams.get('tags');
    const tags = tagsParam
      ? tagsParam.split(',').map(t => t.trim()).filter(Boolean)
      : undefined;

    const questions = await repository.listQuestionBankForImport({
      createdBy: userRole === 'admin' ? undefined : userId,
      tags: tags && tags.length > 0 ? tags : undefined,
      search: search?.trim() ? search.trim() : undefined
    });

    return NextResponse.json({
      success: true,
      questions
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching question bank for educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
