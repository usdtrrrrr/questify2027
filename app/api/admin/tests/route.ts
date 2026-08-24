import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const tests = await repository.listTests();

  return NextResponse.json({ tests });
}

export async function POST(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const { title, description, category, difficulty, duration, passing_threshold, is_published } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    const newTest = await repository.createTest({
      title: title.trim(),
      description: description ? description.trim() : '',
      category: category ? category.trim() : 'General',
      difficulty: difficulty || 'Medium',
      duration: duration ? duration.trim() : '40m',
      passing_threshold: Number(passing_threshold) || 75,
      is_published: !!is_published,
      createdBy: auth.user.id
    });

    return NextResponse.json({ success: true, test: newTest }, { status: 201 });
  } catch (error) {
    console.error('Error creating admin test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
